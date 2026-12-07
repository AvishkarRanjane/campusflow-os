import { NextResponse } from "next/server";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import { hashPassword } from "better-auth/crypto";
import { execute, getDb, nowIso, queryAll, queryOne, uid } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import { STARTER_TEMPLATES } from "@/lib/academic-mode";
import {
  generate12CharPassword,
  generateUnique10DigitLoginId,
} from "@/lib/credentials";
import { logAudit } from "@/lib/security/audit";

const adminSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("SAVE_IDENTITY"),
    name: z.string().min(2),
    shortCode: z.string().min(2).max(12),
    logoText: z.string().min(1).max(4),
    logoDataUrl: z.string().max(600000).optional(),
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    tagline: z.string().max(160),
    customDomain: z.string().max(120),
    contactEmail: z.string().email().or(z.literal("")),
    contactPhone: z.string().max(40),
    city: z.string().max(80).optional().default(""),
    state: z.string().max(80).optional().default(""),
    address: z.string().max(300).optional().default(""),
    website: z.string().max(180).optional().default(""),
    principalName: z.string().max(120).optional().default(""),
    academicYear: z.string().max(40).optional().default("2026-27"),
    micrositeEnabled: z.boolean(),
  }),
  z.object({
    action: z.literal("SWITCH_ACADEMIC_MODE"),
    academicMode: z.enum(["SCHOOL", "COLLEGE"]),
  }),
  z.object({
    action: z.literal("APPLY_STARTER_TEMPLATE"),
    templateKey: z.string().min(2),
  }),
  z.object({
    action: z.literal("ADD_UNIT"),
    name: z.string().min(1),
    departmentName: z.string().min(1),
  }),
  z.object({
    action: z.literal("DELETE_UNIT"),
    unitId: z.string(),
  }),
  z.object({
    action: z.literal("ADD_SECTION"),
    academicUnitId: z.string(),
    name: z.string().min(1),
    semesterLabel: z.string().optional().default(""),
  }),
  z.object({
    action: z.literal("ADD_SUBJECT"),
    academicUnitId: z.string(),
    code: z.string().min(2),
    name: z.string().min(2),
    maxMarks: z.number().int().min(10).max(500),
    passMarks: z.number().int().min(1).max(400),
    credits: z.number().int().min(1).max(20),
  }),
  z.object({
    action: z.literal("ADD_EXAMINATION"),
    title: z.string().min(2),
    examType: z.string().min(2),
    examDate: z.string().min(4),
  }),
  z.object({
    action: z.literal("SAVE_POLICIES"),
    attendanceThreshold: z.number().int().min(50).max(95),
    correctionWindowHours: z.number().int().min(1).max(720),
    allowTeacherPublishResults: z.boolean(),
    lateFeePerDay: z.number().int().min(0).max(5000),
    receiptPrefix: z.string().min(2).max(20),
    certificatePrefix: z.string().min(2).max(20),
    rfidEnabled: z.boolean(),
    faceRecognitionEnabled: z.boolean(),
    bonafideTemplate: z.string().min(10),
    transferTemplate: z.string().min(10),
  }),
  z.object({
    action: z.literal("TOGGLE_MODULES"),
    enabledModules: z.array(z.string()).min(1),
  }),
  z.object({
    action: z.literal("ADD_FEE_HEAD"),
    title: z.string().min(2),
    category: z.string().min(2),
    amount: z.number().int().positive(),
    dueDate: z.string().min(4),
    installmentLabel: z.string().min(2),
    academicUnitId: z.string().optional(),
  }),
  z.object({
    action: z.literal("SYNC_FEE_LEDGER"),
    feeStructureId: z.string().optional(),
  }),
  z.object({
    action: z.literal("UPSERT_CUSTOM_ROLE"),
    name: z.string().min(2),
    description: z.string().max(200),
    permissions: z.record(z.string(), z.string()),
  }),
  z.object({
    action: z.literal("ADD_STAFF_USER"),
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6).max(80).optional(),
    portalRole: z.string().min(2),
    officeWorkspace: z.string().default("NONE"),
    departmentName: z.string().default("General"),
    designation: z.string().default("Staff"),
    employeeCode: z.string().max(40).optional().default(""),
    mobileNumber: z.string().max(30).optional().default(""),
    assignedSectionId: z.string().optional().default(""),
    assignedSubjectId: z.string().optional().default(""),
    setAsClassLead: z.boolean().optional().default(false),
    canPublishResults: z.boolean().default(false),
  }),
  z.object({
    action: z.literal("UPDATE_STAFF_USER"),
    membershipId: z.string().min(2),
    name: z.string().min(2),
    portalRole: z.string().min(2),
    officeWorkspace: z.string().default("NONE"),
    departmentName: z.string().default("General"),
    designation: z.string().default("Staff"),
    employeeCode: z.string().max(40).optional().default(""),
    mobileNumber: z.string().max(30).optional().default(""),
    canPublishResults: z.boolean().default(false),
  }),
  z.object({
    action: z.literal("SET_STAFF_STATUS"),
    userId: z.string().min(2),
    status: z.enum(["ACTIVE", "INACTIVE"]),
  }),
  z.object({
    action: z.literal("RESET_USER_PASSWORD"),
    userId: z.string().min(2),
  }),
  z.object({
    action: z.literal("ASSIGN_TEACHER"),
    teacherUserId: z.string().min(2),
    sectionBatchId: z.string().min(2),
    subjectId: z.string().min(2),
    setAsClassLead: z.boolean().optional().default(false),
  }),
  z.object({
    action: z.literal("REMOVE_TEACHER_ASSIGNMENT"),
    assignmentId: z.string().min(2),
  }),
  z.object({
    action: z.literal("ADD_STUDENT_WITH_PARENT"),
    fullName: z.string().min(2),
    admissionNo: z.string().max(40).optional().default(""),
    rollNo: z.string().min(1),
    academicUnitId: z.string().min(2),
    sectionBatchId: z.string().min(2),
    dateOfBirth: z.string().max(30).optional().default(""),
    gender: z.string().max(24).optional().default(""),
    address: z.string().max(250).optional().default(""),
    email: z.string().email().or(z.literal("")).optional().default(""),
    phone: z.string().max(30).optional().default(""),
    studentPassword: z.string().min(6).max(80).optional(),
    createStudentLogin: z.boolean().default(true),
    parentName: z.string().max(120).optional().default(""),
    parentMobile: z.string().max(30).optional().default(""),
    parentEmail: z.string().email().or(z.literal("")).optional().default(""),
    relationship: z.string().max(40).optional().default("Guardian"),
    parentPassword: z.string().min(6).max(80).optional(),
    createParentLogin: z.boolean().default(true),
    attachFees: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("IMPORT_CSV_STUDENTS"),
    dryRun: z.boolean(),
    csvText: z.string().min(5),
  }),
  z.object({
    action: z.literal("COMPLETE_SETUP"),
  }),
]);

