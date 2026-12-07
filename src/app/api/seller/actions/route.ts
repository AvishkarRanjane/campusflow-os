import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "better-auth/crypto";
import { execute, getDb, nowIso, queryOne, uid } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";
import { getSellerSession } from "@/lib/auth-helpers";
import { generateTemporaryPassword } from "@/lib/demo-auth";
import { createDownloadToken, signLicensePayload } from "@/lib/licensing";
import { logAudit } from "@/lib/security/audit";

const sellerActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("REVIEW_REQUEST"),
    requestId: z.string(),
    status: z.enum(["PENDING_REVIEW", "UNDER_EVALUATION", "MORE_INFO_REQUIRED", "APPROVED", "REJECTED"]),
    internalNotes: z.string().max(1000).optional().default(""),
    infoPrompt: z.string().max(1000).optional().default(""),
  }),
  z.object({
    action: z.literal("CREATE_PROPOSAL"),
    requestId: z.string(),
    planSlug: z.string(),
    billingCycle: z.enum(["MONTHLY", "ANNUAL"]),
    deploymentType: z.enum(["CLOUD", "SELF_HOSTED", "HYBRID"]),
    selectedModules: z.array(z.string()).min(1),
    baseAmount: z.number().nonnegative(),
    modulesAmount: z.number().nonnegative(),
    setupFee: z.number().nonnegative(),
    discountAmount: z.number().nonnegative(),
    notes: z.string().max(1000).optional().default(""),
  }),
  z.object({
    action: z.literal("DEPLOY_INSTITUTION"),
    institutionName: z.string().min(2),
    shortCode: z.string().min(2).max(10),
    institutionType: z.string(),
    academicMode: z.enum(["SCHOOL", "COLLEGE"]),
    deploymentType: z.enum(["CLOUD", "SELF_HOSTED", "HYBRID"]),
    adminName: z.string().min(2),
    adminEmail: z.string().email(),
    planSlug: z.string(),
    modules: z.array(z.string()).min(1),
    studentLimit: z.number().int().positive(),
    city: z.string().optional().default("Pune"),
    state: z.string().optional().default("Maharashtra"),
    sourceRequestId: z.string().optional(),
  }),
  z.object({
    action: z.literal("TOGGLE_INSTITUTION_STATUS"),
    institutionId: z.string(),
    status: z.enum(["ACTIVE", "SUSPENDED"]),
  }),
  z.object({
    action: z.literal("CREATE_DOWNLOAD_LINK"),
    institutionId: z.string(),
    releaseVersion: z.string(),
    ttlHours: z.number().int().min(1).max(72).default(24),
  }),
  z.object({
    action: z.literal("MANAGE_LICENSE"),
    licenseId: z.string(),
    op: z.enum(["RENEW_YEAR", "REVOKE"]),
  }),
  z.object({
    action: z.literal("UPDATE_PLAN"),
    planId: z.string(),
    annualPrice: z.number().int().nonnegative(),
    selfHostedPrice: z.number().int().nonnegative(),
    studentLimit: z.number().int().positive(),
    supportSla: z.string().min(2),
  }),
  z.object({
    action: z.literal("UPDATE_CMS_HERO"),
    title: z.string().min(4),
    subtitle: z.string().min(8),
    announcement: z.string().min(4),
  }),
  z.object({
    action: z.literal("CREATE_RELEASE"),
    version: z.string().min(3),
    title: z.string().min(4),
    releaseNotes: z.string().min(6),
    securityPatch: z.boolean(),
  }),
  z.object({
    action: z.literal("UPDATE_TICKET"),
    ticketId: z.string(),
    status: z.enum(["OPEN", "ASSIGNED", "RESOLVED"]),
    reply: z.string().max(1500).optional().default(""),
  }),
  z.object({
    action: z.literal("SCHEDULE_DEMO"),
    institutionName: z.string().min(2),
    contactEmail: z.string().email(),
    demoMode: z.enum(["SCHOOL", "COLLEGE"]),
    scheduledAt: z.string().min(4),
  }),
  z.object({
    action: z.literal("TOGGLE_ONBOARDING_STEP"),
    stepId: z.string(),
    completed: z.boolean(),
    institutionId: z.string(),
  }),
  z.object({
    action: z.literal("UPDATE_LEAD_STATUS"),
    leadId: z.string(),
    status: z.enum(["NEW", "CONTACTED", "QUALIFIED", "CLOSED"]),
    notes: z.string().max(500).optional().default(""),
  }),
]);

