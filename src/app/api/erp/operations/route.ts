import { NextResponse } from "next/server";
import { z } from "zod";
import { execute, getDb, nowIso, queryAll, queryOne, uid } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import { dispatchAutomationEvent } from "@/lib/automation";
import {
  canOfficeWorkspaceAccess,
  canParentAccessStudent,
  canPublishResults,
  canTeacherMarkSection,
  isWithinCorrectionWindow,
} from "@/lib/rbac";
import { logAudit } from "@/lib/security/audit";

const opSchema = z.discriminatedUnion("op", [
  z.object({
    op: z.literal("MARK_ATTENDANCE"),
    studentId: z.string(),
    sectionBatchId: z.string(),
    subjectId: z.string(),
    attendanceDate: z.string(),
    status: z.enum(["PRESENT", "ABSENT", "LATE"]),
    captureMethod: z.enum(["MANUAL", "RFID", "FACE"]).default("MANUAL"),
  }),
  z.object({
    op: z.literal("REQUEST_ATTENDANCE_CORRECTION"),
    attendanceRecordId: z.string(),
    requestedStatus: z.enum(["PRESENT", "LATE"]),
    reason: z.string().min(3),
  }),
  z.object({
    op: z.literal("DECIDE_ATTENDANCE_CORRECTION"),
    correctionId: z.string(),
    decision: z.enum(["APPROVED", "REJECTED"]),
  }),
  z.object({
    op: z.literal("TOGGLE_SYLLABUS"),
    topicId: z.string(),
    completed: z.boolean(),
  }),
  z.object({
    op: z.literal("CREATE_HOMEWORK"),
    sectionBatchId: z.string(),
    subjectId: z.string(),
    title: z.string().min(3),
    description: z.string().min(3),
    dueDate: z.string().min(4),
  }),
  z.object({
    op: z.literal("SUBMIT_HOMEWORK"),
    homeworkId: z.string(),
    studentId: z.string(),
    content: z.string().min(3),
  }),
  z.object({
    op: z.literal("ENTER_MARKS"),
    examinationId: z.string(),
    studentId: z.string(),
    subjectId: z.string(),
    internalMarks: z.number().min(0).max(100),
    practicalMarks: z.number().min(0).max(100),
    theoryMarks: z.number().min(0).max(100),
  }),
  z.object({
    op: z.literal("PUBLISH_RESULTS"),
    examinationId: z.string(),
  }),
  z.object({
    op: z.literal("PAY_FEE"),
    ledgerId: z.string(),
    studentId: z.string(),
    amount: z.number().int().positive(),
    mode: z.enum(["ONLINE", "UPI", "CASH", "CHEQUE"]),
  }),
  z.object({
    op: z.literal("APPLY_LEAVE"),
    leaveType: z.enum(["MEDICAL", "CASUAL", "EARNED", "OTHER"]),
    fromDate: z.string().min(4),
    toDate: z.string().min(4),
    reason: z.string().min(3),
    attachmentName: z.string().optional().default(""),
    studentId: z.string().optional(),
  }),
  z.object({
    op: z.literal("DECIDE_LEAVE"),
    leaveId: z.string(),
    decision: z.enum(["REVIEWED", "APPROVED", "REJECTED"]),
  }),
  z.object({
    op: z.literal("REQUEST_CERTIFICATE"),
    studentId: z.string(),
    certType: z.enum(["BONAFIDE", "LEAVING", "TRANSFER", "CHARACTER"]),
    purpose: z.string().min(3),
  }),
  z.object({
    op: z.literal("ISSUE_CERTIFICATE"),
    certId: z.string(),
  }),
  z.object({
    op: z.literal("BOOK_PTM"),
    slotId: z.string(),
    studentId: z.string(),
  }),
  z.object({
    op: z.literal("CREATE_PTM_SLOT"),
    slotDate: z.string().min(4),
    timeRange: z.string().min(4),
    mode: z.enum(["ONLINE", "OFFLINE"]),
    agenda: z.string().min(3),
  }),
  z.object({
    op: z.literal("CREATE_NOTICE"),
    title: z.string().min(3),
    body: z.string().min(5),
    category: z.enum(["NOTICE", "CIRCULAR", "EMERGENCY", "HOLIDAY", "EVENT"]),
    audience: z.string().default("ALL"),
  }),
  z.object({
    op: z.literal("DECIDE_ADMISSION"),
    admissionId: z.string(),
    status: z.enum(["VERIFIED", "MERIT_LISTED", "APPROVED", "REJECTED"]),
  }),
  z.object({
    op: z.literal("LIBRARY_CIRCULATION"),
    action: z.enum(["ISSUE", "RETURN"]),
    bookId: z.string(),
    issueId: z.string().optional(),
  }),
  z.object({
    op: z.literal("ADD_ASSET"),
    assetCode: z.string().min(2),
    name: z.string().min(2),
    category: z.string().min(2),
    location: z.string().min(2),
    quantity: z.number().int().positive(),
  }),
  z.object({
    op: z.literal("PROCESS_PAYROLL"),
    userId: z.string(),
    monthLabel: z.string().min(3),
    basicSalary: z.number().int().positive(),
    allowances: z.number().int().nonnegative(),
    deductions: z.number().int().nonnegative(),
  }),
  z.object({
    op: z.literal("SUBMIT_GRIEVANCE"),
    category: z.string().min(2),
    subject: z.string().min(3),
    description: z.string().min(5),
  }),
  z.object({
    op: z.literal("RESOLVE_GRIEVANCE"),
    grievanceId: z.string(),
    resolutionNote: z.string().min(3),
  }),
  z.object({
    op: z.literal("TOGGLE_AUTOMATION"),
    ruleId: z.string(),
    enabled: z.boolean(),
  }),
  z.object({
    op: z.literal("GRANT_SCOPED_SUPPORT"),
    targetUserId: z.string(),
    reason: z.string().min(5),
    hours: z.number().int().min(1).max(24).default(2),
  }),
  z.object({
    op: z.literal("ADD_STUDY_MATERIAL"),
    sectionBatchId: z.string(),
    subjectId: z.string(),
    title: z.string().min(2),
    topicName: z.string().optional().default(""),
    resourceUrl: z.string().optional().default(""),
    summary: z.string().min(2),
  }),
  z.object({
    op: z.literal("ADD_TIMETABLE_SLOT"),
    sectionBatchId: z.string(),
    subjectId: z.string(),
    dayOfWeek: z.string().min(3),
    startTime: z.string().min(3),
    endTime: z.string().min(3),
    roomLabel: z.string().optional().default(""),
  }),
  z.object({
    op: z.literal("SEND_PARENT_MESSAGE"),
    studentId: z.string(),
    recipientUserId: z.string(),
    subject: z.string().min(2),
    body: z.string().min(2),
  }),
]);