async function provisionPortalAccount(
  db: DatabaseSync,
  params: {
    name: string;
    email: string;
    password?: string;
    instId: string;
    portalRole: string;
    officeWorkspace: string;
    departmentName: string;
    designation: string;
    employeeCode?: string;
    mobileNumber?: string;
    canPublishResults: boolean;
    now: string;
  },
): Promise<{ userId: string; loginId: string; tempPassword: string | null }> {
  const cleanEmail = params.email.trim().toLowerCase();
  const existing = queryOne<{ id: string; loginId: string | null }>(
    db,
    `SELECT id, "loginId" FROM "user" WHERE lower(email) = ?`,
    [cleanEmail],
  );
  let userId = existing?.id;
  let loginId = existing?.loginId || "";
  let issuedPassword: string | null = null;

  if (!userId) {
    userId = uid("usr");
    loginId = generateUnique10DigitLoginId(db);
    const chosen = params.password?.trim() || generate12CharPassword();
    const mustChange = params.password?.trim() ? 0 : 1;
    issuedPassword = chosen;
    const hash = await hashPassword(chosen);
    execute(
      db,
      `INSERT INTO "user" ("id","name","email","emailVerified","image","createdAt","updatedAt","twoFactorEnabled","platformRole","activeInstitutionId","loginId","mustChangePassword","mobileNumber","isActive")
       VALUES (?,?,?,1,NULL,?,?,0,'INSTITUTION_USER',?,?,?,?,1)`,
      [userId, params.name.trim(), cleanEmail, params.now, params.now, params.instId, loginId, mustChange, params.mobileNumber || ""],
    );
    execute(
      db,
      `INSERT INTO "account" ("id","accountId","providerId","userId","password","createdAt","updatedAt")
       VALUES (?, ?, 'credential', ?, ?, ?, ?)`,
      [uid("acc"), userId, userId, hash, params.now, params.now],
    );
  } else if (!loginId) {
    loginId = generateUnique10DigitLoginId(db);
    execute(db, `UPDATE "user" SET "loginId" = ? WHERE id = ?`, [loginId, userId]);
  }

  const empCode =
    params.portalRole === "STUDENT" || params.portalRole === "PARENT"
      ? ""
      : params.employeeCode?.trim() || `EMP-${String(Math.floor(100 + Math.random() * 899))}`;

  execute(
    db,
    `INSERT OR REPLACE INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, mobile_number, can_publish_results, status)
     VALUES (?,?,?,?,?,?,?,?,?,?, 'ACTIVE')`,
    [
      uid("mem"),
      params.instId,
      userId,
      params.portalRole,
      params.portalRole === "OFFICE" ? params.officeWorkspace : "NONE",
      params.departmentName,
      params.designation,
      empCode,
      params.mobileNumber || "",
      params.canPublishResults ? 1 : 0,
    ],
  );

  return { userId, loginId, tempPassword: issuedPassword };
}

