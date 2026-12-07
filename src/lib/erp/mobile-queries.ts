import type { DatabaseSync } from "node:sqlite";
import { getDb, queryAll, queryOne } from "@/db/client";
import { getModeVocabulary } from "@/lib/academic-mode";
import type { ErpRequestContext } from "@/lib/auth-helpers";
import { canOfficeWorkspaceAccess, canPublishResults, getVerifiedChildrenForParent } from "@/lib/rbac";

export interface MobileBranding {
  institutionId: string;
  slug: string;
  name: string;
  shortCode: string;
  institutionCode: string;
  logoText: string;
  logoDataUrl: string;
  primaryColor: string;
  accentColor: string;
  academicMode: "SCHOOL" | "COLLEGE";
  academicYear: string;
  principalName: string;
  address: string;
  city: string;
  state: string;
  tagline: string;
  updatedAt: string;
}

export interface MobileStatePayload {
  branding: MobileBranding;
  modeVocab: ErpRequestContext["modeVocab"];
  user: {
    id: string;
    name: string;
    email: string;
    loginId: string | null;
    mustChangePassword: boolean;
    portalRole: string;
    officeWorkspace: string;
    designation: string;
    departmentName: string;
    employeeCode: string;
  };
  notices: Array<{
    id: string;
    title: string;
    body: string;
    category: string;
    audience: string;
    created_at: string;
  }>;
  teacher?: {
    assignments: Array<{
      id: string;
      section_batch_id: string;
      section_name: string;
      unit_name: string;
      subject_id: string;
      subject_code: string;
      subject_name: string;
      is_class_lead: number;
    }>;
    students: Array<{
      id: string;
      admission_no: string;
      full_name: string;
      roll_no: string;
      section_batch_id: string;
    }>;
    todayAttendance: Array<{
      id: string;
      student_id: string;
      section_batch_id: string;
      subject_id: string;
      attendance_date: string;
      status: string;
      capture_method: string;
    }>;
    homeworks: Array<{
      id: string;
      section_batch_id: string;
      subject_id: string;
      subject_name: string;
      title: string;
      description: string;
      due_date: string;
    }>;
    examinations: Array<{
      id: string;
      title: string;
      exam_type: string;
      exam_date: string;
      status: string;
    }>;
    timetable: Array<{
      id: string;
      day_of_week: string;
      start_time: string;
      end_time: string;
      room_label: string;
      subject_name: string;
      section_name: string;
    }>;
    studyMaterials: Array<{
      id: string;
      title: string;
      topic_name: string;
      resource_url: string;
      summary: string;
      subject_name: string;
    }>;
    messages: Array<{
      id: string;
      student_name: string;
      sender_role: string;
      subject: string;
      body: string;
      created_at: string;
    }>;
    parentContacts: Array<{
      student_id: string;
      student_name: string;
      parent_user_id: string;
      parent_name: string;
    }>;
  };
  studentPortal?: {
    isParent: boolean;
    children: Array<{
      id: string;
      admission_no: string;
      full_name: string;
      email: string;
      roll_no: string;
      academic_unit_id: string;
      section_batch_id: string;
      relationship?: string;
    }>;
    activeChild: {
      id: string;
      admission_no: string;
      full_name: string;
      roll_no: string;
      unit_name: string;
      section_name: string;
      semester_label: string;
    } | null;
    attendanceSummary: {
      total: number;
      present: number;
      absent: number;
      late: number;
      percentage: number;
    };
    attendance: Array<{
      id: string;
      attendance_date: string;
      status: string;
      capture_method: string;
      subject_name: string;
    }>;
    homeworks: Array<{
      id: string;
      title: string;
      description: string;
      due_date: string;
      subject_name: string;
    }>;
    feeLedgers: Array<{
      id: string;
      title: string;
      category: string;
      installment_label: string;
      amount_due: number;
      concession_amount: number;
      amount_paid: number;
      status: string;
    }>;
    marks: Array<{
      id: string;
      exam_title: string;
      subject_name: string;
      subject_code: string;
      internal_marks: number;
      practical_marks: number;
      theory_marks: number;
      total_marks: number;
      grade_letter: string;
    }>;
    leaves: Array<{
      id: string;
      leave_type: string;
      from_date: string;
      to_date: string;
      reason: string;
      status: string;
    }>;
    certificates: Array<{
      id: string;
      cert_type: string;
      purpose: string;
      status: string;
      certificate_no: string;
    }>;
    ptmSlots: Array<{
      id: string;
      teacher_name: string;
      slot_date: string;
      time_range: string;
      mode: string;
      agenda: string;
      status: string;
    }>;
    timetable: Array<{
      id: string;
      day_of_week: string;
      start_time: string;
      end_time: string;
      room_label: string;
      subject_name: string;
      teacher_name: string;
    }>;
    studyMaterials: Array<{
      id: string;
      title: string;
      topic_name: string;
      resource_url: string;
      summary: string;
      subject_name: string;
    }>;
    messages: Array<{
      id: string;
      sender_role: string;
      subject: string;
      body: string;
      created_at: string;
    }>;
    teacherContacts: Array<{
      teacher_user_id: string;
      teacher_name: string;
      subject_name: string;
    }>;
    performanceSummary: {
      avgPercentage: number;
      gradedCount: number;
    };
  };
  office?: {
    workspace: string;
    allowedModules: string[];
    summary: {
      openAdmissions: number;
      pendingFeeAmount: number;
      pendingCertificates: number;
    };
    admissions: Array<{
      id: string;
      application_code: string;
      applicant_name: string;
      target_unit_name: string;
      merit_score: number;
      status: string;
    }>;
    pendingFees: Array<{
      id: string;
      student_id: string;
      student_name: string;
      admission_no: string;
      fee_title: string;
      amount_due: number;
      concession_amount: number;
      amount_paid: number;
      status: string;
    }>;
    certificates: Array<{
      id: string;
      student_name: string;
      cert_type: string;
      purpose: string;
      status: string;
      certificate_no: string;
    }>;
    studentRecords: Array<{
      id: string;
      admission_no: string;
      full_name: string;
      roll_no: string;
      unit_name: string;
      section_name: string;
      login_id: string;
    }>;
  };
  leadership?: {
    canApprove: boolean;
    canPublishExamResults: boolean;
    stats: {
      totalStudents: number;
      totalStaff: number;
      attendanceRate: number;
      feeCollected: number;
      feePending: number;
      pendingCorrections: number;
      openLeaves: number;
    };
    corrections: Array<{
      id: string;
      student_name: string;
      attendance_date: string;
      current_status: string;
      requested_status: string;
      reason: string;
      status: string;
    }>;
    leaveRequests: Array<{
      id: string;
      applicant_name: string;
      applicant_type: string;
      leave_type: string;
      from_date: string;
      to_date: string;
      reason: string;
      status: string;
    }>;
    examinations: Array<{
      id: string;
      title: string;
      exam_type: string;
      exam_date: string;
      status: string;
    }>;
  };
  admin?: {
    stats: {
      unitsCount: number;
      sectionsCount: number;
      subjectsCount: number;
      staffCount: number;
      studentsCount: number;
      assignmentsCount: number;
      feeHeadsCount: number;
    };
    units: Array<{ id: string; name: string; kind: string; department_name: string }>;
    recentMembers: Array<{ id: string; name: string; email: string; portal_role: string; designation: string }>;
  };
}

