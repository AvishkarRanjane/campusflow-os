import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "better-auth/crypto";
import { execute, getDb, nowIso, queryOne, uid } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import { STARTER_TEMPLATES } from "@/lib/academic-mode";
import { generateTemporaryPassword } from "@/lib/demo-auth";
import { logAudit } from "@/lib/security/audit";

const adminSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("SAVE_IDENTITY"),
    name: z.string().min(2),
    shortCode: z.string().min(2).max(12),
    logoText: z.string().min(1).max(4),
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    tagline: z.string().max(160),
    customDomain: z.string().max(120),
    contactEmail: z.string().email().or(z.literal("")),
    contactPhone: z.string().max(40),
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
    action: z.literal("UPSERT_CUSTOM_ROLE"),
    name: z.string().min(2),
    description: z.string().max(200),
    permissions: z.record(z.string(), z.string()),
  }),
  z.object({
    action: z.literal("ADD_STAFF_USER"),
    name: z.string().min(2),
    email: z.string().email(),
    portalRole: z.string().min(2),
    officeWorkspace: z.string().default("NONE"),
    departmentName: z.string().default("General"),
    designation: z.string().default("Staff"),
    canPublishResults: z.boolean().default(false),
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

export async function POST(request: Request) {
  const ctx = await getErpContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (ctx.membership.portal_role !== "INSTITUTION_ADMIN") {
    return NextResponse.json({ error: "Only Institution Admin can modify system configuration." }, { status: 403 });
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

  if (d.action === "SAVE_IDENTITY") {
    cfg.tagline = d.tagline;
    cfg.micrositeEnabled = d.micrositeEnabled;
    execute(
      db,
      `UPDATE institutions SET name = ?, short_code = ?, logo_text = ?, primary_color = ?, accent_color = ?, custom_domain = ?, contact_email = ?, contact_phone = ?, config_json = ?, updated_at = ? WHERE id = ?`,
      [
        d.name,
        d.shortCode.toUpperCase(),
        d.logoText.toUpperCase(),
        d.primaryColor,
        d.accentColor,
        d.customDomain,
        d.contactEmail,
        d.contactPhone,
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
  } else if (d.action === "ADD_SECTION") {
    execute(
      db,
      `INSERT INTO section_batches (id, institution_id, academic_unit_id, name, semester_label) VALUES (?,?,?,?,?)`,
      [uid("sec"), instId, d.academicUnitId, d.name, d.semesterLabel],
    );
  } else if (d.action === "ADD_SUBJECT") {
    execute(
      db,
      `INSERT INTO subjects (id, institution_id, academic_unit_id, code, name, max_marks, pass_marks, credits) VALUES (?,?,?,?,?,?,?,?)`,
      [uid("sub"), instId, d.academicUnitId, d.code.toUpperCase(), d.name, d.maxMarks, d.passMarks, d.credits],
    );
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
  } else if (d.action === "UPSERT_CUSTOM_ROLE") {
    execute(
      db,
      `INSERT INTO custom_roles (id, institution_id, name, description, permissions_json, updated_at) VALUES (?,?,?,?,?,?)`,
      [uid("crole"), instId, d.name, d.description, JSON.stringify(d.permissions), now],
    );
  } else if (d.action === "ADD_STAFF_USER") {
    let existing = queryOne<{ id: string }>(db, `SELECT id FROM "user" WHERE lower(email) = lower(?)`, [d.email]);
    let generatedPassword: string | null = null;
    if (!existing) {
      const userId = uid("usr");
      generatedPassword = generateTemporaryPassword();
      const hash = await hashPassword(generatedPassword);
      execute(
        db,
        `INSERT INTO "user" ("id","name","email","emailVerified","image","createdAt","updatedAt","twoFactorEnabled","platformRole","activeInstitutionId")
         VALUES (?,?,?,1,NULL,?,?,0,'INSTITUTION_USER',?)`,
        [userId, d.name, d.email, now, now, instId],
      );
      execute(
        db,
        `INSERT INTO "account" ("id","accountId","providerId","userId","password","createdAt","updatedAt")
         VALUES (?, ?, 'credential', ?, ?, ?, ?)`,
        [uid("acc"), userId, userId, hash, now, now],
      );
      existing = { id: userId };
    }
    execute(
      db,
      `INSERT OR REPLACE INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, can_publish_results, status)
       VALUES (?,?,?,?,?,?,?,?,?,'ACTIVE')`,
      [
        uid("mem"),
        instId,
        existing.id,
        d.portalRole,
        d.portalRole === "OFFICE" ? d.officeWorkspace : "NONE",
        d.departmentName,
        d.designation,
        `EMP-${String(Math.floor(100 + Math.random() * 899))}`,
        d.canPublishResults ? 1 : 0,
      ],
    );
    logAudit(db, {
      institutionId: instId,
      actorUserId: ctx.userId,
      actorRole: ctx.membership.portal_role,
      action: "ADMIN_ADD_STAFF_USER",
      targetType: "InstitutionMembership",
      targetId: d.email,
    });
    return NextResponse.json({ ok: true, tempPassword: generatedPassword });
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
        execute(
          db,
          `INSERT OR IGNORE INTO students (id, institution_id, admission_no, full_name, email, phone, academic_unit_id, section_batch_id, roll_no, status, medical_notes, gov_id_masked, admission_date)
           VALUES (?,?,?,?,?,'',?,?,?, 'ACTIVE', 'None', 'XXXX-XXXX-0000', ?)`,
          [uid("stu"), instId, r.admissionNo, r.fullName, r.email, defaultUnit.id, defaultSection.id, r.rollNo, now.slice(0, 10)],
        );
      }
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
