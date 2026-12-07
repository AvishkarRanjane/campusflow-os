import type { DatabaseSync } from "node:sqlite";
import { queryAll, queryOne } from "@/db/client";

export type PortalRole =
  | "STUDENT"
  | "PARENT"
  | "TEACHER"
  | "SUPERVISOR"
  | "HOD"
  | "COORDINATOR"
  | "VICE_PRINCIPAL"
  | "PRINCIPAL"
  | "OFFICE"
  | "MANAGEMENT"
  | "INSTITUTION_ADMIN"
  | "HR_MANAGER"
  | "STAFF";

export type OfficeWorkspace =
  | "NONE"
  | "ADMISSION_CLERK"
  | "ACCOUNTANT"
  | "EXAM_CLERK"
  | "REGISTRAR"
  | "SUPERINTENDENT"
  | "TRANSPORT_MANAGER"
  | "LIBRARIAN"
  | "INVENTORY_OFFICER";

export type FeatureKey =
  | "student_profile"
  | "attendance"
  | "syllabus"
  | "homework"
  | "examination"
  | "fees"
  | "admissions"
  | "medical_leave"
  | "certificates"
  | "ptm"
  | "transport"
  | "hr_payroll"
  | "library"
  | "inventory"
  | "analytics"
  | "roles_permissions"
  | "hardware_integration"
  | "automation_rules";

export type AccessLevel = "NONE" | "VIEW" | "LIMITED" | "APPROVAL" | "FULL" | "CONFIG";

export interface MembershipRecord {
  id: string;
  institution_id: string;
  user_id: string;
  portal_role: PortalRole;
  office_workspace: OfficeWorkspace;
  department_name: string;
  designation: string;
  employee_code: string;
  can_publish_results: number;
  status: string;
}

export const OFFICE_WORKSPACE_PERMISSIONS: Record<OfficeWorkspace, FeatureKey[]> = {
  NONE: [],
  ADMISSION_CLERK: ["admissions", "student_profile"],
  ACCOUNTANT: ["fees", "automation_rules"],
  EXAM_CLERK: ["examination", "certificates"],
  REGISTRAR: ["student_profile", "certificates", "medical_leave"],
  SUPERINTENDENT: ["student_profile", "attendance", "admissions", "medical_leave", "certificates", "ptm", "automation_rules", "analytics"],
  TRANSPORT_MANAGER: ["transport"],
  LIBRARIAN: ["library"],
  INVENTORY_OFFICER: ["inventory"],
};