export function loadMobileState(
  ctx: ErpRequestContext,
  requestedChildId?: string,
  dbOverride?: DatabaseSync,
): MobileStatePayload {
  const db = dbOverride ?? getDb();
  const instId = ctx.institution.id;

  const freshInst = queryOne<{
    id: string;
    slug: string;
    name: string;
    short_code: string;
    institution_code: string;
    logo_text: string;
    logo_data_url: string;
    primary_color: string;
    accent_color: string;
    academic_mode: "SCHOOL" | "COLLEGE";
    academic_year: string;
    principal_name: string;
    address: string;
    city: string;
    state: string;
    config_json: string;
    updated_at: string;
  }>(
    db,
    `SELECT id, slug, name, short_code, institution_code, logo_text, logo_data_url, primary_color, accent_color,
            academic_mode, academic_year, principal_name, address, city, state, config_json, updated_at
     FROM institutions WHERE id = ?`,
    [instId],
  );

  let tagline = "";
  try {
    const parsedCfg = JSON.parse(freshInst?.config_json || "{}") as Record<string, unknown>;
    tagline = typeof parsedCfg.tagline === "string" ? parsedCfg.tagline : "";
  } catch {
    tagline = "";
  }

  const branding: MobileBranding = {
    institutionId: instId,
    slug: freshInst?.slug ?? ctx.institution.slug,
    name: freshInst?.name ?? ctx.institution.name,
    shortCode: freshInst?.short_code ?? ctx.institution.short_code,
    institutionCode: freshInst?.institution_code ?? ctx.institution.institution_code ?? "",
    logoText: freshInst?.logo_text ?? ctx.institution.logo_text,
    logoDataUrl: freshInst?.logo_data_url ?? ctx.institution.logo_data_url ?? "",
    primaryColor: freshInst?.primary_color || "#0F4C5C",
    accentColor: freshInst?.accent_color || "#D97706",
    academicMode: freshInst?.academic_mode ?? ctx.institution.academic_mode,
    academicYear: freshInst?.academic_year ?? ctx.institution.academic_year ?? "2026-27",
    principalName: freshInst?.principal_name ?? ctx.institution.principal_name ?? "",
    address: freshInst?.address ?? ctx.institution.address ?? "",
    city: freshInst?.city ?? ctx.institution.city,
    state: freshInst?.state ?? ctx.institution.state,
    tagline,
    updatedAt: freshInst?.updated_at ?? ctx.institution.updated_at ?? "",
  };

  const notices = queryAll<{
    id: string;
    title: string;
    body: string;
    category: string;
    audience: string;
    created_at: string;
  }>(
    db,
    `SELECT id, title, body, category, audience, created_at
     FROM notices WHERE institution_id = ? AND status = 'APPROVED'
     ORDER BY created_at DESC LIMIT 8`,
    [instId],
  );

  const base: MobileStatePayload = {
    branding,
    modeVocab: getModeVocabulary(branding.academicMode),
    user: {
      id: ctx.userId,
      name: ctx.userName,
      email: ctx.userEmail,
      loginId: ctx.loginId ?? null,
      mustChangePassword: ctx.mustChangePassword,
      portalRole: ctx.membership.portal_role,
      officeWorkspace: ctx.membership.office_workspace,
      designation: ctx.membership.designation,
      departmentName: ctx.membership.department_name,
      employeeCode: ctx.membership.employee_code,
    },
    notices,
  };

  const role = ctx.membership.portal_role;

  if (role === "TEACHER") {
    const assignments = queryAll<{
      id: string;
      section_batch_id: string;
      section_name: string;
      unit_name: string;
      subject_id: string;
      subject_code: string;
      subject_name: string;
      is_class_lead: number;
    }>(
      db,
      `SELECT ta.id, ta.section_batch_id, sb.name AS section_name, au.name AS unit_name,
              ta.subject_id, sub.code AS subject_code, sub.name AS subject_name,
              CASE WHEN sb.class_lead_user_id = ? THEN 1 ELSE 0 END AS is_class_lead
       FROM teacher_assignments ta
       JOIN section_batches sb ON sb.id = ta.section_batch_id
       JOIN academic_units au ON au.id = sb.academic_unit_id
       JOIN subjects sub ON sub.id = ta.subject_id
       WHERE ta.institution_id = ? AND ta.teacher_user_id = ?
       ORDER BY au.sort_order ASC, sb.name ASC`,
      [ctx.userId, instId, ctx.userId],
    );

    const sectionIds = Array.from(new Set(assignments.map((a) => a.section_batch_id)));
    let students: NonNullable<MobileStatePayload["teacher"]>["students"] = [];
    let todayAttendance: NonNullable<MobileStatePayload["teacher"]>["todayAttendance"] = [];
    let homeworks: NonNullable<MobileStatePayload["teacher"]>["homeworks"] = [];

    if (sectionIds.length > 0) {
      const placeholders = sectionIds.map(() => "?").join(",");
      students = queryAll(
        db,
        `SELECT id, admission_no, full_name, roll_no, section_batch_id
         FROM students
         WHERE institution_id = ? AND status = 'ACTIVE' AND section_batch_id IN (${placeholders})
         ORDER BY roll_no ASC, full_name ASC`,
        [instId, ...sectionIds],
      );
      todayAttendance = queryAll(
        db,
        `SELECT id, student_id, section_batch_id, subject_id, attendance_date, status, capture_method
         FROM attendance_records
         WHERE institution_id = ? AND section_batch_id IN (${placeholders})
         ORDER BY attendance_date DESC, created_at DESC LIMIT 40`,
        [instId, ...sectionIds],
      );
      homeworks = queryAll(
        db,
        `SELECT h.id, h.section_batch_id, h.subject_id, sub.name AS subject_name, h.title, h.description, h.due_date
         FROM homework h
         JOIN subjects sub ON sub.id = h.subject_id
         WHERE h.institution_id = ? AND h.section_batch_id IN (${placeholders})
         ORDER BY h.created_at DESC LIMIT 15`,
        [instId, ...sectionIds],
      );
    }

    const examinations = queryAll<{
      id: string;
      title: string;
      exam_type: string;
      exam_date: string;
      status: string;
    }>(
      db,
      `SELECT id, title, exam_type, exam_date, status FROM examinations WHERE institution_id = ? ORDER BY exam_date DESC LIMIT 10`,
      [instId],
    );

    const timetable = queryAll<{
      id: string;
      day_of_week: string;
      start_time: string;
      end_time: string;
      room_label: string;
      subject_name: string;
      section_name: string;
    }>(
      db,
      `SELECT t.id, t.day_of_week, t.start_time, t.end_time, t.room_label, sub.name AS subject_name, sb.name AS section_name
       FROM timetable_slots t
       JOIN subjects sub ON sub.id = t.subject_id
       JOIN section_batches sb ON sb.id = t.section_batch_id
       WHERE t.institution_id = ? AND t.teacher_user_id = ?
       ORDER BY t.day_of_week ASC, t.start_time ASC`,
      [instId, ctx.userId],
    );

    const studyMaterials = queryAll<{
      id: string;
      title: string;
      topic_name: string;
      resource_url: string;
      summary: string;
      subject_name: string;
    }>(
      db,
      `SELECT m.id, m.title, m.topic_name, m.resource_url, m.summary, sub.name AS subject_name
       FROM study_materials m
       JOIN subjects sub ON sub.id = m.subject_id
       WHERE m.institution_id = ? AND m.teacher_user_id = ?
       ORDER BY m.created_at DESC LIMIT 15`,
      [instId, ctx.userId],
    );

    const messages = queryAll<{
      id: string;
      student_name: string;
      sender_role: string;
      subject: string;
      body: string;
      created_at: string;
    }>(
      db,
      `SELECT pm.id, s.full_name AS student_name, pm.sender_role, pm.subject, pm.body, pm.created_at
       FROM parent_messages pm
       JOIN students s ON s.id = pm.student_id
       WHERE pm.institution_id = ? AND (pm.sender_user_id = ? OR pm.recipient_user_id = ?)
       ORDER BY pm.created_at DESC LIMIT 15`,
      [instId, ctx.userId, ctx.userId],
    );

    const parentContacts = sectionIds.length > 0
      ? queryAll<{ student_id: string; student_name: string; parent_user_id: string; parent_name: string }>(
          db,
          `SELECT DISTINCT s.id AS student_id, s.full_name AS student_name, gl.parent_user_id, u.name AS parent_name
           FROM guardian_links gl
           JOIN students s ON s.id = gl.student_id
           JOIN "user" u ON u.id = gl.parent_user_id
           WHERE gl.institution_id = ? AND gl.verified = 1 AND s.section_batch_id IN (${sectionIds.map(() => "?").join(",")})`,
          [instId, ...sectionIds],
        )
      : [];

    base.teacher = { assignments, students, todayAttendance, homeworks, examinations, timetable, studyMaterials, messages, parentContacts };
    return base;
  }

  if (role === "STUDENT" || role === "PARENT") {
    const isParent = role === "PARENT";
    const children = isParent
      ? getVerifiedChildrenForParent(db, instId, ctx.userId)
      : queryAll<{
          id: string;
          admission_no: string;
          full_name: string;
          email: string;
          roll_no: string;
          academic_unit_id: string;
          section_batch_id: string;
        }>(
          db,
          `SELECT id, admission_no, full_name, email, roll_no, academic_unit_id, section_batch_id
           FROM students
           WHERE institution_id = ? AND (user_id = ? OR lower(email) = lower(?))
           LIMIT 1`,
          [instId, ctx.userId, ctx.userEmail],
        );

    const activeRaw = (requestedChildId && children.find((c) => c.id === requestedChildId)) || children[0] || null;
    if (!activeRaw) {
      base.studentPortal = {
        isParent,
        children,
        activeChild: null,
        attendanceSummary: { total: 0, present: 0, absent: 0, late: 0, percentage: 100 },
        attendance: [],
        homeworks: [],
        feeLedgers: [],
        marks: [],
        leaves: [],
        certificates: [],
        ptmSlots: [],
        timetable: [],
        studyMaterials: [],
        messages: [],
        teacherContacts: [],
        performanceSummary: { avgPercentage: 0, gradedCount: 0 },
      };
      return base;
    }

    const meta = queryOne<{ unit_name: string; section_name: string; semester_label: string }>(
      db,
      `SELECT au.name AS unit_name, sb.name AS section_name, sb.semester_label
       FROM academic_units au
       JOIN section_batches sb ON sb.academic_unit_id = au.id
       WHERE sb.id = ? AND au.id = ?`,
      [activeRaw.section_batch_id, activeRaw.academic_unit_id],
    );

    const attendance = queryAll<{
      id: string;
      attendance_date: string;
      status: string;
      capture_method: string;
      subject_name: string;
    }>(
      db,
      `SELECT ar.id, ar.attendance_date, ar.status, ar.capture_method, sub.name AS subject_name
       FROM attendance_records ar
       JOIN subjects sub ON sub.id = ar.subject_id
       WHERE ar.institution_id = ? AND ar.student_id = ?
       ORDER BY ar.attendance_date DESC LIMIT 30`,
      [instId, activeRaw.id],
    );

    const present = attendance.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
    const absent = attendance.filter((a) => a.status === "ABSENT").length;
    const late = attendance.filter((a) => a.status === "LATE").length;
    const percentage = attendance.length > 0 ? Math.round((present / attendance.length) * 100) : 100;

    const homeworks = queryAll<{
      id: string;
      title: string;
      description: string;
      due_date: string;
      subject_name: string;
    }>(
      db,
      `SELECT h.id, h.title, h.description, h.due_date, sub.name AS subject_name
       FROM homework h
       JOIN subjects sub ON sub.id = h.subject_id
       WHERE h.institution_id = ? AND h.section_batch_id = ?
       ORDER BY h.due_date ASC LIMIT 20`,
      [instId, activeRaw.section_batch_id],
    );

    const feeLedgers = queryAll<{
      id: string;
      title: string;
      category: string;
      installment_label: string;
      amount_due: number;
      concession_amount: number;
      amount_paid: number;
      status: string;
    }>(
      db,
      `SELECT fl.id, fs.title, fs.category, fs.installment_label, fl.amount_due, fl.concession_amount, fl.amount_paid, fl.status
       FROM fee_ledger fl
       JOIN fee_structures fs ON fs.id = fl.fee_structure_id
       WHERE fl.institution_id = ? AND fl.student_id = ?
       ORDER BY fl.status DESC`,
      [instId, activeRaw.id],
    );

    const marks = queryAll<{
      id: string;
      exam_title: string;
      subject_name: string;
      subject_code: string;
      internal_marks: number;
      practical_marks: number;
      theory_marks: number;
      total_marks: number;
      grade_letter: string;
    }>(
      db,
      `SELECT em.id, ex.title AS exam_title, sub.name AS subject_name, sub.code AS subject_code,
              em.internal_marks, em.practical_marks, em.theory_marks, em.total_marks, em.grade_letter
       FROM exam_marks em
       JOIN examinations ex ON ex.id = em.examination_id
       JOIN subjects sub ON sub.id = em.subject_id
       WHERE em.institution_id = ? AND em.student_id = ? AND (ex.status = 'PUBLISHED' OR em.approved = 1)
       ORDER BY ex.exam_date DESC`,
      [instId, activeRaw.id],
    );

    const leaves = queryAll<{
      id: string;
      leave_type: string;
      from_date: string;
      to_date: string;
      reason: string;
      status: string;
    }>(
      db,
      `SELECT id, leave_type, from_date, to_date, reason, status
       FROM leave_requests
       WHERE institution_id = ? AND (student_id = ? OR applicant_user_id = ?)
       ORDER BY created_at DESC LIMIT 10`,
      [instId, activeRaw.id, ctx.userId],
    );

    const certificates = queryAll<{
      id: string;
      cert_type: string;
      purpose: string;
      status: string;
      certificate_no: string;
    }>(
      db,
      `SELECT id, cert_type, purpose, status, certificate_no
       FROM certificate_requests
       WHERE institution_id = ? AND student_id = ?
       ORDER BY created_at DESC LIMIT 10`,
      [instId, activeRaw.id],
    );

    const ptmSlots = queryAll<{
      id: string;
      teacher_name: string;
      slot_date: string;
      time_range: string;
      mode: string;
      agenda: string;
      status: string;
    }>(
      db,
      `SELECT p.id, u.name AS teacher_name, p.slot_date, p.time_range, p.mode, p.agenda, p.status
       FROM ptm_slots p
       JOIN "user" u ON u.id = p.teacher_user_id
       WHERE p.institution_id = ? AND (p.status = 'OPEN' OR p.student_id = ?)
       ORDER BY p.slot_date ASC LIMIT 12`,
      [instId, activeRaw.id],
    );

    const timetable = queryAll<{
      id: string;
      day_of_week: string;
      start_time: string;
      end_time: string;
      room_label: string;
      subject_name: string;
      teacher_name: string;
    }>(
      db,
      `SELECT t.id, t.day_of_week, t.start_time, t.end_time, t.room_label, sub.name AS subject_name, u.name AS teacher_name
       FROM timetable_slots t
       JOIN subjects sub ON sub.id = t.subject_id
       JOIN "user" u ON u.id = t.teacher_user_id
       WHERE t.institution_id = ? AND t.section_batch_id = ?
       ORDER BY t.day_of_week ASC, t.start_time ASC`,
      [instId, activeRaw.section_batch_id],
    );

    const studyMaterials = queryAll<{
      id: string;
      title: string;
      topic_name: string;
      resource_url: string;
      summary: string;
      subject_name: string;
    }>(
      db,
      `SELECT m.id, m.title, m.topic_name, m.resource_url, m.summary, sub.name AS subject_name
       FROM study_materials m
       JOIN subjects sub ON sub.id = m.subject_id
       WHERE m.institution_id = ? AND m.section_batch_id = ?
       ORDER BY m.created_at DESC LIMIT 15`,
      [instId, activeRaw.section_batch_id],
    );

    const messages = queryAll<{
      id: string;
      sender_role: string;
      subject: string;
      body: string;
      created_at: string;
    }>(
      db,
      `SELECT id, sender_role, subject, body, created_at
       FROM parent_messages
       WHERE institution_id = ? AND student_id = ?
       ORDER BY created_at DESC LIMIT 15`,
      [instId, activeRaw.id],
    );

    const teacherContacts = queryAll<{
      teacher_user_id: string;
      teacher_name: string;
      subject_name: string;
    }>(
      db,
      `SELECT DISTINCT ta.teacher_user_id, u.name AS teacher_name, sub.name AS subject_name
       FROM teacher_assignments ta
       JOIN "user" u ON u.id = ta.teacher_user_id
       JOIN subjects sub ON sub.id = ta.subject_id
       WHERE ta.institution_id = ? AND ta.section_batch_id = ?`,
      [instId, activeRaw.section_batch_id],
    );

    const avgPercentage =
      marks.length > 0 ? Math.round(marks.reduce((sum, m) => sum + Number(m.total_marks || 0), 0) / marks.length) : 0;

    base.studentPortal = {
      isParent,
      children,
      activeChild: {
        id: activeRaw.id,
        admission_no: activeRaw.admission_no,
        full_name: activeRaw.full_name,
        roll_no: activeRaw.roll_no,
        unit_name: meta?.unit_name ?? "",
        section_name: meta?.section_name ?? "",
        semester_label: meta?.semester_label ?? "",
      },
      attendanceSummary: { total: attendance.length, present, absent, late, percentage },
      attendance,
      homeworks,
      feeLedgers,
      marks,
      leaves,
      certificates,
      ptmSlots,
      timetable,
      studyMaterials,
      messages,
      teacherContacts,
      performanceSummary: { avgPercentage, gradedCount: marks.length },
    };
    return base;
  }

  if (role === "OFFICE") {
    const ws = ctx.membership.office_workspace;
    const candidateFeatures = ["admissions", "fees", "certificates", "medical_leave", "attendance", "library", "transport", "inventory"] as const;
    const allowedModules = candidateFeatures.filter((f) => canOfficeWorkspaceAccess(ws, f));

    const admissions = allowedModules.includes("admissions")
      ? queryAll<{ id: string; application_code: string; applicant_name: string; target_unit_name: string; merit_score: number; status: string }>(
          db,
          `SELECT id, application_code, applicant_name, target_unit_name, merit_score, status
           FROM admissions WHERE institution_id = ? ORDER BY created_at DESC LIMIT 20`,
          [instId],
        )
      : [];

    const pendingFees = allowedModules.includes("fees")
      ? queryAll<{ id: string; student_id: string; student_name: string; admission_no: string; fee_title: string; amount_due: number; concession_amount: number; amount_paid: number; status: string }>(
          db,
          `SELECT fl.id, fl.student_id, s.full_name AS student_name, s.admission_no, fs.title AS fee_title, fl.amount_due, fl.concession_amount, fl.amount_paid, fl.status
           FROM fee_ledger fl
           JOIN students s ON s.id = fl.student_id
           JOIN fee_structures fs ON fs.id = fl.fee_structure_id
           WHERE fl.institution_id = ?
           ORDER BY fl.status DESC LIMIT 25`,
          [instId],
        )
      : [];

    const certificates = allowedModules.includes("certificates")
      ? queryAll<{ id: string; student_name: string; cert_type: string; purpose: string; status: string; certificate_no: string }>(
          db,
          `SELECT cr.id, s.full_name AS student_name, cr.cert_type, cr.purpose, cr.status, cr.certificate_no
           FROM certificate_requests cr
           JOIN students s ON s.id = cr.student_id
           WHERE cr.institution_id = ?
           ORDER BY cr.created_at DESC LIMIT 20`,
          [instId],
        )
      : [];

    const studentRecords =
      allowedModules.includes("admissions") || allowedModules.includes("certificates")
      ? queryAll<{ id: string; admission_no: string; full_name: string; roll_no: string; unit_name: string; section_name: string; login_id: string }>(
          db,
          `SELECT s.id, s.admission_no, s.full_name, s.roll_no, au.name AS unit_name, sb.name AS section_name, s.login_id
           FROM students s
           JOIN academic_units au ON au.id = s.academic_unit_id
           JOIN section_batches sb ON sb.id = s.section_batch_id
           WHERE s.institution_id = ? ORDER BY s.full_name ASC LIMIT 25`,
          [instId],
        )
      : [];

    const pendingFeeAmount = pendingFees.reduce((sum, f) => sum + Math.max(0, f.amount_due - f.concession_amount - f.amount_paid), 0);

    base.office = {
      workspace: ws,
      allowedModules,
      summary: {
        openAdmissions: admissions.filter((a) => a.status !== "ADMITTED" && a.status !== "REJECTED").length,
        pendingFeeAmount,
        pendingCertificates: certificates.filter((c) => c.status === "REQUESTED").length,
      },
      admissions,
      pendingFees,
      certificates,
      studentRecords,
    };
    return base;
  }

  if (role === "INSTITUTION_ADMIN") {
    const units = queryAll<{ id: string; name: string; kind: string; department_name: string }>(
      db,
      `SELECT id, name, kind, department_name FROM academic_units WHERE institution_id = ? ORDER BY sort_order ASC`,
      [instId],
    );
    const recentMembers = queryAll<{ id: string; name: string; email: string; portal_role: string; designation: string }>(
      db,
      `SELECT m.id, u.name, u.email, m.portal_role, m.designation
       FROM institution_memberships m
       JOIN "user" u ON u.id = m.user_id
       WHERE m.institution_id = ? AND m.status = 'ACTIVE'
       ORDER BY m.portal_role ASC LIMIT 20`,
      [instId],
    );
    const countOf = (sql: string) => queryOne<{ cnt: number }>(db, sql, [instId])?.cnt ?? 0;

    base.admin = {
      stats: {
        unitsCount: units.length,
        sectionsCount: countOf(`SELECT COUNT(*) AS cnt FROM section_batches WHERE institution_id = ?`),
        subjectsCount: countOf(`SELECT COUNT(*) AS cnt FROM subjects WHERE institution_id = ?`),
        staffCount: recentMembers.filter((m) => m.portal_role !== "STUDENT" && m.portal_role !== "PARENT").length,
        studentsCount: countOf(`SELECT COUNT(*) AS cnt FROM students WHERE institution_id = ?`),
        assignmentsCount: countOf(`SELECT COUNT(*) AS cnt FROM teacher_assignments WHERE institution_id = ?`),
        feeHeadsCount: countOf(`SELECT COUNT(*) AS cnt FROM fee_structures WHERE institution_id = ?`),
      },
      units,
      recentMembers,
    };
    return base;
  }

  // PRINCIPAL, VICE_PRINCIPAL, HOD, SUPERVISOR, COORDINATOR, MANAGEMENT, HR_MANAGER, STAFF
  const stuCount = queryOne<{ cnt: number }>(db, `SELECT COUNT(*) AS cnt FROM students WHERE institution_id = ?`, [instId])?.cnt ?? 0;
  const staffCount =
    queryOne<{ cnt: number }>(
      db,
      `SELECT COUNT(*) AS cnt FROM institution_memberships WHERE institution_id = ? AND portal_role NOT IN ('STUDENT','PARENT') AND status = 'ACTIVE'`,
      [instId],
    )?.cnt ?? 0;
  const attStats = queryOne<{ total: number; present: number }>(
    db,
    `SELECT COUNT(*) AS total, SUM(CASE WHEN status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS present FROM attendance_records WHERE institution_id = ?`,
    [instId],
  );
  const feeStats = queryOne<{ collected: number; due: number }>(
    db,
    `SELECT COALESCE(SUM(amount_paid),0) AS collected, COALESCE(SUM(MAX(0, amount_due - concession_amount - amount_paid)),0) AS due FROM fee_ledger WHERE institution_id = ?`,
    [instId],
  );
  const corrections = queryAll<{
    id: string;
    student_name: string;
    attendance_date: string;
    current_status: string;
    requested_status: string;
    reason: string;
    status: string;
  }>(
    db,
    `SELECT ac.id, s.full_name AS student_name, ar.attendance_date, ar.status AS current_status,
            ac.requested_status, ac.reason, ac.status
     FROM attendance_corrections ac
     JOIN attendance_records ar ON ar.id = ac.attendance_record_id
     JOIN students s ON s.id = ar.student_id
     WHERE ac.institution_id = ? AND ac.status = 'PENDING'
     ORDER BY ac.created_at DESC LIMIT 15`,
    [instId],
  );
  const leaveRequests = queryAll<{
    id: string;
    applicant_name: string;
    applicant_type: string;
    leave_type: string;
    from_date: string;
    to_date: string;
    reason: string;
    status: string;
  }>(
    db,
    `SELECT lr.id, u.name AS applicant_name, lr.applicant_type, lr.leave_type, lr.from_date, lr.to_date, lr.reason, lr.status
     FROM leave_requests lr
     JOIN "user" u ON u.id = lr.applicant_user_id
     WHERE lr.institution_id = ? AND lr.status = 'PENDING'
     ORDER BY lr.created_at DESC LIMIT 15`,
    [instId],
  );
  const examinations = queryAll<{
    id: string;
    title: string;
    exam_type: string;
    exam_date: string;
    status: string;
  }>(
    db,
    `SELECT id, title, exam_type, exam_date, status FROM examinations WHERE institution_id = ? ORDER BY exam_date DESC LIMIT 10`,
    [instId],
  );

  const canApprove = ["PRINCIPAL", "VICE_PRINCIPAL", "SUPERVISOR", "HOD", "HR_MANAGER"].includes(role);
  const canPublishExamResults = canPublishResults(ctx.membership, Boolean(ctx.config.allowTeacherPublishResults));

  base.leadership = {
    canApprove,
    canPublishExamResults,
    stats: {
      totalStudents: stuCount,
      totalStaff: staffCount,
      attendanceRate: attStats && attStats.total > 0 ? Math.round(((attStats.present || 0) / attStats.total) * 100) : 100,
      feeCollected: feeStats?.collected ?? 0,
      feePending: feeStats?.due ?? 0,
      pendingCorrections: corrections.length,
      openLeaves: leaveRequests.length,
    },
    corrections,
    leaveRequests,
    examinations,
  };
  return base;
}
