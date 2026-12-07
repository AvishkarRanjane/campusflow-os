import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import { execute, getDb, nowIso, queryOne, uid } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";
import { auth } from "@/lib/auth";
import {
  generate12CharPassword,
  generateInstitutionCode,
  generateUnique10DigitLoginId,
  slugifyInstitution,
} from "@/lib/credentials";
import { signLicensePayload } from "@/lib/licensing";
import { logAudit } from "@/lib/security/audit";

const onboardSchema = z.object({
  name: z.string().trim().min(2).max(160),
  shortCode: z.string().trim().min(2).max(12),
  institutionType: z.enum(["SCHOOL", "JUNIOR_COLLEGE", "DEGREE_COLLEGE", "ENGINEERING_COLLEGE", "COLLEGE"]),
  address: z.string().trim().min(4).max(300),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  contactPhone: z.string().trim().min(6).max(40),
  contactEmail: z.string().trim().email(),
  website: z.string().trim().max(180).optional().default(""),
  principalName: z.string().trim().min(2).max(120),
  academicYear: z.string().trim().min(4).max(40),
  logoText: z.string().trim().min(1).max(4).optional().default("CF"),
  logoDataUrl: z.string().max(600000).optional().default(""),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#0F4C5C"),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#C85A17"),
  tagline: z.string().trim().max(160).optional().default(""),
  adminName: z.string().trim().min(2).max(120),
  adminEmail: z.string().trim().email(),
  adminPassword: z.string().min(8).max(80).optional().or(z.literal("")),
});

