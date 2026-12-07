import { describe, it, expect, beforeEach } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { createTestDb, execute } from "@/db/client";
import { seedDatabase } from "@/db/seed-data";
import { getModeVocabulary } from "@/lib/academic-mode";
import {
  canOfficeWorkspaceAccess,
  canParentAccessStudent,
  canPublishResults,
  canTeacherMarkSection,
  hasActiveScopedSupportGrant,
  isWithinCorrectionWindow,
  redactStudentSensitiveFields,
} from "@/lib/rbac";
import {
  createDownloadToken,
  evaluateLicenseStanding,
  signLicensePayload,
  verifyAndConsumeDownloadToken,
  verifyLicenseSignature,
} from "@/lib/licensing";
import { dispatchAutomationEvent } from "@/lib/automation";
import { calculateInstitutionalRoi, formatRequestCode } from "@/lib/pricing/roi";

describe("CampusFlow OS Core Domain & Security Rules", () => {
  let db: DatabaseSync;

  beforeEach(async () => {
    db = createTestDb();
    await seedDatabase(db);
  });

  it("adapts vocabulary accurately between School Mode and College Mode", () => {
    const school = getModeVocabulary("SCHOOL");
    const college = getModeVocabulary("COLLEGE");

    expect(school.unitSingular).toBe("Standard");
    expect(school.leadTitle).toBe("Class Teacher");
    expect(school.supportsSemesters).toBe(false);

    expect(college.unitSingular).toBe("Course");
    expect(college.sectionSingular).toBe("Division / Batch");
    expect(college.reportCardTitle).toBe("Semester Grade Card");
    expect(college.supportsSemesters).toBe(true);
    expect(college.supportsCredits).toBe(true);
  });

  it("enforces verified guardian link and blocks unverified parent access", () => {
    expect(canParentAccessStudent(db, "inst_greenwood", "usr_gw_parent", "stu_gw_1")).toBe(true);
    // stu_gw_2 has verified = 0 in seed
    expect(canParentAccessStudent(db, "inst_greenwood", "usr_gw_parent", "stu_gw_2")).toBe(false);
    expect(canParentAccessStudent(db, "inst_greenwood", "usr_gw_parent", "stu_ait_1")).toBe(false);
  });

  it("enforces Office departmental workspace isolation", () => {
    expect(canOfficeWorkspaceAccess("ADMISSION_CLERK", "admissions")).toBe(true);
    expect(canOfficeWorkspaceAccess("ADMISSION_CLERK", "fees")).toBe(false);
    expect(canOfficeWorkspaceAccess("ACCOUNTANT", "fees")).toBe(true);
    expect(canOfficeWorkspaceAccess("ACCOUNTANT", "admissions")).toBe(false);
    expect(canOfficeWorkspaceAccess("LIBRARIAN", "library")).toBe(true);
    expect(canOfficeWorkspaceAccess("LIBRARIAN", "transport")).toBe(false);
  });

  it("redacts sensitive medical/Aadhaar fields from Super Admin without ScopedSupportGrant", () => {
    const sampleStudent = {
      id: "stu_gw_1",
      admission_no: "GW-2026-101",
      full_name: "Aarav Mehta",
      email: "student.aarav@greenwood.edu.in",
      phone: "+91 98220 11220",
      roll_no: "101",
      status: "ACTIVE",
      medical_notes: "Mild seasonal asthma",
      gov_id_masked: "XXXX-XXXX-4821",
    };

    expect(hasActiveScopedSupportGrant(db, "inst_greenwood", "usr_gw_admin")).toBe(false);
    const redacted = redactStudentSensitiveFields(
      sampleStudent,
      { portal_role: "INSTITUTION_ADMIN", office_workspace: "NONE" },
      false,
    );
    expect(redacted.medical_notes).toContain("REDACTED");
    expect(redacted.gov_id_masked).toContain("REDACTED");

    // Grant active scoped support access
    execute(
      db,
      `INSERT INTO scoped_support_grants (id, institution_id, granted_to_user_id, granted_by_user_id, scope_reason, expires_at, created_at)
       VALUES ('ssg_1', 'inst_greenwood', 'usr_gw_admin', 'usr_gw_principal', 'Medical emergency audit', '2099-01-01T00:00:00.000Z', '2026-12-07T00:00:00.000Z')`,
    );
    expect(hasActiveScopedSupportGrant(db, "inst_greenwood", "usr_gw_admin")).toBe(true);
    const unredacted = redactStudentSensitiveFields(
      sampleStudent,
      { portal_role: "INSTITUTION_ADMIN", office_workspace: "NONE" },
      true,
    );
    expect(unredacted.medical_notes).toBe("Mild seasonal asthma");
  });

  it("blocks unauthorized teacher result publishing and unassigned section attendance", () => {
    expect(canTeacherMarkSection(db, "inst_greenwood", "usr_gw_teacher", "sec_gw_10a")).toBe(true);
    expect(canTeacherMarkSection(db, "inst_greenwood", "usr_gw_teacher", "sec_gw_10b")).toBe(false);

    expect(canPublishResults({ portal_role: "TEACHER", can_publish_results: 0 }, false)).toBe(false);
    expect(canPublishResults({ portal_role: "TEACHER", can_publish_results: 1 }, true)).toBe(true);
    expect(canPublishResults({ portal_role: "PRINCIPAL", can_publish_results: 0 }, false)).toBe(true);

    const refNow = new Date("2026-12-07T10:00:00Z");
    expect(isWithinCorrectionWindow("2026-12-06", 48, refNow)).toBe(true);
    expect(isWithinCorrectionWindow("2026-12-01", 48, refNow)).toBe(false);
  });

  it("signs licenses, preserves read-only export after expiry, and enforces bounded download tokens", () => {
    const sig = signLicensePayload("CF-LIC-001", "inst_1", "SELF_HOSTED", "2027-01-01T00:00:00.000Z");
    expect(verifyLicenseSignature("CF-LIC-001", "inst_1", "SELF_HOSTED", "2027-01-01T00:00:00.000Z", sig)).toBe(true);
    expect(verifyLicenseSignature("CF-LIC-001", "inst_2", "SELF_HOSTED", "2027-01-01T00:00:00.000Z", sig)).toBe(false);

    const grace = evaluateLicenseStanding(
      { status: "ACTIVE", expires_at: "2026-12-01T00:00:00Z", grace_ends_at: "2026-12-20T00:00:00Z" },
      new Date("2026-12-07T00:00:00Z"),
    );
    expect(grace.standing).toBe("GRACE_READ_WRITE");
    expect(grace.canWrite).toBe(true);

    const expired = evaluateLicenseStanding(
      { status: "ACTIVE", expires_at: "2026-11-01T00:00:00Z", grace_ends_at: "2026-11-15T00:00:00Z" },
      new Date("2026-12-07T00:00:00Z"),
    );
    expect(expired.standing).toBe("EXPIRED_READ_ONLY");
    expect(expired.canWrite).toBe(false);
    expect(expired.canReadAndExport).toBe(true);

    const dl = createDownloadToken(db, {
      institutionId: "inst_greenwood",
      releaseVersion: "2.4.0",
      licenseKey: "CF-LIC-GPS-2026-9941",
      createdBy: "usr_seller_owner",
      maxUses: 2,
    });
    expect(verifyAndConsumeDownloadToken(db, dl.token).ok).toBe(true);
    expect(verifyAndConsumeDownloadToken(db, dl.token).ok).toBe(true);
    expect(verifyAndConsumeDownloadToken(db, dl.token).ok).toBe(false);
  });

  it("prevents duplicate automation alerts via dedup_key", () => {
    const first = dispatchAutomationEvent(db, {
      institutionId: "inst_greenwood",
      eventKey: "ABSENTEE_ALERT",
      dedupKey: "ABSENT:stu_gw_1:2026-12-07",
      recipientSummary: "Meera Mehta",
      payload: { studentId: "stu_gw_1" },
    });
    expect(first.status).toBe("SENT");

    const dup = dispatchAutomationEvent(db, {
      institutionId: "inst_greenwood",
      eventKey: "ABSENTEE_ALERT",
      dedupKey: "ABSENT:stu_gw_1:2026-12-07",
      recipientSummary: "Meera Mehta",
      payload: { studentId: "stu_gw_1" },
    });
    expect(dup.status).toBe("SKIPPED_DUP");
  });

  it("calculates institutional ROI estimates and formats request codes accurately", () => {
    const roi = calculateInstitutionalRoi({ students: 1500, staff: 120, monthlyClericalHours: 240 });
    expect(roi.recommendedPlanSlug).toBe("professional");
    expect(roi.estimatedHoursSavedMonthly).toBeGreaterThan(100);
    expect(roi.disclaimer).toContain("Illustrative estimate");
    expect(formatRequestCode(7, 2026)).toBe("CF-REQ-2026-007");
  });
});