export const DEFAULT_PORTAL_MATRIX: Record<PortalRole, Partial<Record<FeatureKey, AccessLevel>>> = {
  STUDENT: {
    student_profile: "LIMITED",
    attendance: "VIEW",
    syllabus: "VIEW",
    homework: "LIMITED",
    examination: "VIEW",
    fees: "LIMITED",
    medical_leave: "LIMITED",
    certificates: "LIMITED",
    ptm: "LIMITED",
    transport: "VIEW",
    library: "LIMITED",
  },
  PARENT: {
    student_profile: "LIMITED",
    attendance: "VIEW",
    syllabus: "VIEW",
    homework: "VIEW",
    examination: "VIEW",
    fees: "LIMITED",
    medical_leave: "LIMITED",
    certificates: "LIMITED",
    ptm: "LIMITED",
    transport: "VIEW",
  },
  TEACHER: {
    student_profile: "LIMITED",
    attendance: "FULL",
    syllabus: "FULL",
    homework: "FULL",
    examination: "LIMITED",
    medical_leave: "LIMITED",
    ptm: "FULL",
    hr_payroll: "LIMITED",
    library: "LIMITED",
    analytics: "LIMITED",
    automation_rules: "LIMITED",
  },
  SUPERVISOR: {
    student_profile: "LIMITED",
    attendance: "APPROVAL",
    syllabus: "APPROVAL",
    homework: "VIEW",
    examination: "APPROVAL",
    medical_leave: "APPROVAL",
    ptm: "VIEW",
    analytics: "LIMITED",
  },
  HOD: {
    student_profile: "LIMITED",
    attendance: "APPROVAL",
    syllabus: "APPROVAL",
    homework: "VIEW",
    examination: "APPROVAL",
    medical_leave: "APPROVAL",
    ptm: "VIEW",
    analytics: "LIMITED",
  },
  COORDINATOR: {
    student_profile: "LIMITED",
    attendance: "APPROVAL",
    syllabus: "APPROVAL",
    homework: "VIEW",
    examination: "APPROVAL",
    medical_leave: "APPROVAL",
    ptm: "VIEW",
    automation_rules: "LIMITED",
    analytics: "LIMITED",
  },
  VICE_PRINCIPAL: {
    student_profile: "LIMITED",
    attendance: "APPROVAL",
    syllabus: "APPROVAL",
    homework: "VIEW",
    examination: "APPROVAL",
    fees: "LIMITED",
    admissions: "LIMITED",
    medical_leave: "APPROVAL",
    certificates: "APPROVAL",
    ptm: "VIEW",
    transport: "VIEW",
    hr_payroll: "LIMITED",
    library: "VIEW",
    analytics: "FULL",
    hardware_integration: "VIEW",
  },
  PRINCIPAL: {
    student_profile: "LIMITED",
    attendance: "APPROVAL",
    syllabus: "APPROVAL",
    homework: "VIEW",
    examination: "APPROVAL",
    fees: "LIMITED",
    admissions: "LIMITED",
    medical_leave: "APPROVAL",
    certificates: "APPROVAL",
    ptm: "VIEW",
    transport: "VIEW",
    hr_payroll: "LIMITED",
    library: "VIEW",
    analytics: "FULL",
    hardware_integration: "VIEW",
    automation_rules: "FULL",
  },
  OFFICE: {
    student_profile: "FULL",
    attendance: "LIMITED",
    examination: "FULL",
    fees: "FULL",
    admissions: "FULL",
    medical_leave: "FULL",
    certificates: "FULL",
    ptm: "LIMITED",
    transport: "FULL",
    library: "FULL",
    inventory: "FULL",
    analytics: "LIMITED",
    roles_permissions: "LIMITED",
    hardware_integration: "LIMITED",
    automation_rules: "FULL",
  },
  MANAGEMENT: {
    student_profile: "LIMITED",
    attendance: "VIEW",
    syllabus: "VIEW",
    examination: "VIEW",
    fees: "VIEW",
    admissions: "VIEW",
    transport: "VIEW",
    hr_payroll: "VIEW",
    library: "VIEW",
    analytics: "FULL",
  },
  INSTITUTION_ADMIN: {
    student_profile: "CONFIG",
    attendance: "CONFIG",
    syllabus: "CONFIG",
    examination: "CONFIG",
    fees: "CONFIG",
    admissions: "CONFIG",
    transport: "CONFIG",
    hr_payroll: "CONFIG",
    library: "CONFIG",
    inventory: "CONFIG",
    analytics: "CONFIG",
    roles_permissions: "FULL",
    hardware_integration: "FULL",
    automation_rules: "FULL",
  },
  HR_MANAGER: {
    hr_payroll: "FULL",
    medical_leave: "APPROVAL",
    analytics: "LIMITED",
    automation_rules: "LIMITED",
  },
  STAFF: {
    hr_payroll: "LIMITED",
    medical_leave: "LIMITED",
  },
};

export function resolvePortalHomePath(role: PortalRole): string {
  switch (role) {
    case "STUDENT":
      return "/app/student";
    case "PARENT":
      return "/app/parent";
    case "TEACHER":
      return "/app/faculty";
    case "SUPERVISOR":
    case "HOD":
    case "COORDINATOR":
    case "VICE_PRINCIPAL":
    case "PRINCIPAL":
      return "/app/leadership";
    case "OFFICE":
      return "/app/office";
    case "MANAGEMENT":
      return "/app/management";
    case "INSTITUTION_ADMIN":
      return "/app/institution-admin";
    case "HR_MANAGER":
    case "STAFF":
      return "/app/hr";
    default:
      return "/app/student";
  }
}

export function getOfficeWorkspaceAllowedFeatures(workspace: OfficeWorkspace): FeatureKey[] {
  return OFFICE_WORKSPACE_PERMISSIONS[workspace] ?? [];
}

export function canOfficeWorkspaceAccess(workspace: OfficeWorkspace, feature: FeatureKey): boolean {
  if (workspace === "SUPERINTENDENT") {
    return OFFICE_WORKSPACE_PERMISSIONS.SUPERINTENDENT.includes(feature);
  }
  return (OFFICE_WORKSPACE_PERMISSIONS[workspace] ?? []).includes(feature);
}

export function canRoleAccessFeature(
  membership: Pick<MembershipRecord, "portal_role" | "office_workspace">,
  feature: FeatureKey,
): AccessLevel {
  if (membership.portal_role === "OFFICE") {
    if (!canOfficeWorkspaceAccess(membership.office_workspace, feature)) {
      return "NONE";
    }
  }
  return DEFAULT_PORTAL_MATRIX[membership.portal_role]?.[feature] ?? "NONE";
}

export function canParentAccessStudent(
  db: DatabaseSync,
  institutionId: string,
  parentUserId: string,
  studentId: string,
): boolean {
  const link = queryOne<{ verified: number }>(
    db,
    `SELECT verified FROM guardian_links WHERE institution_id = ? AND parent_user_id = ? AND student_id = ?`,
    [institutionId, parentUserId, studentId],
  );
  return Boolean(link && link.verified === 1);
}