export async function POST(req: NextRequest) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = onboardSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please verify all required institution and administrator fields.", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const d = parsed.data;
  if (
    d.logoDataUrl &&
    !d.logoDataUrl.startsWith("data:image/")
  ) {
    return NextResponse.json(
      { error: "Logo must be a valid image upload (PNG, JPG, WebP, or SVG)." },
      { status: 400 },
    );
  }

  await ensureSeeded();
  const db = getDb();
  const cleanAdminEmail = d.adminEmail.trim().toLowerCase();

  const duplicateEmail = queryOne<{ id: string }>(
    db,
    `SELECT id FROM "user" WHERE lower(email) = ?`,
    [cleanAdminEmail],
  );
  if (duplicateEmail) {
    return NextResponse.json(
      { error: "An account with that Administrator Email already exists. Please use a unique institutional email." },
      { status: 409 },
    );
  }

  const now = nowIso();
  const instId = uid("inst");
  const slug = slugifyInstitution(d.name);
  const instCode = generateInstitutionCode(d.name);
  const academicMode = d.institutionType === "SCHOOL" ? "SCHOOL" : "COLLEGE";
  const allModules = [
    "student",
    "academics",
    "attendance",
    "exams",
    "fees",
    "hr",
    "transport",
    "library",
    "inventory",
    "documents",
    "automation",
    "ai_analytics",
  ];
  const cfg = {
    tagline: d.tagline || `${d.name} • ${academicMode === "SCHOOL" ? "School Management System" : "College Academic ERP"}`,
    attendanceThreshold: 75,
    correctionWindowHours: 48,
    allowTeacherPublishResults: false,
    lateFeePerDay: 25,
    receiptPrefix: `${d.shortCode.toUpperCase()}-RCPT`,
    certificatePrefix: `${d.shortCode.toUpperCase()}-CERT`,
    micrositeEnabled: true,
    rfidEnabled: false,
    faceRecognitionEnabled: false,
  };

  const adminPasswordPlain = d.adminPassword?.trim() || generate12CharPassword();
  const adminPasswordHash = await hashPassword(adminPasswordPlain);
  const mustChangePassword = d.adminPassword?.trim() ? 0 : 1;
  const adminLoginId = generateUnique10DigitLoginId(db);
  const adminUserId = uid("usr");
  const licKey = `CF-LIC-${d.shortCode.toUpperCase()}-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const expiresAt = "2027-12-31T23:59:59.000Z";
  const graceAt = "2028-01-30T23:59:59.000Z";
  const sig = signLicensePayload(licKey, instId, "CLOUD", expiresAt);

  db.exec("BEGIN IMMEDIATE");
  try {
    execute(
      db,
      `INSERT INTO institutions (
         id, slug, name, short_code, institution_type, academic_mode, status, deployment_type,
         logo_text, logo_data_url, primary_color, accent_color, custom_domain, city, state,
         address, website, principal_name, academic_year, institution_code,
         contact_email, contact_phone, account_manager, setup_completed,
         enabled_modules_json, config_json, created_at, updated_at
       ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        instId,
        slug,
        d.name,
        d.shortCode.toUpperCase(),
        d.institutionType,
        academicMode,
        "ACTIVE",
        "CLOUD",
        d.logoText.toUpperCase(),
        d.logoDataUrl,
        d.primaryColor,
        d.accentColor,
        `${slug}.campusflow.in`,
        d.city,
        d.state,
        d.address,
        d.website,
        d.principalName,
        d.academicYear,
        instCode,
        d.contactEmail,
        d.contactPhone,
        "CampusFlow Self-Onboarding",
        1,
        JSON.stringify(allModules),
        JSON.stringify(cfg),
        now,
        now,
      ],
    );

    execute(
      db,
      `INSERT INTO academic_years (id, institution_id, name, is_current, start_date, end_date)
       VALUES (?,?,?,1,'2026-06-01','2027-05-31')`,
      [uid("ay"), instId, d.academicYear],
    );

    execute(
      db,
      `INSERT INTO subscriptions (id, institution_id, plan_slug, status, billing_cycle, renewal_date, student_limit, staff_limit, updated_at)
       VALUES (?,?,'enterprise','ACTIVE','ANNUAL','2027-12-31',5000,500,?)`,
      [uid("sub"), instId, now],
    );

    execute(
      db,
      `INSERT INTO licenses (id, license_key, institution_id, deployment_type, enabled_modules_json, student_limit, issued_at, expires_at, grace_ends_at, signature_hash, status)
       VALUES (?,?,?,?,?,5000,?,?,?,?, 'ACTIVE')`,
      [uid("lic"), licKey, instId, "CLOUD", JSON.stringify(allModules), now, expiresAt, graceAt, sig],
    );

    execute(
      db,
      `INSERT INTO deployment_jobs (id, institution_id, deployment_type, target_url, release_version, status, logs_json, created_at, updated_at)
       VALUES (?,?,'CLOUD',?,'2.4.0','ACTIVE','["Desktop wizard installation verified","Isolated tenant initialized","Mobile companion activated"]',?,?)`,
      [uid("dep"), instId, `https://${slug}.campusflow.in`, now, now],
    );

    execute(
      db,
      `INSERT INTO "user" ("id","name","email","emailVerified","image","createdAt","updatedAt","twoFactorEnabled","platformRole","activeInstitutionId","loginId","mustChangePassword","mobileNumber","isActive")
       VALUES (?,?,?,1,NULL,?,?,0,'INSTITUTION_USER',?,?,?,?,1)`,
      [adminUserId, d.adminName, cleanAdminEmail, now, now, instId, adminLoginId, mustChangePassword, d.contactPhone],
    );

    execute(
      db,
      `INSERT INTO "account" ("id","accountId","providerId","userId","password","createdAt","updatedAt")
       VALUES (?, ?, 'credential', ?, ?, ?, ?)`,
      [uid("acc"), adminUserId, adminUserId, adminPasswordHash, now, now],
    );

    execute(
      db,
      `INSERT INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, mobile_number, can_publish_results, status)
       VALUES (?,?,?,?,?,?,?,?,?,?, 'ACTIVE')`,
      [
        uid("mem"),
        instId,
        adminUserId,
        "INSTITUTION_ADMIN",
        "NONE",
        "Administration",
        "Principal & Main Administrator",
        `${d.shortCode.toUpperCase()}-ADM-01`,
        d.contactPhone,
        1,
      ],
    );

    execute(
      db,
      `INSERT INTO onboarding_checklists (id, institution_id, step_key, title, completed, notes, verified_by, sort_order, updated_at)
       VALUES (?,?,'setup_identity','Institution Details, Logo & Branding Configured',1,'Configured via Desktop First-Time Setup Wizard',?,1,?)`,
      [uid("ob"), instId, d.adminName, now],
    );

    execute(
      db,
      `INSERT INTO automation_rules (id, institution_id, event_key, title, owner_role, channel, enabled, schedule_cron, config_json)
       VALUES (?, ?, 'ABSENTEE_ALERT', 'Daily Absentee Parent Notification', 'TEACHER', 'SMS', 1, '', '{}')`,
      [uid("ar"), instId],
    );

    logAudit(db, {
      institutionId: instId,
      actorUserId: adminUserId,
      actorRole: "INSTITUTION_ADMIN",
      action: "INSTITUTION_SELF_ONBOARDED",
      targetType: "Institution",
      targetId: instCode,
      details: { slug, academicMode, academicYear: d.academicYear },
    });

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  const signInRes = await auth.api.signInEmail({
    body: { email: cleanAdminEmail, password: adminPasswordPlain },
    headers: req.headers,
    asResponse: true,
  });

  const res = NextResponse.json({
    ok: true,
    institution: {
      id: instId,
      slug,
      name: d.name,
      shortCode: d.shortCode.toUpperCase(),
      institutionCode: instCode,
      academicMode,
      academicYear: d.academicYear,
      principalName: d.principalName,
      logoText: d.logoText.toUpperCase(),
      logoDataUrl: d.logoDataUrl,
      primaryColor: d.primaryColor,
      accentColor: d.accentColor,
    },
    admin: {
      userId: adminUserId,
      name: d.adminName,
      email: cleanAdminEmail,
      loginId: adminLoginId,
      initialPassword: d.adminPassword?.trim() ? null : adminPasswordPlain,
    },
    redirectTo: "/app/institution-admin",
  });

  if (signInRes.ok) {
    const setCookies = signInRes.headers.getSetCookie
      ? signInRes.headers.getSetCookie()
      : ([signInRes.headers.get("set-cookie")].filter(Boolean) as string[]);
    for (const c of setCookies) {
      res.headers.append("set-cookie", c);
    }
  }
  res.cookies.set("cf_institution_id", instId, { path: "/", sameSite: "lax" });
  res.cookies.set("cf_portal_role", "INSTITUTION_ADMIN", { path: "/", sameSite: "lax" });
  return res;
}
