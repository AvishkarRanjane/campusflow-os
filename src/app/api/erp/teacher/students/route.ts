import { NextResponse } from "next/server";
import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import { execute, getDb, nowIso, queryOne, uid } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import {
  generate12CharPassword,
  generateUnique10DigitLoginId,
} from "@/lib/credentials";
import { canTeacherMarkSection } from "@/lib/rbac";
import { logAudit } from "@/lib/security/audit";

const registerStudentSchema = z.object({
  action: z.literal("REGISTER_STUDENT").optional().default("REGISTER_STUDENT"),
  fullName: z.string().trim().min(2).max(120),
  rollNo: z.string().trim().min(1).max(30),
  admissionNo: z.string().trim().max(40).optional().default(""),
  academicUnitId: z.string().trim().min(2),
  sectionBatchId: z.string().trim().min(2),
  dateOfBirth: z.string().trim().max(30).optional().default(""),
  gender: z.string().trim().max(24).optional().default(""),
  address: z.string().trim().max(250).optional().default(""),
  email: z.string().trim().email().or(z.literal("")).optional().default(""),
  phone: z.string().trim().max(30).optional().default(""),
  parentName: z.string().trim().min(2).max(120),
  parentMobile: z.string().trim().min(6).max(30),
  parentEmail: z.string().trim().email().or(z.literal("")).optional().default(""),
  relationship: z.string().trim().max(40).optional().default("Guardian"),
});

const resetPasswordSchema = z.object({
  action: z.literal("RESET_CREDENTIAL"),
  studentId: z.string().min(2),
});

async function createCredentialUser(
  db: DatabaseSync,
  params: {
    instId: string;
    name: string;
    email: string;
    mobile: string;
    portalRole: "STUDENT" | "PARENT";
    departmentName: string;
    designation: string;
    now: string;
  },
): Promise<{ userId: string; loginId: string; initialPassword: string; email: string }> {
  const cleanEmail = params.email.trim().toLowerCase();
  const existing = queryOne<{ id: string; loginId: string | null }>(
    db,
    `SELECT id, "loginId" FROM "user" WHERE lower(email) = ?`,
    [cleanEmail],
  );
  if (existing) {
    const loginId = existing.loginId || generateUnique10DigitLoginId(db);
    if (!existing.loginId) {
      execute(db, `UPDATE "user" SET "loginId" = ? WHERE id = ?`, [loginId, existing.id]);
    }
    const freshPassword = generate12CharPassword();
    const freshHash = await hashPassword(freshPassword);
    execute(
      db,
      `UPDATE "account" SET "password" = ?, "updatedAt" = ? WHERE "userId" = ? AND "providerId" = 'credential'`,
      [freshHash, params.now, existing.id],
    );
    execute(db, `UPDATE "user" SET "mustChangePassword" = 1 WHERE id = ?`, [existing.id]);
    execute(
      db,
      `INSERT OR REPLACE INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, mobile_number, can_publish_results, status)
       VALUES (?,?,?,?,?,?,?,'',?,0,'ACTIVE')`,
      [
        uid("mem"),
        params.instId,
        existing.id,
        params.portalRole,
        "NONE",
        params.departmentName,
        params.designation,
        params.mobile,
      ],
    );
    return { userId: existing.id, loginId, initialPassword: freshPassword, email: cleanEmail };
  }

  const userId = uid("usr");
  const loginId = generateUnique10DigitLoginId(db);
  const initialPassword = generate12CharPassword();
  const hash = await hashPassword(initialPassword);

  execute(
    db,
    `INSERT INTO "user" ("id","name","email","emailVerified","image","createdAt","updatedAt","twoFactorEnabled","platformRole","activeInstitutionId","loginId","mustChangePassword","mobileNumber","isActive")
     VALUES (?,?,?,1,NULL,?,?,0,'INSTITUTION_USER',?,?,1,?,1)`,
    [userId, params.name.trim(), cleanEmail, params.now, params.now, params.instId, loginId, params.mobile],
  );
  execute(
    db,
    `INSERT INTO "account" ("id","accountId","providerId","userId","password","createdAt","updatedAt")
     VALUES (?, ?, 'credential', ?, ?, ?, ?)`,
    [uid("acc"), userId, userId, hash, params.now, params.now],
  );
  execute(
    db,
    `INSERT INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, mobile_number, can_publish_results, status)
     VALUES (?,?,?,?,?,?,?,'',?,0,'ACTIVE')`,
    [
      uid("mem"),
      params.instId,
      userId,
      params.portalRole,
      "NONE",
      params.departmentName,
      params.designation,
      params.mobile,
    ],
  );

  return { userId, loginId, initialPassword, email: cleanEmail };
}