function attachFeeHeadsToStudent(db: DatabaseSync, instId: string, studentId: string, targetFeeId?: string): number {
  const structures = targetFeeId
    ? queryAll<{ id: string; amount: number }>(db, `SELECT id, amount FROM fee_structures WHERE institution_id = ? AND id = ?`, [instId, targetFeeId])
    : queryAll<{ id: string; amount: number }>(db, `SELECT id, amount FROM fee_structures WHERE institution_id = ?`, [instId]);
  let created = 0;
  for (const fs of structures) {
    const exists = queryOne<{ id: string }>(
      db,
      `SELECT id FROM fee_ledger WHERE institution_id = ? AND student_id = ? AND fee_structure_id = ?`,
      [instId, studentId, fs.id],
    );
    if (!exists) {
      execute(
        db,
        `INSERT INTO fee_ledger (id, institution_id, student_id, fee_structure_id, amount_due, concession_amount, amount_paid, status)
         VALUES (?,?,?,?,?,0,0,'PENDING')`,
        [uid("fl"), instId, studentId, fs.id, fs.amount],
      );
      created++;
    }
  }
  return created;
}

export async function POST(request: Request) {
  const ctx = await getErpContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (ctx.membership.portal_role !== "INSTITUTION_ADMIN" && ctx.membership.portal_role !== "PRINCIPAL") {
    return NextResponse.json({ error: "Only Institution Admin or Principal may modify system configuration." }, { status: 403 });
  }
  if (!ctx.license.canWrite) {
    return NextResponse.json({ error: ctx.license.message }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid configuration payload.", issues: parsed.error.flatten() }, { status: 400 });
  }

  const db = getDb();
  const instId = ctx.institution.id;
  const now = nowIso();
  const cfg = { ...ctx.config };
  const d = parsed.data;

  // Keep institution.updated_at fresh for live Mobile & Desktop sync polling
  const touchInstitution = () => {
    execute(db, `UPDATE institutions SET updated_at = ? WHERE id = ?`, [now, instId]);
  };

  if (d.action === "SAVE_IDENTITY") {
    cfg.tagline = d.tagline;
    cfg.micrositeEnabled = d.micrositeEnabled;
    const nextLogoData =
      typeof d.logoDataUrl === "string" && (d.logoDataUrl === "" || d.logoDataUrl.startsWith("data:image/"))
        ? d.logoDataUrl
        : ctx.institution.logo_data_url;
    execute(
      db,
      `UPDATE institutions
       SET name = ?, short_code = ?, logo_text = ?, logo_data_url = ?, primary_color = ?, accent_color = ?,
           custom_domain = ?, contact_email = ?, contact_phone = ?, city = ?, state = ?,
           address = ?, website = ?, principal_name = ?, academic_year = ?, config_json = ?, updated_at = ?
       WHERE id = ?`,
      [
        d.name,
        d.shortCode.toUpperCase(),
        d.logoText.toUpperCase(),
        nextLogoData,
        d.primaryColor,
        d.accentColor,
        d.customDomain,
        d.contactEmail,
        d.contactPhone,
        d.city,
        d.state,
        d.address,
        d.website,
        d.principalName,
        d.academicYear,
        JSON.stringify(cfg),
        now,
        instId,
      ],
    );
  } else if (d.action === "SWITCH_ACADEMIC_MODE") {
    execute(db, `UPDATE institutions SET academic_mode = ?, updated_at = ? WHERE id = ?`, [d.academicMode, now, instId]);
  } else if (d.action === "APPLY_STARTER_TEMPLATE") {
    const tpl = STARTER_TEMPLATES.find((t) => t.key === d.templateKey);
    if (!tpl) return NextResponse.json({ error: "Template not found." }, { status: 404 });

    execute(db, `UPDATE institutions SET academic_mode = ?, updated_at = ? WHERE id = ?`, [tpl.academicMode, now, instId]);
    for (let uIdx = 0; uIdx < tpl.units.length; uIdx++) {
      const u = tpl.units[uIdx];
      const existingUnit = queryOne<{ id: string }>(
        db,
        `SELECT id FROM academic_units WHERE institution_id = ? AND name = ?`,
        [instId, u.name],
      );
      const unitId = existingUnit?.id ?? uid("unit");
      if (!existingUnit) {
        execute(
          db,
          `INSERT INTO academic_units (id, institution_id, name, kind, department_name, sort_order) VALUES (?,?,?,?,?,?)`,
          [unitId, instId, u.name, u.kind, u.department, uIdx + 1],
        );
      }
      for (const sec of u.sections) {
        const existsSec = queryOne<{ id: string }>(
          db,
          `SELECT id FROM section_batches WHERE institution_id = ? AND academic_unit_id = ? AND name = ?`,
          [instId, unitId, sec.name],
        );
        if (!existsSec) {
          execute(
            db,
            `INSERT INTO section_batches (id, institution_id, academic_unit_id, name, semester_label) VALUES (?,?,?,?,?)`,
            [uid("sec"), instId, unitId, sec.name, sec.semesterLabel],
          );
        }
      }
      for (const sub of u.subjects) {
        const existsSub = queryOne<{ id: string }>(
          db,
          `SELECT id FROM subjects WHERE institution_id = ? AND academic_unit_id = ? AND code = ?`,
          [instId, unitId, sub.code],
        );
        if (!existsSub) {
          execute(
            db,
            `INSERT INTO subjects (id, institution_id, academic_unit_id, code, name, max_marks, pass_marks, credits) VALUES (?,?,?,?,?,?,?,?)`,
            [uid("sub"), instId, unitId, sub.code, sub.name, sub.maxMarks, sub.passMarks, sub.credits],
          );
        }
      }
    }
    for (const fc of tpl.feeCategories) {
      const existsFee = queryOne<{ id: string }>(
        db,
        `SELECT id FROM fee_structures WHERE institution_id = ? AND title = ?`,
        [instId, fc.title],
      );
      if (!existsFee) {
        execute(
          db,
          `INSERT INTO fee_structures (id, institution_id, title, category, amount, due_date, installment_label) VALUES (?,?,?,?,?,'2027-01-15',?)`,
          [uid("fs"), instId, fc.title, fc.category, fc.amount, fc.installmentLabel],
        );
      }
    }
  } else if (d.action === "ADD_UNIT") {
    const kind = ctx.institution.academic_mode === "COLLEGE" ? "COURSE" : "STANDARD";
    execute(
      db,
      `INSERT INTO academic_units (id, institution_id, name, kind, department_name, sort_order) VALUES (?,?,?,?,?,99)`,
      [uid("unit"), instId, d.name, kind, d.departmentName],
    );
    touchInstitution();
  } else if (d.action === "DELETE_UNIT") {
    const stuCount = queryOne<{ cnt: number }>(
      db,
      `SELECT COUNT(*) AS cnt FROM students WHERE institution_id = ? AND academic_unit_id = ?`,
      [instId, d.unitId],
    );
    if ((stuCount?.cnt ?? 0) > 0) {
      return NextResponse.json({ error: "Cannot delete unit with enrolled students. Reassign students first." }, { status: 400 });
    }
    execute(db, `DELETE FROM academic_units WHERE id = ? AND institution_id = ?`, [d.unitId, instId]);
    touchInstitution();
  } else if (d.action === "ADD_SECTION") {
    execute(
      db,
      `INSERT INTO section_batches (id, institution_id, academic_unit_id, name, semester_label) VALUES (?,?,?,?,?)`,
      [uid("sec"), instId, d.academicUnitId, d.name, d.semesterLabel],
    );
    touchInstitution();
  } else if (d.action === "ADD_SUBJECT") {
    execute(
      db,
      `INSERT INTO subjects (id, institution_id, academic_unit_id, code, name, max_marks, pass_marks, credits) VALUES (?,?,?,?,?,?,?,?)`,
      [uid("sub"), instId, d.academicUnitId, d.code.toUpperCase(), d.name, d.maxMarks, d.passMarks, d.credits],
    );
    touchInstitution();
  } else if (d.action === "ADD_EXAMINATION") {
    let year = queryOne<{ id: string }>(
      db,
      `SELECT id FROM academic_years WHERE institution_id = ? ORDER BY is_current DESC LIMIT 1`,
      [instId],
    );
    if (!year) {
      const yrId = uid("ay");
      execute(
        db,
        `INSERT INTO academic_years (id, institution_id, name, is_current, start_date, end_date) VALUES (?,?,'2026-27',1,'2026-06-01','2027-05-01')`,
        [yrId, instId],
      );
      year = { id: yrId };
    }
    execute(
      db,
      `INSERT INTO examinations (id, institution_id, title, exam_type, academic_year_id, exam_date, status) VALUES (?,?,?,?,?,?,'SCHEDULED')`,
      [uid("ex"), instId, d.title, d.examType, year.id, d.examDate],
    );
    touchInstitution();
  } else if (d.action === "SAVE_POLICIES") {
    cfg.attendanceThreshold = d.attendanceThreshold;
    cfg.correctionWindowHours = d.correctionWindowHours;
    cfg.allowTeacherPublishResults = d.allowTeacherPublishResults;
    cfg.lateFeePerDay = d.lateFeePerDay;
    cfg.receiptPrefix = d.receiptPrefix;
    cfg.certificatePrefix = d.certificatePrefix;
    cfg.rfidEnabled = d.rfidEnabled;
    cfg.faceRecognitionEnabled = d.faceRecognitionEnabled;
    cfg.certificateTemplates = {
      ...(typeof cfg.certificateTemplates === "object" && cfg.certificateTemplates ? cfg.certificateTemplates : {}),
      BONAFIDE: d.bonafideTemplate,
      TRANSFER: d.transferTemplate,
    };
    execute(db, `UPDATE institutions SET config_json = ?, updated_at = ? WHERE id = ?`, [JSON.stringify(cfg), now, instId]);
  } else if (d.action === "TOGGLE_MODULES") {
    execute(
      db,
      `UPDATE institutions SET enabled_modules_json = ?, updated_at = ? WHERE id = ?`,
      [JSON.stringify(d.enabledModules), now, instId],
    );
  } else if (d.action === "ADD_FEE_HEAD") {
    execute(
      db,
      `INSERT INTO fee_structures (id, institution_id, title, academic_unit_id, category, amount, due_date, installment_label) VALUES (?,?,?,?,?,?,?,?)`,
      [uid("fs"), instId, d.title, d.academicUnitId || null, d.category, d.amount, d.dueDate, d.installmentLabel],
    );
    touchInstitution();
  } else if (d.action === "SYNC_FEE_LEDGER") {
    const activeStudents = queryAll<{ id: string }>(
      db,
      `SELECT id FROM students WHERE institution_id = ? AND status = 'ACTIVE'`,
      [instId],
    );
    let createdCount = 0;
    for (const stu of activeStudents) {
      createdCount += attachFeeHeadsToStudent(db, instId, stu.id, d.feeStructureId);
    }
    touchInstitution();
    return NextResponse.json({ ok: true, createdCount });
  } else if (d.action === "UPSERT_CUSTOM_ROLE") {
    execute(
      db,
      `INSERT INTO custom_roles (id, institution_id, name, description, permissions_json, updated_at) VALUES (?,?,?,?,?,?)`,
      [uid("crole"), instId, d.name, d.description, JSON.stringify(d.permissions), now],
    );
    touchInstitution();
  } else if (d.action === "ADD_STAFF_USER") {
    const account = await provisionPortalAccount(db, {
      name: d.name,
      email: d.email,
      password: d.password,
      instId,
      portalRole: d.portalRole,
      officeWorkspace: d.officeWorkspace,
      departmentName: d.departmentName,
      designation: d.designation,
      employeeCode: d.employeeCode,
      mobileNumber: d.mobileNumber,
      canPublishResults: d.canPublishResults,
      now,
    });
    if (d.assignedSectionId && d.assignedSubjectId && (d.portalRole === "TEACHER" || d.portalRole === "HOD")) {
      execute(
        db,
        `INSERT INTO teacher_assignments (id, institution_id, teacher_user_id, section_batch_id, subject_id) VALUES (?,?,?,?,?)`,
        [uid("ta"), instId, account.userId, d.assignedSectionId, d.assignedSubjectId],
      );
      if (d.setAsClassLead) {
        execute(
          db,
          `UPDATE section_batches SET class_lead_user_id = ? WHERE id = ? AND institution_id = ?`,
          [account.userId, d.assignedSectionId, instId],
        );
      }
    }
    touchInstitution();
    logAudit(db, {
      institutionId: instId,
      actorUserId: ctx.userId,
      actorRole: ctx.membership.portal_role,
      action: "ADMIN_ADD_STAFF_USER",
      targetType: "InstitutionMembership",
      targetId: account.loginId || d.email,
    });
    return NextResponse.json({
      ok: true,
      email: d.email.trim().toLowerCase(),
      loginId: account.loginId,
      tempPassword: account.tempPassword,
      portalRole: d.portalRole,
    });
  } else if (d.action === "UPDATE_STAFF_USER") {
    const mem = queryOne<{ id: string; user_id: string }>(
      db,
      `SELECT id, user_id FROM institution_memberships WHERE id = ? AND institution_id = ?`,
      [d.membershipId, instId],
    );
    if (!mem) {
      return NextResponse.json({ error: "Staff membership not found in your institution." }, { status: 404 });
    }
    execute(
      db,
      `UPDATE "user" SET name = ?, "mobileNumber" = ?, "updatedAt" = ? WHERE id = ?`,
      [d.name.trim(), d.mobileNumber, now, mem.user_id],
    );
    execute(
      db,
      `UPDATE institution_memberships
       SET portal_role = ?, office_workspace = ?, department_name = ?, designation = ?,
           employee_code = ?, mobile_number = ?, can_publish_results = ?
       WHERE id = ? AND institution_id = ?`,
      [
        d.portalRole,
        d.portalRole === "OFFICE" ? d.officeWorkspace : "NONE",
        d.departmentName,
        d.designation,
        d.employeeCode,
        d.mobileNumber,
        d.canPublishResults ? 1 : 0,
        mem.id,
        instId,
      ],
    );
    touchInstitution();
    logAudit(db, {
      institutionId: instId,
      actorUserId: ctx.userId,
      actorRole: ctx.membership.portal_role,
      action: "ADMIN_UPDATE_STAFF_USER",
      targetType: "InstitutionMembership",
      targetId: mem.id,
    });
  } else if (d.action === "SET_STAFF_STATUS") {
    const mem = queryOne<{ id: string; user_id: string }>(
      db,
      `SELECT id, user_id FROM institution_memberships WHERE user_id = ? AND institution_id = ? LIMIT 1`,
      [d.userId, instId],
    );
    if (!mem) {
      return NextResponse.json({ error: "User does not belong to your institution." }, { status: 404 });
    }
    if (d.userId === ctx.userId && d.status === "INACTIVE") {
      return NextResponse.json({ error: "You cannot deactivate your own active session." }, { status: 400 });
    }
    execute(
      db,
      `UPDATE institution_memberships SET status = ? WHERE user_id = ? AND institution_id = ?`,
      [d.status, d.userId, instId],
    );
    const activeElsewhere = queryOne<{ cnt: number }>(
      db,
      `SELECT COUNT(*) AS cnt FROM institution_memberships WHERE user_id = ? AND status = 'ACTIVE'`,
      [d.userId],
    );
    const userActiveFlag = d.status === "ACTIVE" || (activeElsewhere?.cnt ?? 0) > 0 ? 1 : 0;
    execute(db, `UPDATE "user" SET "isActive" = ?, "updatedAt" = ? WHERE id = ?`, [userActiveFlag, now, d.userId]);
    if (d.status === "INACTIVE") {
      execute(db, `DELETE FROM "session" WHERE "userId" = ?`, [d.userId]);
    }
    touchInstitution();
    logAudit(db, {
      institutionId: instId,
      actorUserId: ctx.userId,
      actorRole: ctx.membership.portal_role,
      action: d.status === "INACTIVE" ? "ADMIN_DEACTIVATED_USER" : "ADMIN_REACTIVATED_USER",
      targetType: "User",
      targetId: d.userId,
    });
  } else if (d.action === "RESET_USER_PASSWORD") {
    const mem = queryOne<{ user_id: string }>(
      db,
      `SELECT user_id FROM institution_memberships WHERE user_id = ? AND institution_id = ? LIMIT 1`,
      [d.userId, instId],
    );
    if (!mem) {
      return NextResponse.json({ error: "User not found in your institution." }, { status: 404 });
    }
    const targetUser = queryOne<{ email: string; loginId: string | null }>(
      db,
      `SELECT email, "loginId" FROM "user" WHERE id = ?`,
      [d.userId],
    );
    const nextPass = generate12CharPassword();
    const nextHash = await hashPassword(nextPass);
    execute(
      db,
      `UPDATE "account" SET "password" = ?, "updatedAt" = ? WHERE "userId" = ? AND "providerId" = 'credential'`,
      [nextHash, now, d.userId],
    );
    execute(db, `UPDATE "user" SET "mustChangePassword" = 1, "updatedAt" = ? WHERE id = ?`, [now, d.userId]);
    execute(db, `DELETE FROM "session" WHERE "userId" = ?`, [d.userId]);
    logAudit(db, {
      institutionId: instId,
      actorUserId: ctx.userId,
      actorRole: ctx.membership.portal_role,
      action: "ADMIN_RESET_PASSWORD",
      targetType: "User",
      targetId: d.userId,
    });
    return NextResponse.json({
      ok: true,
      email: targetUser?.email || "",
      loginId: targetUser?.loginId || "",
      tempPassword: nextPass,
    });
  } else if (d.action === "ASSIGN_TEACHER") {
    const existing = queryOne<{ id: string }>(
      db,
      `SELECT id FROM teacher_assignments WHERE institution_id = ? AND teacher_user_id = ? AND section_batch_id = ? AND subject_id = ?`,
      [instId, d.teacherUserId, d.sectionBatchId, d.subjectId],
    );
    if (!existing) {
      execute(
        db,
        `INSERT INTO teacher_assignments (id, institution_id, teacher_user_id, section_batch_id, subject_id) VALUES (?,?,?,?,?)`,
        [uid("ta"), instId, d.teacherUserId, d.sectionBatchId, d.subjectId],
      );
    }
    if (d.setAsClassLead) {
      execute(
        db,
        `UPDATE section_batches SET class_lead_user_id = ? WHERE id = ? AND institution_id = ?`,
        [d.teacherUserId, d.sectionBatchId, instId],
      );
    }
    touchInstitution();
  } else if (d.action === "REMOVE_TEACHER_ASSIGNMENT") {
    execute(db, `DELETE FROM teacher_assignments WHERE id = ? AND institution_id = ?`, [d.assignmentId, instId]);
    touchInstitution();
  } else if (d.action === "ADD_STUDENT_WITH_PARENT") {
    const cleanAdmissionNo =
      d.admissionNo.trim() || `${ctx.institution.short_code}-${new Date().getFullYear()}-${d.rollNo.trim()}-${Math.floor(10 + Math.random() * 89)}`;
    const fallbackDomain = `${ctx.institution.slug}.campusflow.in`;
    const resolvedStudentEmail =
      d.email.trim().toLowerCase() ||
      `student.${cleanAdmissionNo.toLowerCase().replace(/[^a-z0-9]/g, "")}.${Date.now()}@${fallbackDomain}`;

    let studentUserId: string | null = null;
    let studentLoginId = "";
    let studentTempPassword: string | null = null;
    if (d.createStudentLogin) {
      const stuAcc = await provisionPortalAccount(db, {
        name: d.fullName,
        email: resolvedStudentEmail,
        password: d.studentPassword,
        instId,
        portalRole: "STUDENT",
        officeWorkspace: "NONE",
        departmentName: "Academics",
        designation: "Student",
        mobileNumber: d.phone || d.parentMobile,
        canPublishResults: false,
        now,
      });
      studentUserId = stuAcc.userId;
      studentLoginId = stuAcc.loginId;
      studentTempPassword = stuAcc.tempPassword;
    } else {
      studentLoginId = generateUnique10DigitLoginId(db);
    }

    const stuId = uid("stu");
    execute(
      db,
      `INSERT INTO students (id, institution_id, user_id, admission_no, full_name, email, phone, academic_unit_id, section_batch_id, roll_no, status, medical_notes, gov_id_masked, admission_date, date_of_birth, gender, address, parent_name, parent_mobile, parent_email, login_id)
       VALUES (?,?,?,?,?,?,?,?,?,?,'ACTIVE','None recorded','XXXX-XXXX-0000',?,?,?,?,?,?,?,?)`,
      [
        stuId,
        instId,
        studentUserId,
        cleanAdmissionNo,
        d.fullName.trim(),
        resolvedStudentEmail,
        d.phone || d.parentMobile || "",
        d.academicUnitId,
        d.sectionBatchId,
        d.rollNo.trim(),
        now.slice(0, 10),
        d.dateOfBirth,
        d.gender,
        d.address,
        d.parentName,
        d.parentMobile,
        d.parentEmail?.trim().toLowerCase() || "",
        studentLoginId,
      ],
    );

    let parentTempPassword: string | null = null;
    let parentLoginId: string | null = null;
    const rawParentEmail = d.parentEmail?.trim().toLowerCase() || "";
    const resolvedParentEmail =
      rawParentEmail ||
      (d.parentName.trim() || d.parentMobile.trim()
        ? `parent.${studentLoginId}@${fallbackDomain}`
        : "");
    if (resolvedParentEmail && d.createParentLogin) {
      const parentAcc = await provisionPortalAccount(db, {
        name: d.parentName?.trim() || `${d.fullName.trim()} Guardian`,
        email: resolvedParentEmail,
        password: d.parentPassword,
        instId,
        portalRole: "PARENT",
        officeWorkspace: "NONE",
        departmentName: "Guardian",
        designation: d.relationship || "Guardian",
        mobileNumber: d.parentMobile,
        canPublishResults: false,
        now,
      });
      parentLoginId = parentAcc.loginId;
      parentTempPassword = parentAcc.tempPassword;
      execute(
        db,
        `INSERT OR IGNORE INTO guardian_links (id, institution_id, parent_user_id, student_id, relationship, verified)
         VALUES (?,?,?,?,?,1)`,
        [uid("gl"), instId, parentAcc.userId, stuId, d.relationship || "Guardian"],
      );
    }

    let feeItemsCreated = 0;
    if (d.attachFees) {
      feeItemsCreated = attachFeeHeadsToStudent(db, instId, stuId);
    }

    touchInstitution();
    logAudit(db, {
      institutionId: instId,
      actorUserId: ctx.userId,
      actorRole: ctx.membership.portal_role,
      action: "ADMIN_ADD_STUDENT",
      targetType: "Student",
      targetId: cleanAdmissionNo,
      details: { feeItemsCreated, studentLoginId, parentLoginId, verifiedGuardianLinked: Boolean(resolvedParentEmail && d.createParentLogin) },
    });

    return NextResponse.json({
      ok: true,
      studentId: stuId,
      admissionNo: cleanAdmissionNo,
      studentLoginId,
      studentEmail: resolvedStudentEmail,
      studentTempPassword,
      parentLoginId,
      parentEmail: resolvedParentEmail || null,
      parentTempPassword,
      feeItemsCreated,
    });
  } else if (d.action === "IMPORT_CSV_STUDENTS") {
    const lines = d.csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const defaultUnit = queryOne<{ id: string }>(db, `SELECT id FROM academic_units WHERE institution_id = ? LIMIT 1`, [instId]);
    const defaultSection = queryOne<{ id: string }>(db, `SELECT id FROM section_batches WHERE institution_id = ? LIMIT 1`, [instId]);
    if (!defaultUnit || !defaultSection) {
      return NextResponse.json({ error: "Create at least one Standard/Course and Division/Batch before importing students." }, { status: 400 });
    }
    const parsedRows: Array<{ admissionNo: string; fullName: string; email: string; rollNo: string; valid: boolean; note: string }> = [];
    for (let i = 0; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim());
      if (i === 0 && cols[0]?.toLowerCase().includes("admission")) continue;
      const [admissionNo = "", fullName = "", email = "", rollNo = ""] = cols;
      const valid = Boolean(admissionNo && fullName && email.includes("@"));
      parsedRows.push({
        admissionNo,
        fullName,
        email,
        rollNo: rollNo || String(i + 1),
        valid,
        note: valid ? "Ready to import" : "Missing admissionNo, fullName, or valid email",
      });
    }
    if (!d.dryRun) {
      for (const r of parsedRows.filter((x) => x.valid)) {
        const stuAcc = await provisionPortalAccount(db, {
          name: r.fullName,
          email: r.email,
          instId,
          portalRole: "STUDENT",
          officeWorkspace: "NONE",
          departmentName: "Academics",
          designation: "Student",
          canPublishResults: false,
          now,
        });
        const newStuId = uid("stu");
        execute(
          db,
          `INSERT OR IGNORE INTO students (id, institution_id, user_id, admission_no, full_name, email, phone, academic_unit_id, section_batch_id, roll_no, status, medical_notes, gov_id_masked, admission_date, login_id)
           VALUES (?,?,?,?,?,?,'',?,?,?, 'ACTIVE', 'None', 'XXXX-XXXX-0000', ?, ?)`,
          [newStuId, instId, stuAcc.userId, r.admissionNo, r.fullName, r.email.toLowerCase(), defaultUnit.id, defaultSection.id, r.rollNo, now.slice(0, 10), stuAcc.loginId],
        );
        const insertedRow = queryOne<{ id: string }>(
          db,
          `SELECT id FROM students WHERE institution_id = ? AND admission_no = ?`,
          [instId, r.admissionNo],
        );
        if (insertedRow) {
          attachFeeHeadsToStudent(db, instId, insertedRow.id);
        }
      }
      touchInstitution();
    }
    logAudit(db, {
      institutionId: instId,
      actorUserId: ctx.userId,
      actorRole: ctx.membership.portal_role,
      action: d.dryRun ? "CSV_IMPORT_DRY_RUN" : "CSV_IMPORT_COMMITTED",
      targetType: "Students",
      targetId: instId,
      details: { total: parsedRows.length, valid: parsedRows.filter((r) => r.valid).length },
    });
    return NextResponse.json({ ok: true, dryRun: d.dryRun, rows: parsedRows });
  } else if (d.action === "COMPLETE_SETUP") {
    execute(db, `UPDATE institutions SET setup_completed = 1, updated_at = ? WHERE id = ?`, [now, instId]);
    execute(
      db,
      `UPDATE onboarding_checklists SET completed = 1, verified_by = ?, updated_at = ? WHERE institution_id = ? AND step_key IN ('setup_identity','setup_hierarchy')`,
      [ctx.userName, now, instId],
    );
  }

  logAudit(db, {
    institutionId: instId,
    actorUserId: ctx.userId,
    actorRole: ctx.membership.portal_role,
    action: `ADMIN_${d.action}`,
    targetType: "InstitutionConfig",
    targetId: instId,
  });

  return NextResponse.json({ ok: true });
}
