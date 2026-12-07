import { redirect } from "next/navigation";
import { getDb, queryAll } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";

export async function loadAdminStudioData() {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");

  const db = getDb();
  const instId = ctx.institution.id;

  const units = queryAll<{ id: string; name: string; kind: string; department_name: string }>(
    db,
    `SELECT id, name, kind, department_name FROM academic_units WHERE institution_id = ? ORDER BY sort_order ASC`,
    [instId],
  );
  const sections = queryAll<{
    id: string;
    academic_unit_id: string;
    name: string;
    semester_label: string;
    class_lead_user_id: string | null;
  }>(
    db,
    `SELECT id, academic_unit_id, name, semester_label, class_lead_user_id FROM section_batches WHERE institution_id = ?`,
    [instId],
  );
  const subjects = queryAll<{
    id: string;
    academic_unit_id: string;
    code: string;
    name: string;
    max_marks: number;
    pass_marks: number;
    credits: number;
  }>(
    db,
    `SELECT id, academic_unit_id, code, name, max_marks, pass_marks, credits FROM subjects WHERE institution_id = ?`,
    [instId],
  );
  const feeStructures = queryAll<{
    id: string;
    title: string;
    category: string;
    amount: number;
    installment_label: string;
  }>(
    db,
    `SELECT id, title, category, amount, installment_label FROM fee_structures WHERE institution_id = ?`,
    [instId],
  );
  const memberships = queryAll<{
    id: string;
    user_id: string;
    name: string;
    email: string;
    login_id: string;
    portal_role: string;
    office_workspace: string;
    department_name: string;
    designation: string;
    employee_code: string;
    mobile_number: string;
    can_publish_results: number;
    status: string;
  }>(
    db,
    `SELECT m.id, m.user_id, u.name, u.email, COALESCE(u."loginId", '') AS login_id,
            m.portal_role, m.office_workspace, m.department_name, m.designation,
            m.employee_code, m.mobile_number, m.can_publish_results, m.status
     FROM institution_memberships m
     JOIN "user" u ON u.id = m.user_id
     WHERE m.institution_id = ?
     ORDER BY m.status ASC, u.name ASC`,
    [instId],
  );
  const teacherAssignments = queryAll<{
    id: string;
    teacher_user_id: string;
    teacher_name: string;
    section_batch_id: string;
    section_name: string;
    unit_name: string;
    subject_id: string;
    subject_code: string;
    subject_name: string;
  }>(
    db,
    `SELECT ta.id, ta.teacher_user_id, u.name AS teacher_name,
            ta.section_batch_id, sb.name AS section_name, au.name AS unit_name,
            ta.subject_id, sub.code AS subject_code, sub.name AS subject_name
     FROM teacher_assignments ta
     JOIN "user" u ON u.id = ta.teacher_user_id
     JOIN section_batches sb ON sb.id = ta.section_batch_id
     JOIN academic_units au ON au.id = sb.academic_unit_id
     JOIN subjects sub ON sub.id = ta.subject_id
     WHERE ta.institution_id = ?`,
    [instId],
  );
  const students = queryAll<{
    id: string;
    user_id: string | null;
    admission_no: string;
    full_name: string;
    email: string;
    phone: string;
    roll_no: string;
    login_id: string;
    date_of_birth: string;
    gender: string;
    address: string;
    parent_name: string;
    parent_mobile: string;
    parent_email: string;
    unit_name: string;
    section_name: string;
    has_login: number;
    verified_guardians: number;
  }>(
    db,
    `SELECT s.id, s.user_id, s.admission_no, s.full_name, s.email, s.phone, s.roll_no, s.login_id,
            s.date_of_birth, s.gender, s.address, s.parent_name, s.parent_mobile, s.parent_email,
            au.name AS unit_name, sb.name AS section_name,
            CASE WHEN s.user_id IS NOT NULL THEN 1 ELSE 0 END AS has_login,
            (SELECT COUNT(*) FROM guardian_links gl WHERE gl.student_id = s.id AND gl.verified = 1) AS verified_guardians
     FROM students s
     JOIN academic_units au ON au.id = s.academic_unit_id
     JOIN section_batches sb ON sb.id = s.section_batch_id
     WHERE s.institution_id = ?
     ORDER BY s.admission_no ASC`,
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
    `SELECT id, title, exam_type, exam_date, status FROM examinations WHERE institution_id = ?`,
    [instId],
  );
  const customRoles = queryAll<{
    id: string;
    name: string;
    description: string;
    permissions_json: string;
  }>(
    db,
    `SELECT id, name, description, permissions_json FROM custom_roles WHERE institution_id = ?`,
    [instId],
  );

  return {
    ctx,
    units,
    sections,
    subjects,
    feeStructures,
    memberships,
    teacherAssignments,
    students,
    examinations,
    customRoles,
  };
}