export async function POST(request: Request) {
  const ctx = await getErpContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const role = ctx.membership.portal_role;
  if (!["TEACHER", "HOD", "PRINCIPAL", "INSTITUTION_ADMIN"].includes(role)) {
    return NextResponse.json({ error: "Only assigned Class Teachers or Administrators may register students." }, { status: 403 });
  }

  const raw = await request.json().catch(() => null);
  const db = getDb();
  const instId = ctx.institution.id;
  const now = nowIso();

  if (raw && (raw as { action?: string }).action === "RESET_CREDENTIAL") {
    const parsedReset = resetPasswordSchema.safeParse(raw);
    if (!parsedReset.success) {
      return NextResponse.json({ error: "Invalid student credential reset request." }, { status: 400 });
    }
    const stu = queryOne<{
      id: string;
      user_id: string | null;
      full_name: string;
      section_batch_id: string;
      login_id: string;
    }>(
      db,
      `SELECT id, user_id, full_name, section_batch_id, login_id FROM students WHERE id = ? AND institution_id = ?`,
      [parsedReset.data.studentId, instId],
    );
    if (!stu || !stu.user_id) {
      return NextResponse.json({ error: "Student login record not found in your institution." }, { status: 404 });
    }
    if (role === "TEACHER" && !canTeacherMarkSection(db, instId, ctx.userId, stu.section_batch_id)) {
      return NextResponse.json({ error: "Forbidden: You can only manage students in your assigned classes." }, { status: 403 });
    }
    const tempPassword = generate12CharPassword();
    const hash = await hashPassword(tempPassword);
    execute(
      db,
      `UPDATE "account" SET "password" = ?, "updatedAt" = ? WHERE "userId" = ? AND "providerId" = 'credential'`,
      [hash, now, stu.user_id],
    );
    execute(db, `UPDATE "user" SET "mustChangePassword" = 1, "updatedAt" = ? WHERE id = ?`, [now, stu.user_id]);
    execute(db, `DELETE FROM "session" WHERE "userId" = ?`, [stu.user_id]);

    logAudit(db, {
      institutionId: instId,
      actorUserId: ctx.userId,
      actorRole: role,
      action: "CLASS_STUDENT_PASSWORD_RESET",
      targetType: "Student",
      targetId: stu.id,
    });

    return NextResponse.json({
      ok: true,
      studentName: stu.full_name,
      loginId: stu.login_id,
      temporaryPassword: tempPassword,
    });
  }

  const parsed = registerStudentSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid student registration fields.", issues: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;

  // Teachers strictly scoped to assigned classes
  if (role === "TEACHER" && !canTeacherMarkSection(db, instId, ctx.userId, d.sectionBatchId)) {
    return NextResponse.json(
      { error: "Forbidden: Teachers may only add students to their assigned class/division." },
      { status: 403 },
    );
  }

  const unit = queryOne<{ id: string }>(
    db,
    `SELECT id FROM academic_units WHERE id = ? AND institution_id = ?`,
    [d.academicUnitId, instId],
  );
  const section = queryOne<{ id: string }>(
    db,
    `SELECT id FROM section_batches WHERE id = ? AND institution_id = ?`,
    [d.sectionBatchId, instId],
  );
  if (!unit || !section) {
    return NextResponse.json({ error: "Selected Class or Division does not belong to your institution." }, { status: 400 });
  }

  const cleanAdmissionNo =
    d.admissionNo || `${ctx.institution.short_code}-${new Date().getFullYear()}-${d.rollNo}-${Math.floor(10 + Math.random() * 89)}`;
  const placeholderDomain = `${ctx.institution.slug}.campusflow.in`;

  const stuSeedEmail = d.email || `student.${cleanAdmissionNo.toLowerCase().replace(/[^a-z0-9]/g, "")}.${Date.now()}@${placeholderDomain}`;
  const stuCred = await createCredentialUser(db, {
    instId,
    name: d.fullName,
    email: stuSeedEmail,
    mobile: d.phone || d.parentMobile,
    portalRole: "STUDENT",
    departmentName: "Academics",
    designation: "Student",
    now,
  });

  const stuId = uid("stu");
  execute(
    db,
    `INSERT INTO students (
       id, institution_id, user_id, admission_no, full_name, email, phone,
       academic_unit_id, section_batch_id, roll_no, status, medical_notes, gov_id_masked,
       admission_date, date_of_birth, gender, address, parent_name, parent_mobile, parent_email, login_id
     ) VALUES (?,?,?,?,?,?,?,?,?,?,'ACTIVE','None recorded','XXXX-XXXX-0000',?,?,?,?,?,?,?,?)`,
    [
      stuId,
      instId,
      stuCred.userId,
      cleanAdmissionNo,
      d.fullName,
      stuCred.email,
      d.phone || d.parentMobile,
      d.academicUnitId,
      d.sectionBatchId,
      d.rollNo,
      now.slice(0, 10),
      d.dateOfBirth,
      d.gender,
      d.address,
      d.parentName,
      d.parentMobile,
      d.parentEmail || "",
      stuCred.loginId,
    ],
  );

  const parentSeedEmail =
    d.parentEmail || `parent.${stuCred.loginId}@${placeholderDomain}`;
  const parentCred = await createCredentialUser(db, {
    instId,
    name: d.parentName,
    email: parentSeedEmail,
    mobile: d.parentMobile,
    portalRole: "PARENT",
    departmentName: "Guardian",
    designation: d.relationship,
    now,
  });

  execute(
    db,
    `INSERT OR IGNORE INTO guardian_links (id, institution_id, parent_user_id, student_id, relationship, verified)
     VALUES (?,?,?,?,?,1)`,
    [uid("gl"), instId, parentCred.userId, stuId, d.relationship],
  );

  execute(db, `UPDATE institutions SET updated_at = ? WHERE id = ?`, [now, instId]);

  logAudit(db, {
    institutionId: instId,
    actorUserId: ctx.userId,
    actorRole: role,
    action: "CLASS_TEACHER_REGISTERED_STUDENT",
    targetType: "Student",
    targetId: stuId,
    details: { studentLoginId: stuCred.loginId, parentLoginId: parentCred.loginId, sectionBatchId: d.sectionBatchId },
  });

  return NextResponse.json({
    ok: true,
    studentId: stuId,
    admissionNo: cleanAdmissionNo,
    studentLoginId: stuCred.loginId,
    studentInitialPassword: stuCred.initialPassword,
    parentLoginId: parentCred.loginId,
    parentInitialPassword: parentCred.initialPassword,
  });
}
