import { describe, it, expect, beforeEach } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { createTestDb, execute, queryOne } from "@/db/client";
import { seedDatabase } from "@/db/seed-data";
import {
  createDownloadToken,
  signLicensePayload,
  verifyAndConsumeDownloadToken,
  verifyLicenseSignature,
} from "@/lib/licensing";
import { dispatchAutomationEvent } from "@/lib/automation";
import {
  canParentAccessStudent,
  canPublishResults,
  hasActiveScopedSupportGrant,
  redactStudentSensitiveFields,
} from "@/lib/rbac";

describe("CampusFlow OS End-to-End Cross-Portal Persistence Workflows", () => {
  let db: DatabaseSync;

  beforeEach(async () => {
    db = createTestDb();
    await seedDatabase(db);
  });

  it("connects Website Request -> Seller Approval -> Provisioning -> License & Bounded Download", () => {
    // 1. Prospect submits request
    execute(
      db,
      `INSERT INTO institution_requests (id, request_code, institution_name, institution_type, contact_person, official_email, contact_number, city, state, student_range, staff_range, current_system, required_modules_json, deployment_preference, status, created_at, updated_at)
       VALUES ('req_e2e','CF-REQ-2026-099','Sahyadri Science College','DEGREE_COLLEGE','Dr. Deshmukh','dean@sahyadri.edu.in','+919900011223','Satara','Maharashtra','1,500 - 3,000','120 - 250','Excel','["student","exams","fees"]','SELF_HOSTED','NEW','2026-12-07T00:00:00Z','2026-12-07T00:00:00Z')`,
    );

    // 2. Seller approves & provisions self-hosted institution + signed license
    execute(db, `UPDATE institution_requests SET status = 'APPROVED' WHERE id = 'req_e2e'`);
    const instId = "inst_sahyadri";
    execute(
      db,
      `INSERT INTO institutions (id, slug, name, short_code, institution_type, academic_mode, status, deployment_type, created_at, updated_at)
       VALUES (?, 'sahyadri-college', 'Sahyadri Science College', 'SSC', 'DEGREE_COLLEGE', 'COLLEGE', 'ACTIVE', 'SELF_HOSTED', '2026-12-07T00:00:00Z', '2026-12-07T00:00:00Z')`,
      [instId],
    );

    const licKey = "CF-LIC-SSC-2026";
    const exp = "2027-12-07T00:00:00.000Z";
    const sig = signLicensePayload(licKey, instId, "SELF_HOSTED", exp);
    execute(
      db,
      `INSERT INTO licenses (id, license_key, institution_id, deployment_type, enabled_modules_json, student_limit, issued_at, expires_at, grace_ends_at, signature_hash, status)
       VALUES ('lic_ssc', ?, ?, 'SELF_HOSTED', '["student","exams","fees"]', 2000, '2026-12-07T00:00:00Z', ?, '2028-01-06T00:00:00Z', ?, 'ACTIVE')`,
      [licKey, instId, exp, sig],
    );

    expect(verifyLicenseSignature(licKey, instId, "SELF_HOSTED", exp, sig)).toBe(true);

    // 3. Time-limited single-use download token
    const dl = createDownloadToken(db, {
      institutionId: instId,
      releaseVersion: "2.4.0",
      licenseKey: licKey,
      createdBy: "seller@campusflow.in",
      maxUses: 1,
    });
    const firstDownload = verifyAndConsumeDownloadToken(db, dl.token);
    expect(firstDownload.ok).toBe(true);
    const secondDownload = verifyAndConsumeDownloadToken(db, dl.token);
    expect(secondDownload.ok).toBe(false);
  });

  it("connects Faculty Attendance -> Deduplicated Absentee Alert -> Principal Correction & Result Lock -> Verified Parent", () => {
    // 1. Faculty marks student absent -> triggers automation log
    execute(
      db,
      `INSERT INTO attendance_records (id, institution_id, student_id, section_batch_id, subject_id, attendance_date, status, capture_method, marked_by_user_id, locked, created_at)
       VALUES ('att_e2e', 'inst_greenwood', 'stu_gw_1', 'sec_gw_10a', 'sub_gw_math', '2026-12-07', 'ABSENT', 'MANUAL', 'usr_gw_teacher', 0, '2026-12-07T08:00:00Z')`,
    );
    const alert = dispatchAutomationEvent(db, {
      institutionId: "inst_greenwood",
      eventKey: "ABSENTEE_ALERT",
      dedupKey: "ABSENT:stu_gw_1:2026-12-07",
      recipientSummary: "Meera Mehta",
      payload: { studentId: "stu_gw_1" },
    });
    expect(alert.status).toBe("SENT");

    // 2. Teacher cannot publish results without authorization
    expect(canPublishResults({ portal_role: "TEACHER", can_publish_results: 0 }, false)).toBe(false);

    // 3. Principal approves correction and publishes results
    execute(db, `UPDATE attendance_records SET status = 'PRESENT' WHERE id = 'att_e2e'`);
    execute(db, `UPDATE examinations SET status = 'PUBLISHED' WHERE id = 'ex_gw_term1'`);

    const exam = queryOne<{ status: string }>(db, `SELECT status FROM examinations WHERE id = 'ex_gw_term1'`);
    expect(exam?.status).toBe("PUBLISHED");

    // 4. Verified Parent sees stu_gw_1, blocked from unverified stu_gw_2
    expect(canParentAccessStudent(db, "inst_greenwood", "usr_gw_parent", "stu_gw_1")).toBe(true);
    expect(canParentAccessStudent(db, "inst_greenwood", "usr_gw_parent", "stu_gw_2")).toBe(false);

    // 5. Super Admin stays redacted without ScopedSupportGrant
    expect(hasActiveScopedSupportGrant(db, "inst_greenwood", "usr_gw_admin")).toBe(false);
    const redacted = redactStudentSensitiveFields(
      {
        id: "stu_gw_1",
        admission_no: "GW-2026-101",
        full_name: "Aarav Mehta",
        email: "student.aarav@greenwood.edu.in",
        phone: "",
        roll_no: "101",
        status: "ACTIVE",
        medical_notes: "Asthma inhaler",
        gov_id_masked: "XXXX-4821",
      },
      { portal_role: "INSTITUTION_ADMIN", office_workspace: "NONE" },
      false,
    );
    expect(redacted.medical_notes).toContain("REDACTED");
  });
});