export function getVerifiedChildrenForParent(
  db: DatabaseSync,
  institutionId: string,
  parentUserId: string,
) {
  return queryAll<{
    id: string;
    admission_no: string;
    full_name: string;
    email: string;
    roll_no: string;
    academic_unit_id: string;
    section_batch_id: string;
    relationship: string;
  }>(
    db,
    `SELECT s.id, s.admission_no, s.full_name, s.email, s.roll_no, s.academic_unit_id, s.section_batch_id, gl.relationship
     FROM guardian_links gl
     JOIN students s ON s.id = gl.student_id
     WHERE gl.institution_id = ? AND gl.parent_user_id = ? AND gl.verified = 1
     ORDER BY s.full_name ASC`,
    [institutionId, parentUserId],
  );
}

export function isWithinCorrectionWindow(attendanceDate: string, windowHours: number, nowDate = new Date()): boolean {
  const recordTime = new Date(`${attendanceDate}T08:00:00Z`).getTime();
  if (Number.isNaN(recordTime)) return false;
  const diffHours = (nowDate.getTime() - recordTime) / (1000 * 60 * 60);
  return diffHours >= 0 && diffHours <= windowHours;
}

export function canTeacherMarkSection(
  db: DatabaseSync,
  institutionId: string,
  teacherUserId: string,
  sectionBatchId: string,
): boolean {
  const assigned = queryOne<{ id: string }>(
    db,
    `SELECT id FROM teacher_assignments WHERE institution_id = ? AND teacher_user_id = ? AND section_batch_id = ?`,
    [institutionId, teacherUserId, sectionBatchId],
  );
  if (assigned) return true;
  const classLead = queryOne<{ id: string }>(
    db,
    `SELECT id FROM section_batches WHERE institution_id = ? AND id = ? AND class_lead_user_id = ?`,
    [institutionId, sectionBatchId, teacherUserId],
  );
  return Boolean(classLead);
}

export function canPublishResults(
  membership: Pick<MembershipRecord, "portal_role" | "can_publish_results">,
  institutionAllowsTeacherPublish = false,
): boolean {
  if (membership.portal_role === "PRINCIPAL" || membership.portal_role === "VICE_PRINCIPAL") {
    return true;
  }
  if (membership.portal_role === "TEACHER") {
    return Boolean(membership.can_publish_results === 1 && institutionAllowsTeacherPublish);
  }
  return false;
}

export function hasActiveScopedSupportGrant(
  db: DatabaseSync,
  institutionId: string,
  userId: string,
  nowDate = new Date(),
): boolean {
  const grant = queryOne<{ expires_at: string; revoked_at: string | null }>(
    db,
    `SELECT expires_at, revoked_at FROM scoped_support_grants
     WHERE institution_id = ? AND granted_to_user_id = ? AND revoked_at IS NULL
     ORDER BY created_at DESC LIMIT 1`,
    [institutionId, userId],
  );
  if (!grant) return false;
  return new Date(grant.expires_at).getTime() > nowDate.getTime();
}

export interface StudentSensitiveRecord {
  id: string;
  admission_no: string;
  full_name: string;
  email: string;
  phone: string;
  roll_no: string;
  status: string;
  medical_notes: string;
  gov_id_masked: string;
}

export function redactStudentSensitiveFields(
  student: StudentSensitiveRecord,
  membership: Pick<MembershipRecord, "portal_role" | "office_workspace">,
  hasScopedSupportGrant: boolean,
): StudentSensitiveRecord {
  // Super Admin / IT Admin CANNOT read student medical records or government/Aadhaar IDs
  // without an active, logged ScopedSupportGrant.
  if (membership.portal_role === "INSTITUTION_ADMIN" && !hasScopedSupportGrant) {
    return {
      ...student,
      medical_notes: "[REDACTED — Requires active Scoped Support Grant]",
      gov_id_masked: "[REDACTED — Scoped Support Only]",
    };
  }
  // Teachers, Management, and non-Registrar/Superintendent Office clerks do not receive Aadhaar IDs
  if (
    membership.portal_role === "TEACHER" ||
    membership.portal_role === "MANAGEMENT" ||
    (membership.portal_role === "OFFICE" &&
      membership.office_workspace !== "REGISTRAR" &&
      membership.office_workspace !== "SUPERINTENDENT")
  ) {
    return {
      ...student,
      gov_id_masked: "[RESTRICTED]",
      medical_notes:
        membership.portal_role === "TEACHER" ? student.medical_notes : "[RESTRICTED]",
    };
  }
  return student;
}