export async function POST(request: Request) {
  const ctx = await getErpContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ctx.license.canWrite) return NextResponse.json({ error: ctx.license.message }, { status: 403 });

  const body = await request.json().catch(() => null);
  const parsed = opSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid operation payload.", issues: parsed.error.flatten() }, { status: 400 });
  }

  const db = getDb();
  const instId = ctx.institution.id;
  const role = ctx.membership.portal_role;
  const ws = ctx.membership.office_workspace;
  const now = nowIso();
  const d = parsed.data;

  if (d.op === "MARK_ATTENDANCE") {
    if (role !== "TEACHER" && role !== "PRINCIPAL" && role !== "VICE_PRINCIPAL") {
      return NextResponse.json({ error: "Only assigned Faculty or Academic Leadership may mark attendance." }, { status: 403 });
    }
    if (role === "TEACHER" && !canTeacherMarkSection(db, instId, ctx.userId, d.sectionBatchId)) {
      return NextResponse.json({ error: "Forbidden: You are not assigned to this class/section." }, { status: 403 });
    }

    const existing = queryOne<{ id: string }>(
      db,
      `SELECT id FROM attendance_records WHERE institution_id = ? AND student_id = ? AND attendance_date = ? AND subject_id = ?`,
      [instId, d.studentId, d.attendanceDate, d.subjectId],
    );
    if (existing) {
      const windowHours = Number(ctx.config.correctionWindowHours ?? 48);
      if (role === "TEACHER" && !isWithinCorrectionWindow(d.attendanceDate, windowHours)) {
        return NextResponse.json({ error: `Outside configured ${windowHours}h teacher correction window. Submit to Office/Leadership.` }, { status: 403 });
      }
      execute(db, `UPDATE attendance_records SET status = ?, capture_method = ?, marked_by_user_id = ? WHERE id = ?`, [
        d.status,
        d.captureMethod,
        ctx.userId,
        existing.id,
      ]);
    } else {
      execute(
        db,
        `INSERT INTO attendance_records (id, institution_id, student_id, section_batch_id, subject_id, attendance_date, status, capture_method, marked_by_user_id, locked, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,0,?)`,
        [uid("att"), instId, d.studentId, d.sectionBatchId, d.subjectId, d.attendanceDate, d.status, d.captureMethod, ctx.userId, now],
      );
    }

    if (d.status === "ABSENT") {
      const stu = queryOne<{ full_name: string }>(db, `SELECT full_name FROM students WHERE id = ?`, [d.studentId]);
      dispatchAutomationEvent(db, {
        institutionId: instId,
        eventKey: "ABSENTEE_ALERT",
        dedupKey: `ABSENT:${d.studentId}:${d.attendanceDate}`,
        recipientSummary: `Verified Guardian of ${stu?.full_name || d.studentId}`,
        payload: { studentId: d.studentId, date: d.attendanceDate },
      });
    }
    return NextResponse.json({ ok: true });
  }

  if (d.op === "REQUEST_ATTENDANCE_CORRECTION") {
    execute(
      db,
      `INSERT INTO attendance_corrections (id, institution_id, attendance_record_id, requested_by_user_id, requested_status, reason, status, created_at)
       VALUES (?,?,?,?,?,?,'PENDING',?)`,
      [uid("ac"), instId, d.attendanceRecordId, ctx.userId, d.requestedStatus, d.reason, now],
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (d.op === "DECIDE_ATTENDANCE_CORRECTION") {
    const canApprove =
      ["PRINCIPAL", "VICE_PRINCIPAL", "HOD", "SUPERVISOR"].includes(role) ||
      (role === "OFFICE" && canOfficeWorkspaceAccess(ws, "attendance"));
    if (!canApprove) {
      return NextResponse.json({ error: "Forbidden: Leadership or Superintendent approval required." }, { status: 403 });
    }
    const corr = queryOne<{ id: string; attendance_record_id: string; requested_status: string }>(
      db,
      `SELECT id, attendance_record_id, requested_status FROM attendance_corrections WHERE id = ? AND institution_id = ?`,
      [d.correctionId, instId],
    );
    if (!corr) return NextResponse.json({ error: "Correction request not found." }, { status: 404 });

    execute(
      db,
      `UPDATE attendance_corrections SET status = ?, reviewed_by_user_id = ?, reviewed_at = ? WHERE id = ?`,
      [d.decision, ctx.userId, now, corr.id],
    );
    if (d.decision === "APPROVED") {
      execute(db, `UPDATE attendance_records SET status = ? WHERE id = ?`, [corr.requested_status, corr.attendance_record_id]);
    }
    logAudit(db, {
      institutionId: instId,
      actorUserId: ctx.userId,
      actorRole: role,
      action: `ATTENDANCE_CORRECTION_${d.decision}`,
      targetType: "AttendanceCorrection",
      targetId: corr.id,
    });
    return NextResponse.json({ ok: true });
  }

  if (d.op === "TOGGLE_SYLLABUS") {
    if (role !== "TEACHER" && role !== "HOD" && role !== "PRINCIPAL") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    execute(
      db,
      `UPDATE syllabus_topics SET completed = ?, completed_by_user_id = ?, updated_at = ? WHERE id = ? AND institution_id = ?`,
      [d.completed ? 1 : 0, ctx.userId, now, d.topicId, instId],
    );
    return NextResponse.json({ ok: true });
  }

  if (d.op === "CREATE_HOMEWORK") {
    if (role !== "TEACHER") return NextResponse.json({ error: "Faculty only." }, { status: 403 });
    execute(
      db,
      `INSERT INTO homework (id, institution_id, section_batch_id, subject_id, teacher_user_id, title, description, due_date, created_at)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [uid("hw"), instId, d.sectionBatchId, d.subjectId, ctx.userId, d.title, d.description, d.dueDate, now],
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (d.op === "SUBMIT_HOMEWORK") {
    if (role !== "STUDENT" && role !== "PARENT") return NextResponse.json({ error: "Student access only." }, { status: 403 });
    execute(
      db,
      `INSERT INTO homework_submissions (id, institution_id, homework_id, student_id, content, file_name, status, submitted_at)
       VALUES (?,?,?,?,?,'submission_note.txt','SUBMITTED',?)`,
      [uid("hws"), instId, d.homeworkId, d.studentId, d.content, now],
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (d.op === "ENTER_MARKS") {
    const canEnter =
      role === "TEACHER" ||
      (role === "OFFICE" && canOfficeWorkspaceAccess(ws, "examination"));
    if (!canEnter) return NextResponse.json({ error: "Marks entry forbidden for role." }, { status: 403 });

    const total = d.internalMarks + d.practicalMarks + d.theoryMarks;
    const grade = total >= 90 ? "A+" : total >= 80 ? "A" : total >= 70 ? "B+" : total >= 60 ? "B" : total >= 45 ? "C" : "F";

    execute(
      db,
      `INSERT INTO exam_marks (id, institution_id, examination_id, student_id, subject_id, internal_marks, practical_marks, theory_marks, total_marks, grade_letter, entered_by_user_id, approved)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,0)
       ON CONFLICT(examination_id, student_id, subject_id) DO UPDATE SET
         internal_marks = excluded.internal_marks,
         practical_marks = excluded.practical_marks,
         theory_marks = excluded.theory_marks,
         total_marks = excluded.total_marks,
         grade_letter = excluded.grade_letter,
         entered_by_user_id = excluded.entered_by_user_id`,
      [uid("em"), instId, d.examinationId, d.studentId, d.subjectId, d.internalMarks, d.practicalMarks, d.theoryMarks, total, grade, ctx.userId],
    );
    return NextResponse.json({ ok: true, total, grade });
  }

  if (d.op === "PUBLISH_RESULTS") {
    const allowTeacher = Boolean(ctx.config.allowTeacherPublishResults);
    if (!canPublishResults(ctx.membership, allowTeacher)) {
      return NextResponse.json(
        { error: "Final result publication requires Principal authorization (or explicit teacher delegation)." },
        { status: 403 },
      );
    }
    execute(db, `UPDATE examinations SET status = 'PUBLISHED', published_at = ? WHERE id = ? AND institution_id = ?`, [
      now,
      d.examinationId,
      instId,
    ]);
    execute(db, `UPDATE exam_marks SET approved = 1 WHERE examination_id = ? AND institution_id = ?`, [d.examinationId, instId]);
    dispatchAutomationEvent(db, {
      institutionId: instId,
      eventKey: "RESULT_PUBLICATION",
      dedupKey: `RES_PUB:${d.examinationId}`,
      recipientSummary: "All Enrolled Students & Verified Guardians",
      payload: { examinationId: d.examinationId },
    });
    logAudit(db, {
      institutionId: instId,
      actorUserId: ctx.userId,
      actorRole: role,
      action: "EXAM_RESULTS_PUBLISHED",
      targetType: "Examination",
      targetId: d.examinationId,
    });
    return NextResponse.json({ ok: true });
  }

  if (d.op === "PAY_FEE") {
    if (role === "PARENT" && !canParentAccessStudent(db, instId, ctx.userId, d.studentId)) {
      return NextResponse.json({ error: "Guardian link not verified for this student." }, { status: 403 });
    }
    if (role === "OFFICE" && !canOfficeWorkspaceAccess(ws, "fees")) {
      return NextResponse.json({ error: "Only Accountant workspace may record office fee entries." }, { status: 403 });
    }
    const ledger = queryOne<{ id: string; amount_due: number; concession_amount: number; amount_paid: number }>(
      db,
      `SELECT * FROM fee_ledger WHERE id = ? AND institution_id = ?`,
      [d.ledgerId, instId],
    );
    if (!ledger) return NextResponse.json({ error: "Fee ledger entry not found." }, { status: 404 });

    const nextPaid = ledger.amount_paid + d.amount;
    const targetDue = Math.max(0, ledger.amount_due - ledger.concession_amount);
    const nextStatus = nextPaid >= targetDue ? "PAID" : "PARTIAL";
    const prefix = String(ctx.config.receiptPrefix ?? "CF-RCPT");
    const receiptNo = `${prefix}-${String(Math.floor(1000 + Math.random() * 8999))}`;

    execute(
      db,
      `INSERT INTO fee_transactions (id, institution_id, fee_ledger_id, student_id, receipt_no, amount, mode, reference, collected_by_user_id, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [uid("ft"), instId, ledger.id, d.studentId, receiptNo, d.amount, d.mode, `TXN-${Date.now()}`, ctx.userId, now],
    );
    execute(db, `UPDATE fee_ledger SET amount_paid = ?, status = ? WHERE id = ?`, [nextPaid, nextStatus, ledger.id]);
    logAudit(db, {
      institutionId: instId,
      actorUserId: ctx.userId,
      actorRole: role,
      action: "FEE_PAYMENT_RECORDED",
      targetType: "FeeReceipt",
      targetId: receiptNo,
      details: { amount: d.amount, mode: d.mode },
    });
    return NextResponse.json({ ok: true, receiptNo });
  }

  if (d.op === "APPLY_LEAVE") {
    const appType = role === "STUDENT" || role === "PARENT" ? "STUDENT" : "STAFF";
    execute(
      db,
      `INSERT INTO leave_requests (id, institution_id, applicant_user_id, applicant_type, student_id, leave_type, from_date, to_date, reason, attachment_name, status, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?, 'PENDING', ?)`,
      [uid("lv"), instId, ctx.userId, appType, d.studentId || null, d.leaveType, d.fromDate, d.toDate, d.reason, d.attachmentName, now],
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (d.op === "DECIDE_LEAVE") {
    const allowed =
      ["TEACHER", "HOD", "VICE_PRINCIPAL", "PRINCIPAL", "HR_MANAGER"].includes(role) ||
      (role === "OFFICE" && canOfficeWorkspaceAccess(ws, "medical_leave"));
    if (!allowed) return NextResponse.json({ error: "Leave approval forbidden." }, { status: 403 });

    execute(db, `UPDATE leave_requests SET status = ?, reviewed_by_user_id = ? WHERE id = ? AND institution_id = ?`, [
      d.decision,
      ctx.userId,
      d.leaveId,
      instId,
    ]);
    dispatchAutomationEvent(db, {
      institutionId: instId,
      eventKey: "LEAVE_APPROVAL",
      dedupKey: `LEAVE:${d.leaveId}:${d.decision}`,
      recipientSummary: "Leave Applicant",
      payload: { leaveId: d.leaveId, decision: d.decision },
    });
    return NextResponse.json({ ok: true });
  }

  if (d.op === "REQUEST_CERTIFICATE") {
    execute(
      db,
      `INSERT INTO certificate_requests (id, institution_id, student_id, cert_type, purpose, status, certificate_no, created_at)
       VALUES (?,?,?,?,?, 'REQUESTED', '', ?)`,
      [uid("cert"), instId, d.studentId, d.certType, d.purpose, now],
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (d.op === "ISSUE_CERTIFICATE") {
    if (role !== "PRINCIPAL" && !(role === "OFFICE" && canOfficeWorkspaceAccess(ws, "certificates"))) {
      return NextResponse.json({ error: "Only Registrar / Superintendent / Principal may issue certificates." }, { status: 403 });
    }
    const prefix = String(ctx.config.certificatePrefix ?? "CF-CERT");
    const certNo = `${prefix}-${String(Math.floor(1000 + Math.random() * 8999))}`;
    execute(
      db,
      `UPDATE certificate_requests SET status = 'DISPATCHED', certificate_no = ?, issued_by_user_id = ? WHERE id = ? AND institution_id = ?`,
      [certNo, ctx.userId, d.certId, instId],
    );
    dispatchAutomationEvent(db, {
      institutionId: instId,
      eventKey: "CERTIFICATE_GEN",
      dedupKey: `CERT:${d.certId}`,
      recipientSummary: "Student & Verified Guardian",
      payload: { certId: d.certId, certNo },
    });
    return NextResponse.json({ ok: true, certificateNo: certNo });
  }

  if (d.op === "BOOK_PTM") {
    execute(
      db,
      `UPDATE ptm_slots SET booked_by_parent_id = ?, student_id = ?, status = 'BOOKED' WHERE id = ? AND institution_id = ? AND status = 'OPEN'`,
      [ctx.userId, d.studentId, d.slotId, instId],
    );
    dispatchAutomationEvent(db, {
      institutionId: instId,
      eventKey: "PTM_NOTIFICATION",
      dedupKey: `PTM:${d.slotId}:${ctx.userId}`,
      recipientSummary: "Teacher & Verified Parent",
      payload: { slotId: d.slotId },
    });
    return NextResponse.json({ ok: true });
  }

  if (d.op === "CREATE_PTM_SLOT") {
    if (role !== "TEACHER" && role !== "COORDINATOR") return NextResponse.json({ error: "Faculty only." }, { status: 403 });
    execute(
      db,
      `INSERT INTO ptm_slots (id, institution_id, teacher_user_id, slot_date, time_range, mode, agenda, status)
       VALUES (?,?,?,?,?,?,?,'OPEN')`,
      [uid("ptm"), instId, ctx.userId, d.slotDate, d.timeRange, d.mode, d.agenda],
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (d.op === "CREATE_NOTICE") {
    const canPublish = ["PRINCIPAL", "VICE_PRINCIPAL", "INSTITUTION_ADMIN"].includes(role) || (role === "OFFICE" && ws === "SUPERINTENDENT");
    if (!canPublish) return NextResponse.json({ error: "Notice authorization required." }, { status: 403 });

    const nid = uid("not");
    execute(
      db,
      `INSERT INTO notices (id, institution_id, title, body, category, audience, published_by_user_id, approved_by_user_id, status, created_at)
       VALUES (?,?,?,?,?,?,?,?,'APPROVED',?)`,
      [nid, instId, d.title, d.body, d.category, d.audience, ctx.userId, ctx.userId, now],
    );
    if (d.category === "HOLIDAY" || d.category === "EMERGENCY") {
      dispatchAutomationEvent(db, {
        institutionId: instId,
        eventKey: "HOLIDAY_BROADCAST",
        dedupKey: `NOTICE:${nid}`,
        recipientSummary: `Institution Audience (${d.audience})`,
        payload: { title: d.title },
      });
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (d.op === "DECIDE_ADMISSION") {
    if (!(role === "OFFICE" && canOfficeWorkspaceAccess(ws, "admissions")) && role !== "PRINCIPAL") {
      return NextResponse.json({ error: "Admission Clerk or Principal access required." }, { status: 403 });
    }
    execute(db, `UPDATE admissions SET status = ? WHERE id = ? AND institution_id = ?`, [d.status, d.admissionId, instId]);
    return NextResponse.json({ ok: true });
  }

  if (d.op === "LIBRARY_CIRCULATION") {
    if (!(role === "OFFICE" && canOfficeWorkspaceAccess(ws, "library")) && role !== "STUDENT") {
      return NextResponse.json({ error: "Library desk access required." }, { status: 403 });
    }
    if (d.action === "ISSUE") {
      const book = queryOne<{ available_copies: number }>(db, `SELECT available_copies FROM library_books WHERE id = ? AND institution_id = ?`, [d.bookId, instId]);
      if (!book || book.available_copies <= 0) return NextResponse.json({ error: "No copies available." }, { status: 400 });
      execute(db, `UPDATE library_books SET available_copies = available_copies - 1 WHERE id = ?`, [d.bookId]);
      execute(
        db,
        `INSERT INTO library_issues (id, institution_id, book_id, borrower_user_id, issued_at, due_at, status) VALUES (?,?,?,?,?,?,'ISSUED')`,
        [uid("li"), instId, d.bookId, ctx.userId, now.slice(0, 10), "2026-12-24"],
      );
    } else if (d.issueId) {
      execute(db, `UPDATE library_issues SET returned_at = ?, status = 'RETURNED' WHERE id = ? AND institution_id = ?`, [now.slice(0, 10), d.issueId, instId]);
      execute(db, `UPDATE library_books SET available_copies = available_copies + 1 WHERE id = ?`, [d.bookId]);
    }
    return NextResponse.json({ ok: true });
  }

  if (d.op === "ADD_ASSET") {
    if (!(role === "OFFICE" && canOfficeWorkspaceAccess(ws, "inventory"))) {
      return NextResponse.json({ error: "Inventory Officer workspace required." }, { status: 403 });
    }
    execute(
      db,
      `INSERT INTO inventory_assets (id, institution_id, asset_code, name, category, location, quantity, condition, assigned_to)
       VALUES (?,?,?,?,?,?,?,'GOOD','Lab Store')`,
      [uid("ast"), instId, d.assetCode, d.name, d.category, d.location, d.quantity],
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (d.op === "PROCESS_PAYROLL") {
    if (role !== "HR_MANAGER") return NextResponse.json({ error: "HR Manager workspace required." }, { status: 403 });
    const net = d.basicSalary + d.allowances - d.deductions;
    execute(
      db,
      `INSERT INTO hr_payroll (id, institution_id, user_id, month_label, basic_salary, allowances, deductions, net_pay, status, bank_last4)
       VALUES (?,?,?,?,?,?,?,?,'PAID','5120')`,
      [uid("pay"), instId, d.userId, d.monthLabel, d.basicSalary, d.allowances, d.deductions, net],
    );
    return NextResponse.json({ ok: true, netPay: net }, { status: 201 });
  }

  if (d.op === "SUBMIT_GRIEVANCE") {
    execute(
      db,
      `INSERT INTO grievances (id, institution_id, submitted_by_user_id, category, subject, description, status, assigned_to_role, resolution_note, created_at)
       VALUES (?,?,?,?,?,?,'OPEN','PRINCIPAL','',?)`,
      [uid("grv"), instId, ctx.userId, d.category, d.subject, d.description, now],
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (d.op === "RESOLVE_GRIEVANCE") {
    if (!["PRINCIPAL", "VICE_PRINCIPAL", "HR_MANAGER", "OFFICE"].includes(role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    execute(
      db,
      `UPDATE grievances SET status = 'RESOLVED', resolution_note = ? WHERE id = ? AND institution_id = ?`,
      [d.resolutionNote, d.grievanceId, instId],
    );
    return NextResponse.json({ ok: true });
  }

  if (d.op === "TOGGLE_AUTOMATION") {
    const allowed = ["INSTITUTION_ADMIN", "PRINCIPAL", "COORDINATOR", "TEACHER", "HR_MANAGER"].includes(role) || role === "OFFICE";
    if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    execute(db, `UPDATE automation_rules SET enabled = ? WHERE id = ? AND institution_id = ?`, [
      d.enabled ? 1 : 0,
      d.ruleId,
      instId,
    ]);
    return NextResponse.json({ ok: true });
  }

  if (d.op === "GRANT_SCOPED_SUPPORT") {
    if (role !== "PRINCIPAL" && role !== "MANAGEMENT") {
      return NextResponse.json({ error: "Only Principal or Management may authorize Scoped PII Support access." }, { status: 403 });
    }
    const expiresAt = new Date(Date.now() + d.hours * 3600 * 1000).toISOString();
    execute(
      db,
      `INSERT INTO scoped_support_grants (id, institution_id, granted_to_user_id, granted_by_user_id, scope_reason, expires_at, created_at)
       VALUES (?,?,?,?,?,?,?)`,
      [uid("ssg"), instId, d.targetUserId, ctx.userId, d.reason, expiresAt, now],
    );
    logAudit(db, {
      institutionId: instId,
      actorUserId: ctx.userId,
      actorRole: role,
      action: "SCOPED_SUPPORT_GRANTED",
      targetType: "User",
      targetId: d.targetUserId,
      details: { reason: d.reason, expiresAt },
    });
    return NextResponse.json({ ok: true, expiresAt });
  }

  if (d.op === "ADD_STUDY_MATERIAL") {
    const allowed = role === "PRINCIPAL" || role === "HOD" || role === "INSTITUTION_ADMIN" ||
      (role === "TEACHER" && canTeacherMarkSection(db, instId, ctx.userId, d.sectionBatchId));
    if (!allowed) {
      return NextResponse.json({ error: "Forbidden: Not assigned to this class/section." }, { status: 403 });
    }
    execute(
      db,
      `INSERT INTO study_materials (id, institution_id, section_batch_id, subject_id, teacher_user_id, title, topic_name, resource_url, summary, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [uid("mat"), instId, d.sectionBatchId, d.subjectId, ctx.userId, d.title, d.topicName, d.resourceUrl, d.summary, now],
    );
    execute(db, `UPDATE institutions SET updated_at = ? WHERE id = ?`, [now, instId]);
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (d.op === "ADD_TIMETABLE_SLOT") {
    const allowed = role === "PRINCIPAL" || role === "HOD" || role === "INSTITUTION_ADMIN" ||
      (role === "TEACHER" && canTeacherMarkSection(db, instId, ctx.userId, d.sectionBatchId));
    if (!allowed) {
      return NextResponse.json({ error: "Forbidden: Class timetable authorization required." }, { status: 403 });
    }
    execute(
      db,
      `INSERT INTO timetable_slots (id, institution_id, section_batch_id, subject_id, teacher_user_id, day_of_week, start_time, end_time, room_label)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [uid("tt"), instId, d.sectionBatchId, d.subjectId, ctx.userId, d.dayOfWeek, d.startTime, d.endTime, d.roomLabel],
    );
    execute(db, `UPDATE institutions SET updated_at = ? WHERE id = ?`, [now, instId]);
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (d.op === "SEND_PARENT_MESSAGE") {
    if (role === "PARENT" && !canParentAccessStudent(db, instId, ctx.userId, d.studentId)) {
      return NextResponse.json({ error: "Forbidden: Verified guardian link required." }, { status: 403 });
    }
    const stu = queryOne<{ section_batch_id: string }>(
      db,
      `SELECT section_batch_id FROM students WHERE id = ? AND institution_id = ?`,
      [d.studentId, instId],
    );
    if (!stu) {
      return NextResponse.json({ error: "Student not found in your institution." }, { status: 404 });
    }
    if (role === "TEACHER" && !canTeacherMarkSection(db, instId, ctx.userId, stu.section_batch_id)) {
      return NextResponse.json({ error: "Forbidden: Teacher not assigned to this student's class." }, { status: 403 });
    }
    execute(
      db,
      `INSERT INTO parent_messages (id, institution_id, student_id, sender_user_id, recipient_user_id, sender_role, subject, body, created_at)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [uid("pm"), instId, d.studentId, ctx.userId, d.recipientUserId, role, d.subject, d.body, now],
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported operation." }, { status: 400 });
}

export async function GET() {
  const ctx = await getErpContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = getDb();
  const rules = queryAll(db, `SELECT * FROM automation_rules WHERE institution_id = ?`, [ctx.institution.id]);
  return NextResponse.json({ institution: ctx.institution.name, mode: ctx.modeVocab.modeLabel, rules });
}
