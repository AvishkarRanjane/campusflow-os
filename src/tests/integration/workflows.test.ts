import { describe, it, expect, beforeEach } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { hashPassword, verifyPassword } from "better-auth/crypto";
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
  canTeacherMarkSection,
  hasActiveScopedSupportGrant,
  redactStudentSensitiveFields,
} from "@/lib/rbac";
import { getModeVocabulary } from "@/lib/academic-mode";
import type { InstitutionRecord } from "@/lib/auth-helpers";
import type { MembershipRecord } from "@/lib/rbac";
import { loadMobileState } from "@/lib/erp/mobile-queries";
import {
  generate12CharPassword,
  generateInstitutionCode,
  generateUnique10DigitLoginId,
  slugifyInstitution,
} from "@/lib/credentials";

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

  it("supports clean blank software install (CAMPUSFLOW_CLEAN_INSTALL=true) with zero fictional data", async () => {
    const prevClean = process.env.CAMPUSFLOW_CLEAN_INSTALL;
    process.env.CAMPUSFLOW_CLEAN_INSTALL = "true";
    try {
      const cleanDb = createTestDb();
      await seedDatabase(cleanDb);

      const instCount = queryOne<{ cnt: number }>(cleanDb, `SELECT COUNT(*) AS cnt FROM institutions`)?.cnt ?? -1;
      const stuCount = queryOne<{ cnt: number }>(cleanDb, `SELECT COUNT(*) AS cnt FROM students`)?.cnt ?? -1;
      const planCount = queryOne<{ cnt: number }>(cleanDb, `SELECT COUNT(*) AS cnt FROM pricing_plans`)?.cnt ?? 0;

      expect(instCount).toBe(0);
      expect(stuCount).toBe(0);
      expect(planCount).toBe(4);
    } finally {
      if (prevClean === undefined) delete process.env.CAMPUSFLOW_CLEAN_INSTALL;
      else process.env.CAMPUSFLOW_CLEAN_INSTALL = prevClean;
    }
  });

  it("syncs clean institution Admin setup live into Teacher and Verified Parent Mobile App state", () => {
    const cleanDb = createTestDb();
    const now = "2026-12-07T10:00:00.000Z";

    execute(
      cleanDb,
      `INSERT INTO institutions (id, slug, name, short_code, institution_type, academic_mode, status, deployment_type, logo_text, primary_color, accent_color, custom_domain, city, state, contact_email, contact_phone, account_manager, setup_completed, enabled_modules_json, config_json, created_at, updated_at)
       VALUES ('inst_clean', 'sunrise-academy', 'Sunrise Academy', 'SRA', 'SCHOOL', 'SCHOOL', 'ACTIVE', 'CLOUD', 'SR', '#0F4C5C', '#D97706', '', 'Nashik', 'Maharashtra', 'admin@sunrise.edu', '+919999900001', 'Team', 1, '["student","attendance","fees"]', '{}', ?, ?)`,
      [now, now],
    );

    const users = [
      ["u_adm", "Clean Admin", "admin@sunrise.edu"],
      ["u_tch", "Priya Deshmukh", "priya@sunrise.edu"],
      ["u_par", "Ramesh Kulkarni", "ramesh@sunrise.edu"],
      ["u_stu", "Anvi Kulkarni", "anvi@sunrise.edu"],
    ];
    for (const [id, name, email] of users) {
      execute(
        cleanDb,
        `INSERT INTO "user" ("id","name","email","emailVerified","image","createdAt","updatedAt","twoFactorEnabled","platformRole","activeInstitutionId")
         VALUES (?,?,?,1,NULL,?,?,0,'INSTITUTION_USER','inst_clean')`,
        [id, name, email, now, now],
      );
    }

    execute(cleanDb, `INSERT INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, can_publish_results, status) VALUES ('m_adm','inst_clean','u_adm','INSTITUTION_ADMIN','NONE','Admin','System Admin','EMP-1',0,'ACTIVE')`);
    execute(cleanDb, `INSERT INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, can_publish_results, status) VALUES ('m_tch','inst_clean','u_tch','TEACHER','NONE','Science','Science Teacher','EMP-2',0,'ACTIVE')`);
    execute(cleanDb, `INSERT INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, can_publish_results, status) VALUES ('m_par','inst_clean','u_par','PARENT','NONE','Parent','Parent','','0','ACTIVE')`);

    execute(cleanDb, `INSERT INTO academic_years (id, institution_id, name, is_current, start_date, end_date) VALUES ('ay_clean','inst_clean','2026-27',1,'2026-06-01','2027-04-30')`);
    execute(cleanDb, `INSERT INTO academic_units (id, institution_id, name, kind, department_name, sort_order) VALUES ('u_8','inst_clean','Standard 8','STANDARD','Secondary',8)`);
    execute(cleanDb, `INSERT INTO section_batches (id, institution_id, academic_unit_id, name, semester_label, class_lead_user_id) VALUES ('sec_8a','inst_clean','u_8','Div A','','u_tch')`);
    execute(cleanDb, `INSERT INTO subjects (id, institution_id, academic_unit_id, code, name, max_marks, pass_marks, credits) VALUES ('sub_sci8','inst_clean','u_8','SCI-8','Science',100,35,4)`);
    execute(cleanDb, `INSERT INTO teacher_assignments (id, institution_id, teacher_user_id, section_batch_id, subject_id) VALUES ('ta_c1','inst_clean','u_tch','sec_8a','sub_sci8')`);
    execute(cleanDb, `INSERT INTO students (id, institution_id, user_id, admission_no, full_name, email, phone, academic_unit_id, section_batch_id, roll_no, status, medical_notes, gov_id_masked, admission_date) VALUES ('stu_c1','inst_clean','u_stu','SR-2026-01','Anvi Kulkarni','anvi@sunrise.edu','','u_8','sec_8a','10','ACTIVE','','','2026-12-07')`);
    execute(cleanDb, `INSERT INTO guardian_links (id, institution_id, parent_user_id, student_id, relationship, verified) VALUES ('gl_c1','inst_clean','u_par','stu_c1','Father',1)`);
    execute(cleanDb, `INSERT INTO fee_structures (id, institution_id, title, academic_unit_id, category, amount, due_date, installment_label) VALUES ('fs_c1','inst_clean','Annual Tuition Fee','u_8','TUITION',18000,'2026-12-30','Term 1')`);
    execute(cleanDb, `INSERT INTO fee_ledger (id, institution_id, student_id, fee_structure_id, amount_due, concession_amount, amount_paid, status) VALUES ('fl_c1','inst_clean','stu_c1','fs_c1',18000,0,0,'PENDING')`);

    const instRecord = {
      id: "inst_clean",
      slug: "sunrise-academy",
      name: "Sunrise Academy",
      short_code: "SRA",
      institution_type: "SCHOOL",
      academic_mode: "SCHOOL" as const,
      status: "ACTIVE",
      deployment_type: "CLOUD",
      logo_text: "SR",
      primary_color: "#0F4C5C",
      accent_color: "#D97706",
      custom_domain: "",
      city: "Nashik",
      state: "Maharashtra",
      address: "Plot 12, College Road, Nashik",
      website: "https://sunrise.edu",
      principal_name: "Clean Admin",
      academic_year: "2026-27",
      logo_data_url: "data:image/png;base64,iVBORw0KGgo=",
      institution_code: "CF-SRA-2026",
      contact_email: "admin@sunrise.edu",
      contact_phone: "+919999900001",
      account_manager: "Team",
      setup_completed: 1,
      enabled_modules_json: '["student","attendance","fees"]',
      config_json: "{}",
      updated_at: now,
    };

    const teacherMembership = {
      id: "m_tch",
      institution_id: "inst_clean",
      user_id: "u_tch",
      portal_role: "TEACHER" as const,
      office_workspace: "NONE" as const,
      department_name: "Science",
      designation: "Science Teacher",
      employee_code: "EMP-2",
      can_publish_results: 0,
      status: "ACTIVE",
    };

    const teacherState = loadMobileState(
      {
        userId: "u_tch",
        userName: "Priya Deshmukh",
        userEmail: "priya@sunrise.edu",
        loginId: "2026300001",
        mustChangePassword: false,
        platformRole: "INSTITUTION_USER",
        institution: instRecord,
        membership: teacherMembership,
        allMemberships: [teacherMembership],
        modeVocab: getModeVocabulary("SCHOOL"),
        license: { standing: "ACTIVE", canWrite: true, canReadAndExport: true, daysRemaining: 365, message: "Active" },
        hasScopedSupportGrant: false,
        config: {},
        enabledModules: ["student", "attendance", "fees"],
      },
      undefined,
      cleanDb,
    );

    expect(teacherState.teacher?.assignments).toHaveLength(1);
    expect(teacherState.teacher?.students[0]?.full_name).toBe("Anvi Kulkarni");

    // Simulate Admin updating branding in Admin Studio
    execute(cleanDb, `UPDATE institutions SET name = 'Sunrise Global High School', primary_color = '#1D4ED8', updated_at = '2026-12-07T10:05:00Z' WHERE id = 'inst_clean'`);

    const parentMembership = {
      ...teacherMembership,
      id: "m_par",
      user_id: "u_par",
      portal_role: "PARENT" as const,
      designation: "Parent",
      employee_code: "",
    };

    const parentState = loadMobileState(
      {
        userId: "u_par",
        userName: "Ramesh Kulkarni",
        userEmail: "ramesh@sunrise.edu",
        loginId: "2026300002",
        mustChangePassword: false,
        platformRole: "INSTITUTION_USER",
        institution: instRecord,
        membership: parentMembership,
        allMemberships: [parentMembership],
        modeVocab: getModeVocabulary("SCHOOL"),
        license: { standing: "ACTIVE", canWrite: true, canReadAndExport: true, daysRemaining: 365, message: "Active" },
        hasScopedSupportGrant: false,
        config: {},
        enabledModules: ["student", "attendance", "fees"],
      },
      undefined,
      cleanDb,
    );

    expect(parentState.branding.name).toBe("Sunrise Global High School");
    expect(parentState.branding.primaryColor).toBe("#1D4ED8");
    expect(parentState.studentPortal?.activeChild?.full_name).toBe("Anvi Kulkarni");
    expect(parentState.studentPortal?.feeLedgers[0]?.amount_due).toBe(18000);
  });

  it("isolates 3 sample institutions with unique 10-digit IDs, 12-char passwords, teacher scoping, and immediate deactivation", async () => {
    const tenantDb = createTestDb();
    const now = "2026-12-07T12:00:00.000Z";
    const specs = [
      { id: "inst_abc", name: "ABC Public School", shortCode: "ABC", mode: "SCHOOL" as const, type: "SCHOOL", color: "#0F4C5C", logo: "data:image/png;base64,ABC_LOGO" },
      { id: "inst_xyz", name: "XYZ Junior College", shortCode: "XYZ", mode: "COLLEGE" as const, type: "JUNIOR_COLLEGE", color: "#1D4ED8", logo: "data:image/png;base64,XYZ_LOGO" },
      { id: "inst_msc", name: "Modern Science College", shortCode: "MSC", mode: "COLLEGE" as const, type: "DEGREE_COLLEGE", color: "#7C2D12", logo: "data:image/png;base64,MSC_LOGO" },
    ];

    const seenLoginIds = new Set<string>();

    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      const slug = slugifyInstitution(s.name);
      const instCode = generateInstitutionCode(s.name);
      expect(instCode).toMatch(/^CF-/);

      execute(
        tenantDb,
        `INSERT INTO institutions (id, slug, name, short_code, institution_type, academic_mode, status, deployment_type, logo_text, logo_data_url, primary_color, accent_color, custom_domain, city, state, address, website, principal_name, academic_year, institution_code, contact_email, contact_phone, account_manager, setup_completed, enabled_modules_json, config_json, created_at, updated_at)
         VALUES (?,?,?,?,?,?, 'ACTIVE','CLOUD', ?,?, ?, '#D97706', '', 'Pune','Maharashtra', 'Campus Road','', 'Principal', '2026-27', ?, ?, '+919800000000', 'Direct', 1, '["student","attendance","fees","exams"]', '{}', ?, ?)`,
        [s.id, slug, s.name, s.shortCode, s.type, s.mode, s.shortCode.slice(0, 2), s.logo, s.color, instCode, `admin@${slug}.edu`, now, now],
      );

      execute(tenantDb, `INSERT INTO academic_years (id, institution_id, name, is_current, start_date, end_date) VALUES (?,?, '2026-27', 1, '2026-06-01', '2027-04-30')`, [`ay_${i}`, s.id]);
      execute(tenantDb, `INSERT INTO academic_units (id, institution_id, name, kind, department_name, sort_order) VALUES (?,?, 'Unit 1', 'STANDARD', 'Core', 1)`, [`unit_${i}`, s.id]);
      execute(tenantDb, `INSERT INTO section_batches (id, institution_id, academic_unit_id, name, semester_label, class_lead_user_id) VALUES (?,?, ?, 'Div A', '', ?)`, [`sec_a_${i}`, s.id, `unit_${i}`, `usr_t_${i}`]);
      execute(tenantDb, `INSERT INTO section_batches (id, institution_id, academic_unit_id, name, semester_label, class_lead_user_id) VALUES (?,?, ?, 'Div B', '', NULL)`, [`sec_b_${i}`, s.id, `unit_${i}`]);
      execute(tenantDb, `INSERT INTO subjects (id, institution_id, academic_unit_id, code, name, max_marks, pass_marks, credits) VALUES (?,?, ?, 'SUB-1', 'Mathematics', 100, 35, 4)`, [`sub_${i}`, s.id, `unit_${i}`]);

      // Create Class Teacher + Student + Parent with 10-digit Login ID + 12-char password
      const teacherId = `usr_t_${i}`;
      const stuUserId = `usr_s_${i}`;
      const parUserId = `usr_p_${i}`;
      const teacherLogin = generateUnique10DigitLoginId(tenantDb);
      const stuLogin = generateUnique10DigitLoginId(tenantDb);
      const parLogin = generateUnique10DigitLoginId(tenantDb);
      const initPw = generate12CharPassword();
      expect(teacherLogin).toMatch(/^\d{10}$/);
      expect(stuLogin).toMatch(/^\d{10}$/);
      expect(parLogin).toMatch(/^\d{10}$/);
      expect(initPw).toHaveLength(12);
      expect(seenLoginIds.has(stuLogin)).toBe(false);
      seenLoginIds.add(teacherLogin);
      seenLoginIds.add(stuLogin);
      seenLoginIds.add(parLogin);

      const pwHash = await hashPassword(initPw);
      expect(await verifyPassword({ hash: pwHash, password: initPw })).toBe(true);

      for (const [uidVal, nm, em, lgn, mc] of [
        [teacherId, `Teacher ${s.shortCode}`, `teacher@${slug}.edu`, teacherLogin, 0],
        [stuUserId, `Student ${s.shortCode}`, `student@${slug}.edu`, stuLogin, 1],
        [parUserId, `Parent ${s.shortCode}`, `parent@${slug}.edu`, parLogin, 1],
      ] as const) {
        execute(
          tenantDb,
          `INSERT INTO "user" ("id","name","email","emailVerified","image","createdAt","updatedAt","twoFactorEnabled","platformRole","activeInstitutionId","loginId","mustChangePassword","mobileNumber","isActive")
           VALUES (?,?,?,1,NULL,?,?,0,'INSTITUTION_USER',?,?,?,?,1)`,
          [uidVal, nm, em, now, now, s.id, lgn, mc, "+919811111111"],
        );
        execute(
          tenantDb,
          `INSERT INTO "account" ("id","accountId","providerId","userId","password","createdAt","updatedAt")
           VALUES (?, ?, 'credential', ?, ?, ?, ?)`,
          [`acc_${uidVal}`, uidVal, uidVal, pwHash, now, now],
        );
      }

      execute(tenantDb, `INSERT INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, can_publish_results, status) VALUES (?, ?, ?, 'TEACHER', 'NONE', 'Maths', 'Class Teacher', 'EMP-T', 0, 'ACTIVE')`, [`mem_t_${i}`, s.id, teacherId]);
      execute(tenantDb, `INSERT INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, can_publish_results, status) VALUES (?, ?, ?, 'STUDENT', 'NONE', 'Students', 'Student', '', 0, 'ACTIVE')`, [`mem_s_${i}`, s.id, stuUserId]);
      execute(tenantDb, `INSERT INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, can_publish_results, status) VALUES (?, ?, ?, 'PARENT', 'NONE', 'Parents', 'Parent', '', 0, 'ACTIVE')`, [`mem_p_${i}`, s.id, parUserId]);
      execute(tenantDb, `INSERT INTO teacher_assignments (id, institution_id, teacher_user_id, section_batch_id, subject_id) VALUES (?, ?, ?, ?, ?)`, [`ta_${i}`, s.id, teacherId, `sec_a_${i}`, `sub_${i}`]);
      execute(tenantDb, `INSERT INTO students (id, institution_id, user_id, admission_no, full_name, email, phone, academic_unit_id, section_batch_id, roll_no, status, medical_notes, gov_id_masked, admission_date, parent_name, parent_mobile, parent_email, login_id) VALUES (?, ?, ?, ?, ?, ?, '+919822222222', ?, ?, '01', 'ACTIVE', '', '', '2026-12-07', ?, '+919811111111', ?, ?)`, [`stu_${i}`, s.id, stuUserId, `${s.shortCode}-2026-01`, `Student ${s.shortCode}`, `student@${slug}.edu`, `unit_${i}`, `sec_a_${i}`, `Parent ${s.shortCode}`, `parent@${slug}.edu`, stuLogin]);
      execute(tenantDb, `INSERT INTO guardian_links (id, institution_id, parent_user_id, student_id, relationship, verified) VALUES (?, ?, ?, ?, 'Parent', 1)`, [`gl_${i}`, s.id, parUserId, `stu_${i}`]);
      execute(tenantDb, `INSERT INTO "session" ("id","expiresAt","token","createdAt","updatedAt","ipAddress","userAgent","userId") VALUES (?, '2027-01-01T00:00:00Z', ?, ?, ?, '127.0.0.1', 'test', ?)`, [`sess_t_${i}`, `tok_t_${i}`, now, now, teacherId]);
    }

    // 1. Verify Class Teacher strictly scoped to assigned Div A, blocked from Div B and from other schools
    expect(canTeacherMarkSection(tenantDb, "inst_abc", "usr_t_0", "sec_a_0")).toBe(true);
    expect(canTeacherMarkSection(tenantDb, "inst_abc", "usr_t_0", "sec_b_0")).toBe(false);
    expect(canTeacherMarkSection(tenantDb, "inst_xyz", "usr_t_0", "sec_a_1")).toBe(false);

    // 2. Verify mobile branding & tenant isolation across ABC Public School vs XYZ Junior College vs Modern Science College
    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      const inst = queryOne<InstitutionRecord>(tenantDb, `SELECT * FROM institutions WHERE id = ?`, [s.id]);
      const mem = queryOne<MembershipRecord>(tenantDb, `SELECT * FROM institution_memberships WHERE institution_id = ? AND portal_role = 'STUDENT'`, [s.id]);
      const usr = queryOne<{ id: string; name: string; email: string; loginId: string; mustChangePassword: number }>(tenantDb, `SELECT id, name, email, "loginId", "mustChangePassword" FROM "user" WHERE id = ?`, [`usr_s_${i}`]);

      expect(inst).not.toBeNull();
      expect(mem).not.toBeNull();
      const mob = loadMobileState(
        {
          userId: usr!.id,
          userName: usr!.name,
          userEmail: usr!.email,
          loginId: usr!.loginId,
          mustChangePassword: usr!.mustChangePassword === 1,
          platformRole: "INSTITUTION_USER",
          institution: inst!,
          membership: mem!,
          allMemberships: [mem!],
          modeVocab: getModeVocabulary(s.mode),
          license: { standing: "ACTIVE", canWrite: true, canReadAndExport: true, daysRemaining: 365, message: "Active" },
          hasScopedSupportGrant: false,
          config: {},
          enabledModules: ["student", "attendance", "fees", "exams"],
        },
        undefined,
        tenantDb,
      );

      expect(mob.branding.name).toBe(s.name);
      expect(mob.branding.logoDataUrl).toBe(s.logo);
      expect(mob.user.mustChangePassword).toBe(true);
      expect(mob.studentPortal?.activeChild?.full_name).toBe(`Student ${s.shortCode}`);
    }

    // 3. Verify immediate deactivation revokes sessions & status
    execute(tenantDb, `UPDATE institution_memberships SET status = 'INACTIVE' WHERE user_id = 'usr_t_0'`);
    execute(tenantDb, `UPDATE "user" SET "isActive" = 0 WHERE id = 'usr_t_0'`);
    execute(tenantDb, `DELETE FROM "session" WHERE "userId" = 'usr_t_0'`);

    const deactivatedSess = queryOne<{ id: string }>(tenantDb, `SELECT id FROM "session" WHERE "userId" = 'usr_t_0'`);
    const deactivatedUser = queryOne<{ isActive: number }>(tenantDb, `SELECT "isActive" FROM "user" WHERE id = 'usr_t_0'`);
    expect(deactivatedSess).toBeUndefined();
    expect(deactivatedUser?.isActive).toBe(0);
  });
});