export async function POST(request: Request) {
  await ensureSeeded();
  const seller = await getSellerSession();
  if (!seller) {
    return NextResponse.json({ error: "Seller authorization required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = sellerActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid seller action payload.", issues: parsed.error.flatten() }, { status: 400 });
  }

  const db = getDb();
  const now = nowIso();
  const d = parsed.data;

  if (d.action === "REVIEW_REQUEST") {
    execute(
      db,
      `UPDATE institution_requests SET status = ?, internal_notes = ?, info_prompt = ?, updated_at = ? WHERE id = ?`,
      [d.status, d.internalNotes, d.infoPrompt, now, d.requestId],
    );
    logAudit(db, {
      actorUserId: seller.id,
      actorRole: seller.platformRole,
      action: `REQUEST_${d.status}`,
      targetType: "InstitutionRequest",
      targetId: d.requestId,
    });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "CREATE_PROPOSAL") {
    const subtotal = Math.max(0, d.baseAmount + d.modulesAmount + d.setupFee - d.discountAmount);
    const total = Math.round(subtotal * 1.18);
    const code = `CF-PROP-2026-${String(Math.floor(100 + Math.random() * 899))}`;
    const validUntil = new Date(Date.now() + 21 * 86400 * 1000).toISOString().slice(0, 10);
    execute(
      db,
      `INSERT INTO proposals (id, request_id, proposal_code, plan_slug, billing_cycle, deployment_type, selected_modules_json, base_amount, modules_amount, setup_fee, discount_amount, gst_rate, total_amount, valid_until, notes, customer_note, status, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,18,?,?,?,'','SENT',?,?)`,
      [
        uid("prop"),
        d.requestId,
        code,
        d.planSlug,
        d.billingCycle,
        d.deploymentType,
        JSON.stringify(d.selectedModules),
        d.baseAmount,
        d.modulesAmount,
        d.setupFee,
        d.discountAmount,
        total,
        validUntil,
        d.notes,
        now,
        now,
      ],
    );
    execute(db, `UPDATE institution_requests SET status = 'APPROVED', updated_at = ? WHERE id = ?`, [now, d.requestId]);
    logAudit(db, {
      actorUserId: seller.id,
      actorRole: seller.platformRole,
      action: "PROPOSAL_CREATED",
      targetType: "Proposal",
      targetId: code,
    });
    return NextResponse.json({ ok: true, proposalCode: code }, { status: 201 });
  }

  if (d.action === "DEPLOY_INSTITUTION") {
    const instId = uid("inst");
    const slugBase = d.institutionName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32);
    const slug = `${slugBase}-${instId.slice(-4)}`;
    const defaultConfig = JSON.stringify({
      tagline: "Configured with CampusFlow OS",
      attendanceThreshold: 75,
      correctionWindowHours: 48,
      allowTeacherPublishResults: false,
      lateFeePerDay: 25,
      receiptPrefix: `${d.shortCode.toUpperCase()}-RCPT`,
      certificatePrefix: `${d.shortCode.toUpperCase()}-CERT`,
      micrositeEnabled: true,
      rfidEnabled: false,
      faceRecognitionEnabled: false,
      gradingBands: [
        { grade: "A+", min: 90, max: 100, points: 10 },
        { grade: "A", min: 80, max: 89, points: 9 },
        { grade: "B", min: 65, max: 79, points: 8 },
        { grade: "C", min: 45, max: 64, points: 6 },
        { grade: "F", min: 0, max: 44, points: 0 },
      ],
    });

    execute(
      db,
      `INSERT INTO institutions (id, slug, name, short_code, institution_type, academic_mode, status, deployment_type, logo_text, primary_color, accent_color, custom_domain, city, state, contact_email, contact_phone, account_manager, setup_completed, enabled_modules_json, config_json, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,?,?,?,?)`,
      [
        instId,
        slug,
        d.institutionName,
        d.shortCode.toUpperCase(),
        d.institutionType,
        d.academicMode,
        "ACTIVE",
        d.deploymentType,
        d.shortCode.slice(0, 2).toUpperCase(),
        "#0F4C5C",
        "#C85A17",
        `${slug}.campusflow.in`,
        d.city,
        d.state,
        d.adminEmail,
        "",
        seller.name,
        JSON.stringify(d.modules),
        defaultConfig,
        now,
        now,
      ],
    );

    // Seed current Academic Year
    execute(
      db,
      `INSERT INTO academic_years (id, institution_id, name, is_current, start_date, end_date) VALUES (?,?, '2026-27', 1, '2026-06-01', '2027-05-01')`,
      [uid("ay"), instId],
    );

    // Create or attach Initial Institution Admin user
    let adminUser = queryOne<{ id: string }>(db, `SELECT id FROM "user" WHERE lower(email) = lower(?)`, [d.adminEmail]);
    let generatedAdminPassword: string | null = null;
    if (!adminUser) {
      const adminUserId = uid("usr");
      generatedAdminPassword = generateTemporaryPassword();
      const tempHash = await hashPassword(generatedAdminPassword);
      execute(
        db,
        `INSERT INTO "user" ("id","name","email","emailVerified","image","createdAt","updatedAt","twoFactorEnabled","platformRole","activeInstitutionId")
         VALUES (?,?,?,1,NULL,?,?,0,'INSTITUTION_USER',?)`,
        [adminUserId, d.adminName, d.adminEmail, now, now, instId],
      );
      execute(
        db,
        `INSERT INTO "account" ("id","accountId","providerId","userId","password","createdAt","updatedAt")
         VALUES (?, ?, 'credential', ?, ?, ?, ?)`,
        [uid("acc"), adminUserId, adminUserId, tempHash, now, now],
      );
      adminUser = { id: adminUserId };
    }

    execute(
      db,
      `INSERT OR IGNORE INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, can_publish_results, status)
       VALUES (?,?,?,'INSTITUTION_ADMIN','NONE','Administration','Initial Campus Admin','ADM-01',0,'ACTIVE')`,
      [uid("mem"), instId, adminUser.id],
    );

    // Subscription + Signed License
    const renewal = new Date(Date.now() + 365 * 86400 * 1000).toISOString();
    const graceEnd = new Date(Date.now() + 395 * 86400 * 1000).toISOString();
    execute(
      db,
      `INSERT INTO subscriptions (id, institution_id, plan_slug, status, billing_cycle, renewal_date, student_limit, staff_limit, updated_at)
       VALUES (?,?,?,'ACTIVE','ANNUAL',?,?,150,?)`,
      [uid("sub"), instId, d.planSlug, renewal.slice(0, 10), d.studentLimit, now],
    );

    const licKey = `CF-LIC-${d.shortCode.toUpperCase()}-${String(Math.floor(1000 + Math.random() * 8999))}`;
    execute(
      db,
      `INSERT INTO licenses (id, license_key, institution_id, deployment_type, enabled_modules_json, student_limit, issued_at, expires_at, grace_ends_at, signature_hash, status)
       VALUES (?,?,?,?,?,?,?,?,?,?, 'ACTIVE')`,
      [
        uid("lic"),
        licKey,
        instId,
        d.deploymentType,
        JSON.stringify(d.modules),
        d.studentLimit,
        now,
        renewal,
        graceEnd,
        signLicensePayload(licKey, instId, d.deploymentType, renewal),
      ],
    );

    // Deployment Job + Onboarding Checklist
    const targetUrl =
      d.deploymentType === "CLOUD" ? `https://${slug}.campusflow.in` : `self-hosted://${slug}`;
    execute(
      db,
      `INSERT INTO deployment_jobs (id, institution_id, deployment_type, target_url, release_version, status, logs_json, created_at, updated_at)
       VALUES (?,?,?,?,?,'ACTIVE',?,?,?)`,
      [
        uid("dep"),
        instId,
        d.deploymentType,
        targetUrl,
        "2.4.0",
        JSON.stringify(["Tenant initialized", "Signed license minted", `Admin invited: ${d.adminEmail}`]),
        now,
        now,
      ],
    );

    const steps = [
      ["setup_identity", "Institution Identity & Branding Configured"],
      ["setup_hierarchy", "Academic Hierarchy (Standards/Courses & Subjects) Built"],
      ["import_records", "Student, Parent & Staff CSV Records Imported"],
      ["configure_fees", "Fee Structures & Receipt Templates Verified"],
      ["go_live", "Principal & Admin Go-Live Sign-Off"],
    ];
    for (let i = 0; i < steps.length; i++) {
      execute(
        db,
        `INSERT INTO onboarding_checklists (id, institution_id, step_key, title, completed, notes, verified_by, sort_order, updated_at)
         VALUES (?,?,?,?,0,'Pending setup wizard','',?,?)`,
        [uid("ob"), instId, steps[i][0], steps[i][1], i + 1, now],
      );
    }

    if (d.sourceRequestId) {
      execute(
        db,
        `UPDATE institution_requests SET provisioned_institution_id = ?, updated_at = ? WHERE id = ?`,
        [instId, now, d.sourceRequestId],
      );
    }

    // Create download token automatically for Self-Hosted or Hybrid
    let dlToken: string | null = null;
    if (d.deploymentType !== "CLOUD") {
      dlToken = createDownloadToken(db, {
        institutionId: instId,
        releaseVersion: "2.4.0",
        licenseKey: licKey,
        createdBy: seller.email,
      }).token;
    }

    logAudit(db, {
      institutionId: instId,
      actorUserId: seller.id,
      actorRole: seller.platformRole,
      action: "INSTITUTION_PROVISIONED",
      targetType: "Institution",
      targetId: slug,
      details: { licenseKey: licKey, deploymentType: d.deploymentType },
    });

    return NextResponse.json(
      { ok: true, institutionId: instId, slug, licenseKey: licKey, downloadToken: dlToken, tempPassword: generatedAdminPassword },
      { status: 201 },
    );
  }

  if (d.action === "TOGGLE_INSTITUTION_STATUS") {
    execute(db, `UPDATE institutions SET status = ?, updated_at = ? WHERE id = ?`, [d.status, now, d.institutionId]);
    logAudit(db, {
      institutionId: d.institutionId,
      actorUserId: seller.id,
      actorRole: seller.platformRole,
      action: `INSTITUTION_${d.status}`,
      targetType: "Institution",
      targetId: d.institutionId,
    });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "CREATE_DOWNLOAD_LINK") {
    const lic = queryOne<{ license_key: string }>(
      db,
      `SELECT license_key FROM licenses WHERE institution_id = ? ORDER BY issued_at DESC LIMIT 1`,
      [d.institutionId],
    );
    if (!lic) {
      return NextResponse.json({ error: "No active license found for institution." }, { status: 404 });
    }
    const dl = createDownloadToken(db, {
      institutionId: d.institutionId,
      releaseVersion: d.releaseVersion,
      licenseKey: lic.license_key,
      createdBy: seller.email,
      ttlHours: d.ttlHours,
    });
    return NextResponse.json({ ok: true, ...dl });
  }

  if (d.action === "MANAGE_LICENSE") {
    const lic = queryOne<{ id: string; license_key: string; institution_id: string; deployment_type: string }>(
      db,
      `SELECT id, license_key, institution_id, deployment_type FROM licenses WHERE id = ?`,
      [d.licenseId],
    );
    if (!lic) return NextResponse.json({ error: "License not found." }, { status: 404 });

    if (d.op === "REVOKE") {
      execute(db, `UPDATE licenses SET status = 'REVOKED' WHERE id = ?`, [lic.id]);
    } else {
      const nextExp = new Date(Date.now() + 365 * 86400 * 1000).toISOString();
      const nextGrace = new Date(Date.now() + 395 * 86400 * 1000).toISOString();
      const sig = signLicensePayload(lic.license_key, lic.institution_id, lic.deployment_type, nextExp);
      execute(
        db,
        `UPDATE licenses SET status = 'ACTIVE', expires_at = ?, grace_ends_at = ?, signature_hash = ? WHERE id = ?`,
        [nextExp, nextGrace, sig, lic.id],
      );
    }
    return NextResponse.json({ ok: true });
  }

  if (d.action === "UPDATE_PLAN") {
    execute(
      db,
      `UPDATE pricing_plans SET annual_price = ?, self_hosted_price = ?, student_limit = ?, support_sla = ?, updated_at = ? WHERE id = ?`,
      [d.annualPrice, d.selfHostedPrice, d.studentLimit, d.supportSla, now, d.planId],
    );
    return NextResponse.json({ ok: true });
  }

  if (d.action === "UPDATE_CMS_HERO") {
    execute(
      db,
      `UPDATE cms_blocks SET title = ?, subtitle = ?, payload_json = ?, updated_by = ?, updated_at = ? WHERE block_key = 'homepage_hero'`,
      [
        d.title,
        d.subtitle,
        JSON.stringify({ primaryCta: "Request a Demo", secondaryCta: "Explore Interactive Demo", announcement: d.announcement }),
        seller.email,
        now,
      ],
    );
    return NextResponse.json({ ok: true });
  }

  if (d.action === "CREATE_RELEASE") {
    execute(db, `UPDATE software_releases SET is_current = 0`);
    execute(
      db,
      `INSERT INTO software_releases (id, version, title, release_notes, security_patch, compatibility_notes, package_sha256, is_current, released_at)
       VALUES (?,?,?,?,?, 'Node 22/24 LTS, PostgreSQL 16+', ?, 1, ?)`,
      [uid("rel"), d.version, d.title, d.releaseNotes, d.securityPatch ? 1 : 0, uid("sha").replace("_", "") + "994a", now.slice(0, 10)],
    );
    return NextResponse.json({ ok: true });
  }

  if (d.action === "UPDATE_TICKET") {
    const tkt = queryOne<{ messages_json: string }>(db, `SELECT messages_json FROM support_tickets WHERE id = ?`, [d.ticketId]);
    if (!tkt) return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    const msgs = JSON.parse(tkt.messages_json || "[]") as Array<{ author: string; body: string; at: string }>;
    if (d.reply.trim()) {
      msgs.push({ author: seller.email, body: d.reply.trim(), at: now });
    }
    execute(
      db,
      `UPDATE support_tickets SET status = ?, assigned_to = ?, messages_json = ?, updated_at = ? WHERE id = ?`,
      [d.status, seller.name, JSON.stringify(msgs), now, d.ticketId],
    );
    return NextResponse.json({ ok: true });
  }

  if (d.action === "SCHEDULE_DEMO") {
    const token = `demo_${uid("tok")}`;
    const expires = new Date(Date.now() + 7 * 86400 * 1000).toISOString();
    execute(
      db,
      `INSERT INTO demo_bookings (id, institution_name, contact_email, scheduled_at, demo_token, demo_mode, expires_at, status, created_at)
       VALUES (?,?,?,?,?,?,?,'SCHEDULED',?)`,
      [uid("demo"), d.institutionName, d.contactEmail, d.scheduledAt, token, d.demoMode, expires, now],
    );
    return NextResponse.json({ ok: true, demoToken: token }, { status: 201 });
  }

  if (d.action === "TOGGLE_ONBOARDING_STEP") {
    execute(
      db,
      `UPDATE onboarding_checklists SET completed = ?, verified_by = ?, updated_at = ? WHERE id = ?`,
      [d.completed ? 1 : 0, seller.name, now, d.stepId],
    );
    return NextResponse.json({ ok: true });
  }

  if (d.action === "UPDATE_LEAD_STATUS") {
    execute(db, `UPDATE sales_leads SET status = ?, notes = ? WHERE id = ?`, [d.status, d.notes, d.leadId]);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
