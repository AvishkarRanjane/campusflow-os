import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "better-auth/crypto";
import { execute, queryOne } from "./client";
import { signLicensePayload } from "../lib/licensing";
import { getSeedRolePasswords } from "../lib/demo-auth";

export async function seedDatabase(db: DatabaseSync): Promise<{ seeded: boolean }> {
  const cleanInstall = process.env.CAMPUSFLOW_CLEAN_INSTALL === "true";
  const alreadySeeded = () => {
    const plans = queryOne<{ cnt: number }>(db, `SELECT COUNT(*) AS cnt FROM pricing_plans`);
    if (plans && plans.cnt > 0) return true;
    if (!cleanInstall) {
      const insts = queryOne<{ cnt: number }>(db, `SELECT COUNT(*) AS cnt FROM institutions`);
      if (insts && insts.cnt > 0) return true;
    }
    return false;
  };

  if (alreadySeeded()) {
    return { seeded: false };
  }

  const now = "2026-12-07T04:30:00.000Z";
  const { sellerPassword, customerPassword, campusPassword } = getSeedRolePasswords();
  const sellerHash = await hashPassword(sellerPassword);
  const customerHash = await hashPassword(customerPassword);
  const campusHash = await hashPassword(campusPassword);

  db.exec("BEGIN IMMEDIATE");
  try {
    if (alreadySeeded()) {
      db.exec("COMMIT");
      return { seeded: false };
    }

  const createUser = (
    id: string,
    name: string,
    email: string,
    platformRole: string,
    activeInstitutionId: string | null,
    passwordHash: string,
    twoFactorEnabled = 0,
    loginId: string | null = null,
    mobileNumber = "",
  ) => {
    execute(
      db,
      `INSERT OR IGNORE INTO "user" ("id","name","email","emailVerified","image","createdAt","updatedAt","twoFactorEnabled","platformRole","activeInstitutionId","loginId","mustChangePassword","mobileNumber","isActive")
       VALUES (?,?,?,?,NULL,?,?,?,?,?,?,0,?,1)`,
      [id, name, email, 1, now, now, twoFactorEnabled, platformRole, activeInstitutionId, loginId, mobileNumber],
    );
    execute(
      db,
      `INSERT OR IGNORE INTO "account" ("id","accountId","providerId","userId","password","createdAt","updatedAt")
       VALUES (?, ?, 'credential', ?, ?, ?, ?)`,
      [`acc_${id}`, id, id, passwordHash, now, now],
    );
  };

  // Platform Seller Accounts always exist even on clean installs
  createUser("usr_seller_owner", "Vikramaditya Kulkarni", "seller@campusflow.in", "SELLER_OWNER", null, sellerHash, 0);
  createUser("usr_seller_ops", "Ananya Sharma", "ops@campusflow.in", "SELLER_OPS", null, sellerHash, 0);

  const schoolModules = JSON.stringify([
    "student", "academics", "attendance", "exams", "fees",
    "hr", "transport", "library", "inventory", "documents", "automation", "ai_analytics",
  ]);

  if (cleanInstall) {
    const plans = [
      ["plan_starter", "starter", "Starter", "Small Schools (up to 500 students)", 7999, 79990, 95000, 15000, 500, 60, 50, "Email & Ticket SLA (24h)", '["student","academics","attendance","fees","documents"]', '["Student & Parent Portal","Faculty Portal","Office Core","Daily Attendance & Notices","Fee Ledgers & Receipts","Cloud Subdomain"]', 0, 1, 1],
      ["plan_pro", "professional", "Professional", "Growing Schools & Junior Colleges", 15999, 159990, 185000, 25000, 2000, 200, 200, "Priority SLA (8h) + Onboarding", '["student","academics","attendance","exams","fees","documents","automation","library"]', '["All 8 Role Portals","School & College Mode","Examinations & Report Cards","Central Automation Engine","RFID / Biometric Ready","Excel/CSV Bulk Migration"]', 1, 1, 2],
      ["plan_ent", "enterprise", "Enterprise", "Large Institutions & Engineering Colleges", 29999, 299990, 340000, 45000, 8000, 800, 1000, "Dedicated Success Manager (4h SLA)", schoolModules, '["All 12 ERP Modules","HR & Payroll Suite","Transport GPS & Fleet","AI & Institutional Analytics","WhatsApp Business & UPI Connectors","Hybrid / Dedicated Deployment Option"]', 0, 1, 3],
      ["plan_custom", "custom", "Custom / Trust", "Multi-Campus Trusts & Universities", 0, 0, 0, 0, 25000, 2500, 5000, "24/7 Dedicated Engineering SLA", schoolModules, '["Multi-Institution Consolidation","Custom Self-Hosted / Air-Gapped Installer","Custom RBAC & ERP Workflows","Custom Domain & White-Label","Dedicated Database & Migration Team"]', 0, 1, 4],
    ];
    for (const p of plans) {
      execute(db, `INSERT INTO pricing_plans (id, slug, name, target_customer, monthly_price, annual_price, self_hosted_price, setup_fee, student_limit, staff_limit, storage_gb, support_sla, included_modules_json, features_json, is_featured, is_active, sort_order, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [...p, now]);
    }
    execute(db, `INSERT INTO software_releases (id, version, title, release_notes, security_patch, compatibility_notes, package_sha256, is_current, released_at) VALUES ('rel_240', '2.4.0', 'CampusFlow OS v2.4.0 — Dual Mode & No-Code Admin Studio', 'Clean blank-slate installer with 5-Minute Setup Wizard and live Mobile Companion sync.', 1, 'Node 24 LTS, PostgreSQL 16+', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 1, '2026-12-01')`);
    execute(
      db,
      `INSERT INTO cms_blocks (id, block_key, section, title, subtitle, payload_json, updated_by, updated_at)
       VALUES ('cms_hero', 'homepage_hero', 'Home', 'One Platform for Classrooms, Offices, Fees, and Campus Governance', 'Eight role-isolated workspaces, an automated attendance and fee engine, and a five-minute Admin Studio built for K-12 schools and degree colleges.', '{"primaryCta":"Request a Demo","secondaryCta":"Explore Interactive Demo"}', 'seller@campusflow.in', ?)`,
      [now],
    );
    db.exec("COMMIT");
    return { seeded: true };
  }

  createUser("usr_cust_nalanda", "Dr. Sanjay Deshpande", "director@nalanda-academy.edu.in", "CUSTOMER", null, customerHash, 0);

  // 2. Institutions (School Mode + College Mode)
  const schoolConfig = JSON.stringify({
    tagline: "Inspiring Curiosity & Academic Rigor Since 1998",
    attendanceThreshold: 75,
    correctionWindowHours: 48,
    allowTeacherPublishResults: false,
    lateFeePerDay: 25,
    receiptPrefix: "GW-RCPT",
    certificatePrefix: "GW-CERT",
    micrositeEnabled: true,
    rfidEnabled: true,
    faceRecognitionEnabled: true,
    gradingBands: [
      { grade: "A+", min: 90, max: 100, points: 10 },
      { grade: "A", min: 80, max: 89, points: 9 },
      { grade: "B+", min: 70, max: 79, points: 8 },
      { grade: "B", min: 60, max: 69, points: 7 },
      { grade: "C", min: 45, max: 59, points: 5 },
      { grade: "F", min: 0, max: 44, points: 0 },
    ],
    certificateTemplates: {
      BONAFIDE: "This is to certify that {{studentName}} ({{admissionNo}}) is a bonafide student of {{unitName}} - {{sectionName}} for Academic Year {{academicYear}}.",
      TRANSFER: "Transfer Certificate issued to {{studentName}} ({{admissionNo}}) after clearing all institutional dues and library returns.",
      LEAVING: "Leaving Certificate confirming enrollment in {{institutionName}} from {{admissionDate}}.",
      CHARACTER: "Certified that {{studentName}} has demonstrated good conduct and academic discipline.",
    },
  });

  execute(
    db,
    `INSERT INTO institutions (id, slug, name, short_code, institution_type, academic_mode, status, deployment_type, logo_text, primary_color, accent_color, custom_domain, city, state, address, website, principal_name, academic_year, institution_code, contact_email, contact_phone, account_manager, setup_completed, enabled_modules_json, config_json, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      "inst_greenwood", "greenwood-school", "Greenwood Public School", "GPS",
      "SCHOOL", "SCHOOL", "ACTIVE", "CLOUD", "GW", "#0F4C5C", "#C85A17",
      "greenwood.campusflow.in", "Pune", "Maharashtra",
      "Plot 18, Law College Road, Deccan Gymkhana, Pune 411004",
      "https://greenwood.edu.in", "Dr. Kavita Iyer", "2026-27", "CF-GPS-2026",
      "office@greenwood.edu.in", "+91 20 2560 4410", "Ananya Sharma", 1, schoolModules, schoolConfig, now, now,
    ],
  );

  const collegeConfig = JSON.stringify({
    tagline: "Autonomous Engineering & Applied Sciences Institute",
    attendanceThreshold: 75,
    correctionWindowHours: 72,
    allowTeacherPublishResults: false,
    lateFeePerDay: 50,
    receiptPrefix: "AIT-RCPT",
    certificatePrefix: "AIT-CERT",
    micrositeEnabled: true,
    rfidEnabled: true,
    faceRecognitionEnabled: false,
    gradingBands: [
      { grade: "O", min: 90, max: 100, points: 10 },
      { grade: "A+", min: 80, max: 89, points: 9 },
      { grade: "A", min: 70, max: 79, points: 8 },
      { grade: "B+", min: 60, max: 69, points: 7 },
      { grade: "B", min: 50, max: 59, points: 6 },
      { grade: "F", min: 0, max: 49, points: 0 },
    ],
    certificateTemplates: {
      BONAFIDE: "Certified that {{studentName}} (PRN {{admissionNo}}) is enrolled in {{unitName}} ({{sectionName}}) during {{academicYear}}.",
      TRANSFER: "Official Migration & Transfer Certificate for {{studentName}}.",
      LEAVING: "College Leaving Certificate for {{studentName}}.",
      CHARACTER: "Character & Conduct Certificate for {{studentName}}.",
    },
  });

  execute(
    db,
    `INSERT INTO institutions (id, slug, name, short_code, institution_type, academic_mode, status, deployment_type, logo_text, primary_color, accent_color, custom_domain, city, state, address, website, principal_name, academic_year, institution_code, contact_email, contact_phone, account_manager, setup_completed, enabled_modules_json, config_json, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      "inst_aurelia", "aurelia-tech", "Aurelia Institute of Technology", "AIT",
      "ENGINEERING_COLLEGE", "COLLEGE", "ACTIVE", "HYBRID", "AT", "#1E3A5F", "#B45309",
      "erp.aurelia.edu.in", "Bengaluru", "Karnataka",
      "Survey 42, Electronic City Phase II, Bengaluru 560100",
      "https://aurelia.edu.in", "Dr. S. Subramanian", "2026-27 (Even Sem)", "CF-AIT-2026",
      "registrar@aurelia.edu.in", "+91 80 4120 8890", "Rohan Deshmukh", 1, schoolModules, collegeConfig, now, now,
    ],
  );

  // 3. Greenwood Institutional Users & Memberships (All 8 Portals + 8 Office Workspaces)
  const gwUsers: Array<{
    id: string; name: string; email: string; portalRole: string;
    officeWorkspace: string; dept: string; designation: string; empCode: string;
  }> = [
    { id: "usr_gw_admin", name: "Siddharth Kulkarni", email: "admin@greenwood.edu.in", portalRole: "INSTITUTION_ADMIN", officeWorkspace: "NONE", dept: "IT & Systems", designation: "System Administrator", empCode: "GW-IT-01" },
    { id: "usr_gw_principal", name: "Dr. Kavita Iyer", email: "principal@greenwood.edu.in", portalRole: "PRINCIPAL", officeWorkspace: "NONE", dept: "Academic Leadership", designation: "Principal", empCode: "GW-LDR-01" },
    { id: "usr_gw_vp", name: "Rajeshwar Nair", email: "vp@greenwood.edu.in", portalRole: "VICE_PRINCIPAL", officeWorkspace: "NONE", dept: "Academic Leadership", designation: "Vice Principal", empCode: "GW-LDR-02" },
    { id: "usr_gw_hod", name: "Prof. Meenakshi Joshi", email: "hod.science@greenwood.edu.in", portalRole: "HOD", officeWorkspace: "NONE", dept: "Science", designation: "Head of Science", empCode: "GW-FAC-04" },
    { id: "usr_gw_teacher", name: "Ananya Deshpande", email: "teacher.ananya@greenwood.edu.in", portalRole: "TEACHER", officeWorkspace: "NONE", dept: "Science & Math", designation: "Senior Teacher", empCode: "GW-FAC-11" },
    { id: "usr_gw_off_adm", name: "Pooja Sawant", email: "admission@greenwood.edu.in", portalRole: "OFFICE", officeWorkspace: "ADMISSION_CLERK", dept: "Admissions", designation: "Admission Clerk", empCode: "GW-OFF-01" },
    { id: "usr_gw_off_acc", name: "Mahesh Gokhale", email: "accountant@greenwood.edu.in", portalRole: "OFFICE", officeWorkspace: "ACCOUNTANT", dept: "Accounts", designation: "Senior Accountant", empCode: "GW-OFF-02" },
    { id: "usr_gw_off_exm", name: "Nikhil Bhosale", email: "examclerk@greenwood.edu.in", portalRole: "OFFICE", officeWorkspace: "EXAM_CLERK", dept: "Examinations", designation: "Examination Clerk", empCode: "GW-OFF-03" },
    { id: "usr_gw_off_reg", name: "Shraddha Patwardhan", email: "registrar@greenwood.edu.in", portalRole: "OFFICE", officeWorkspace: "REGISTRAR", dept: "Registrar Desk", designation: "Assistant Registrar", empCode: "GW-OFF-04" },
    { id: "usr_gw_off_sup", name: "Prakash Chavan", email: "superintendent@greenwood.edu.in", portalRole: "OFFICE", officeWorkspace: "SUPERINTENDENT", dept: "Administration", designation: "Office Superintendent", empCode: "GW-OFF-05" },
    { id: "usr_gw_off_trn", name: "Suresh Shinde", email: "transport@greenwood.edu.in", portalRole: "OFFICE", officeWorkspace: "TRANSPORT_MANAGER", dept: "Fleet Operations", designation: "Transport Manager", empCode: "GW-OFF-06" },
    { id: "usr_gw_off_lib", name: "Nandini Kulkarni", email: "librarian@greenwood.edu.in", portalRole: "OFFICE", officeWorkspace: "LIBRARIAN", dept: "Library", designation: "Chief Librarian", empCode: "GW-OFF-07" },
    { id: "usr_gw_off_inv", name: "Deepak More", email: "inventory@greenwood.edu.in", portalRole: "OFFICE", officeWorkspace: "INVENTORY_OFFICER", dept: "Labs & Assets", designation: "Inventory Officer", empCode: "GW-OFF-08" },
    { id: "usr_gw_mgmt", name: "Arvind Bhatia", email: "trustee@greenwood.edu.in", portalRole: "MANAGEMENT", officeWorkspace: "NONE", dept: "Board of Trustees", designation: "Managing Trustee", empCode: "GW-MGT-01" },
    { id: "usr_gw_hr", name: "Sunita Rao", email: "hr@greenwood.edu.in", portalRole: "HR_MANAGER", officeWorkspace: "NONE", dept: "Human Resources", designation: "HR Manager", empCode: "GW-HR-01" },
    { id: "usr_gw_student", name: "Aarav Mehta", email: "student.aarav@greenwood.edu.in", portalRole: "STUDENT", officeWorkspace: "NONE", dept: "Grade 10-A", designation: "Student", empCode: "" },
    { id: "usr_gw_parent", name: "Meera Mehta", email: "parent.meera@greenwood.edu.in", portalRole: "PARENT", officeWorkspace: "NONE", dept: "Guardian", designation: "Verified Parent", empCode: "" },
  ];

  for (let idx = 0; idx < gwUsers.length; idx++) {
    const u = gwUsers[idx];
    const loginId = `202610${String(idx + 1).padStart(4, "0")}`;
    createUser(u.id, u.name, u.email, "INSTITUTION_USER", "inst_greenwood", campusHash, 0, loginId, "+91 98220 00100");
    execute(
      db,
      `INSERT INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, can_publish_results, status)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [
        `mem_${u.id}`, "inst_greenwood", u.id, u.portalRole, u.officeWorkspace,
        u.dept, u.designation, u.empCode, u.portalRole === "PRINCIPAL" ? 1 : 0, "ACTIVE",
      ],
    );
  }

  // Aurelia College Users
  const aitUsers = [
    { id: "usr_ait_admin", name: "Vikram Menon", email: "admin@aurelia.edu.in", portalRole: "INSTITUTION_ADMIN", dept: "IT Infrastructure", designation: "System Admin", empCode: "AIT-IT-01" },
    { id: "usr_ait_principal", name: "Dr. S. Subramanian", email: "principal@aurelia.edu.in", portalRole: "PRINCIPAL", dept: "Directorate", designation: "Principal & Director", empCode: "AIT-DIR-01" },
    { id: "usr_ait_faculty", name: "Dr. Aditi Rao", email: "faculty@aurelia.edu.in", portalRole: "TEACHER", dept: "Computer Science", designation: "Associate Professor", empCode: "AIT-CSE-08" },
    { id: "usr_ait_student", name: "Rohan Hegde", email: "student.rohan@aurelia.edu.in", portalRole: "STUDENT", dept: "B.Tech CSE Sem 4", designation: "Student", empCode: "" },
  ];
  for (let idx = 0; idx < aitUsers.length; idx++) {
    const u = aitUsers[idx];
    const loginId = `202620${String(idx + 1).padStart(4, "0")}`;
    createUser(u.id, u.name, u.email, "INSTITUTION_USER", "inst_aurelia", campusHash, 0, loginId, "+91 99001 00200");
    execute(
      db,
      `INSERT INTO institution_memberships (id, institution_id, user_id, portal_role, office_workspace, department_name, designation, employee_code, can_publish_results, status)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [`mem_${u.id}`, "inst_aurelia", u.id, u.portalRole, "NONE", u.dept, u.designation, u.empCode, u.portalRole === "PRINCIPAL" ? 1 : 0, "ACTIVE"],
    );
  }

  // 4. Academic Hierarchy (Greenwood School + Aurelia College)
  execute(db, `INSERT INTO academic_years (id, institution_id, name, is_current, start_date, end_date) VALUES ('ay_gw_2627', 'inst_greenwood', '2026-27', 1, '2026-06-01', '2027-04-30')`);
  execute(db, `INSERT INTO academic_years (id, institution_id, name, is_current, start_date, end_date) VALUES ('ay_ait_2627', 'inst_aurelia', '2026-27 (Even Sem)', 1, '2026-07-15', '2027-05-15')`);

  execute(db, `INSERT INTO academic_units (id, institution_id, name, kind, department_name, sort_order) VALUES ('unit_gw_10', 'inst_greenwood', 'Standard 10', 'STANDARD', 'Secondary', 10)`);
  execute(db, `INSERT INTO academic_units (id, institution_id, name, kind, department_name, sort_order) VALUES ('unit_gw_9', 'inst_greenwood', 'Standard 9', 'STANDARD', 'Secondary', 9)`);
  execute(db, `INSERT INTO academic_units (id, institution_id, name, kind, department_name, sort_order) VALUES ('unit_ait_cse', 'inst_aurelia', 'B.Tech Computer Science', 'COURSE', 'Computer Science & Engineering', 1)`);

  execute(db, `INSERT INTO section_batches (id, institution_id, academic_unit_id, name, semester_label, class_lead_user_id) VALUES ('sec_gw_10a', 'inst_greenwood', 'unit_gw_10', 'Division A', '', 'usr_gw_teacher')`);
  execute(db, `INSERT INTO section_batches (id, institution_id, academic_unit_id, name, semester_label, class_lead_user_id) VALUES ('sec_gw_10b', 'inst_greenwood', 'unit_gw_10', 'Division B', '', 'usr_gw_hod')`);
  execute(db, `INSERT INTO section_batches (id, institution_id, academic_unit_id, name, semester_label, class_lead_user_id) VALUES ('sec_gw_9a', 'inst_greenwood', 'unit_gw_9', 'Division A', '', 'usr_gw_teacher')`);
  execute(db, `INSERT INTO section_batches (id, institution_id, academic_unit_id, name, semester_label, class_lead_user_id) VALUES ('sec_ait_cse4a', 'inst_aurelia', 'unit_ait_cse', 'Batch B1', 'Semester 4', 'usr_ait_faculty')`);

  const subjects = [
    ["sub_gw_math", "inst_greenwood", "unit_gw_10", "MATH-10", "Mathematics", 100, 35, 5],
    ["sub_gw_sci", "inst_greenwood", "unit_gw_10", "SCI-10", "Integrated Science", 100, 35, 5],
    ["sub_gw_eng", "inst_greenwood", "unit_gw_10", "ENG-10", "English Literature", 100, 35, 4],
    ["sub_gw_cs", "inst_greenwood", "unit_gw_10", "CS-10", "Computer Applications", 100, 35, 4],
    ["sub_ait_os", "inst_aurelia", "unit_ait_cse", "CS401", "Operating Systems", 100, 40, 4],
    ["sub_ait_dbms", "inst_aurelia", "unit_ait_cse", "CS402", "Database Management Systems", 100, 40, 4],
  ];
  for (const s of subjects) {
    execute(db, `INSERT INTO subjects (id, institution_id, academic_unit_id, code, name, max_marks, pass_marks, credits) VALUES (?,?,?,?,?,?,?,?)`, s);
  }

  execute(db, `INSERT INTO teacher_assignments (id, institution_id, teacher_user_id, section_batch_id, subject_id) VALUES ('ta_1', 'inst_greenwood', 'usr_gw_teacher', 'sec_gw_10a', 'sub_gw_math')`);
  execute(db, `INSERT INTO teacher_assignments (id, institution_id, teacher_user_id, section_batch_id, subject_id) VALUES ('ta_2', 'inst_greenwood', 'usr_gw_teacher', 'sec_gw_10a', 'sub_gw_sci')`);
  execute(db, `INSERT INTO teacher_assignments (id, institution_id, teacher_user_id, section_batch_id, subject_id) VALUES ('ta_3', 'inst_aurelia', 'usr_ait_faculty', 'sec_ait_cse4a', 'sub_ait_os')`);

  // 5. Students, Guardian Links & Admissions
  const students = [
    ["stu_gw_1", "inst_greenwood", "usr_gw_student", "GW-2026-101", "Aarav Mehta", "student.aarav@greenwood.edu.in", "+91 98220 11220", "unit_gw_10", "sec_gw_10a", "101", "ACTIVE", "Mild seasonal asthma — inhaler in nurse bay", "XXXX-XXXX-4821", "2023-06-12", "2010-08-14", "Male", "B-14 Kothrud Enclave, Pune", "Meera Mehta", "+91 98220 11220", "parent.meera@greenwood.edu.in", "2026100016"],
    ["stu_gw_2", "inst_greenwood", null, "GW-2026-102", "Diya Nair", "diya.nair@greenwood.edu.in", "+91 98220 11221", "unit_gw_10", "sec_gw_10a", "102", "ACTIVE", "Peanut allergy noted on emergency card", "XXXX-XXXX-9104", "2023-06-12", "2010-04-22", "Female", "12 Prabhat Road, Pune", "Suresh Nair", "+91 98220 11221", "suresh.nair@example.in", "2026100102"],
    ["stu_gw_3", "inst_greenwood", null, "GW-2026-103", "Kabir Verma", "kabir.verma@greenwood.edu.in", "+91 98220 11222", "unit_gw_10", "sec_gw_10a", "103", "ACTIVE", "No medical flags", "XXXX-XXXX-7732", "2024-06-10", "2010-11-05", "Male", "A-7 Baner Link Road, Pune", "Ritu Verma", "+91 98220 11222", "ritu.verma@example.in", "2026100103"],
    ["stu_gw_4", "inst_greenwood", null, "GW-2026-104", "Ishita Rao", "ishita.rao@greenwood.edu.in", "+91 98220 11223", "unit_gw_10", "sec_gw_10b", "104", "ACTIVE", "No medical flags", "XXXX-XXXX-3318", "2024-06-10", "2010-02-19", "Female", "98 Senapati Bapat Road, Pune", "Nitin Rao", "+91 98220 11223", "nitin.rao@example.in", "2026100104"],
    ["stu_ait_1", "inst_aurelia", "usr_ait_student", "AIT-2025-CS014", "Rohan Hegde", "student.rohan@aurelia.edu.in", "+91 99001 44550", "unit_ait_cse", "sec_ait_cse4a", "4CS014", "ACTIVE", "No medical flags", "XXXX-XXXX-6601", "2025-08-01", "2006-05-03", "Male", "Electronic City Phase I, Bengaluru", "Vikas Hegde", "+91 99001 44550", "vikas.hegde@example.in", "2026200004"],
  ];
  for (const st of students) {
    execute(db, `INSERT INTO students (id, institution_id, user_id, admission_no, full_name, email, phone, academic_unit_id, section_batch_id, roll_no, status, medical_notes, gov_id_masked, admission_date, date_of_birth, gender, address, parent_name, parent_mobile, parent_email, login_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, st);
  }

  execute(db, `INSERT INTO timetable_slots (id, institution_id, section_batch_id, subject_id, teacher_user_id, day_of_week, start_time, end_time, room_label) VALUES ('tt_1', 'inst_greenwood', 'sec_gw_10a', 'sub_gw_math', 'usr_gw_teacher', 'Monday', '09:00 AM', '09:45 AM', 'Room 204')`);
  execute(db, `INSERT INTO timetable_slots (id, institution_id, section_batch_id, subject_id, teacher_user_id, day_of_week, start_time, end_time, room_label) VALUES ('tt_2', 'inst_greenwood', 'sec_gw_10a', 'sub_gw_sci', 'usr_gw_teacher', 'Tuesday', '10:00 AM', '10:45 AM', 'Science Lab 1')`);
  execute(db, `INSERT INTO timetable_slots (id, institution_id, section_batch_id, subject_id, teacher_user_id, day_of_week, start_time, end_time, room_label) VALUES ('tt_3', 'inst_aurelia', 'sec_ait_cse4a', 'sub_ait_os', 'usr_ait_faculty', 'Monday', '11:00 AM', '12:00 PM', 'CS-302')`);

  execute(db, `INSERT INTO study_materials (id, institution_id, section_batch_id, subject_id, teacher_user_id, title, topic_name, resource_url, summary, created_at) VALUES ('mat_1', 'inst_greenwood', 'sec_gw_10a', 'sub_gw_math', 'usr_gw_teacher', 'Quadratic Equations Revision Pack', 'Ch 4 Algebra', 'https://greenwood.edu.in/notes/math-ch4.pdf', 'Solved examples and board practice problems.', ?)`, [now]);
  execute(db, `INSERT INTO study_materials (id, institution_id, section_batch_id, subject_id, teacher_user_id, title, topic_name, resource_url, summary, created_at) VALUES ('mat_2', 'inst_aurelia', 'sec_ait_cse4a', 'sub_ait_os', 'usr_ait_faculty', 'Process Scheduling & Deadlocks Slides', 'Unit 2 Scheduling', 'https://aurelia.edu.in/cs401/unit2.pdf', 'CPU scheduling comparisons and Banker algorithm.', ?)`, [now]);

  execute(db, `INSERT INTO parent_messages (id, institution_id, student_id, sender_user_id, recipient_user_id, sender_role, subject, body, created_at) VALUES ('pm_1', 'inst_greenwood', 'stu_gw_1', 'usr_gw_teacher', 'usr_gw_parent', 'TEACHER', 'Mathematics Practice Progress', 'Aarav completed all discriminant exercises accurately this week.', ?)`, [now]);

  // Verified link for Aarav, Unverified link for Diya (to enforce & test verified guardian RBAC)
  execute(db, `INSERT INTO guardian_links (id, institution_id, parent_user_id, student_id, relationship, verified) VALUES ('gl_1', 'inst_greenwood', 'usr_gw_parent', 'stu_gw_1', 'Mother', 1)`);
  execute(db, `INSERT INTO guardian_links (id, institution_id, parent_user_id, student_id, relationship, verified) VALUES ('gl_2', 'inst_greenwood', 'usr_gw_parent', 'stu_gw_2', 'Local Guardian (Pending)', 0)`);

  execute(
    db,
    `INSERT INTO admissions (id, institution_id, application_code, applicant_name, email, phone, target_unit_name, previous_school, merit_score, documents_json, status, created_at)
     VALUES ('adm_gw_1', 'inst_greenwood', 'GW-ADM-2026-019', 'Tanvi Kulkarni', 'tanvi.k@example.in', '+91 98230 77881', 'Standard 9', 'St. Xavier High School', 92.4, '["Birth Certificate","Previous Marksheet"]', 'VERIFIED', ?)`,
    [now],
  );
  execute(
    db,
    `INSERT INTO admissions (id, institution_id, application_code, applicant_name, email, phone, target_unit_name, previous_school, merit_score, documents_json, status, created_at)
     VALUES ('adm_gw_2', 'inst_greenwood', 'GW-ADM-2026-020', 'Vivaan Joshi', 'vivaan.j@example.in', '+91 98230 77889', 'Standard 10', 'Modern Academy', 88.0, '["Report Card"]', 'SUBMITTED', ?)`,
    [now],
  );

  // 6. Attendance, Corrections, Syllabus, Homework & Exams
  const attRows = [
    ["att_1", "inst_greenwood", "stu_gw_1", "sec_gw_10a", "sub_gw_math", "2026-12-05", "PRESENT", "RFID", "usr_gw_teacher", 0],
    ["att_2", "inst_greenwood", "stu_gw_2", "sec_gw_10a", "sub_gw_math", "2026-12-05", "PRESENT", "FACE", "usr_gw_teacher", 0],
    ["att_3", "inst_greenwood", "stu_gw_3", "sec_gw_10a", "sub_gw_math", "2026-12-05", "ABSENT", "MANUAL", "usr_gw_teacher", 0],
    ["att_4", "inst_greenwood", "stu_gw_1", "sec_gw_10a", "sub_gw_math", "2026-12-06", "LATE", "RFID", "usr_gw_teacher", 0],
    ["att_5", "inst_greenwood", "stu_gw_1", "sec_gw_10a", "sub_gw_sci", "2026-12-06", "PRESENT", "MANUAL", "usr_gw_teacher", 0],
    ["att_6", "inst_aurelia", "stu_ait_1", "sec_ait_cse4a", "sub_ait_os", "2026-12-06", "PRESENT", "RFID", "usr_ait_faculty", 0],
  ];
  for (const a of attRows) {
    execute(db, `INSERT INTO attendance_records (id, institution_id, student_id, section_batch_id, subject_id, attendance_date, status, capture_method, marked_by_user_id, locked, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`, [...a, now]);
  }

  execute(
    db,
    `INSERT INTO attendance_corrections (id, institution_id, attendance_record_id, requested_by_user_id, requested_status, reason, status, created_at)
     VALUES ('ac_1', 'inst_greenwood', 'att_4', 'usr_gw_student', 'PRESENT', 'Bus arrived 4 mins after gate bell due to road diversion', 'PENDING', ?)`,
    [now],
  );

  execute(db, `INSERT INTO syllabus_topics (id, institution_id, subject_id, chapter_name, topic_title, completed, completed_by_user_id, updated_at) VALUES ('syl_1', 'inst_greenwood', 'sub_gw_math', 'Ch 4: Quadratic Equations', 'Factorization & Discriminant Analysis', 1, 'usr_gw_teacher', ?)`, [now]);
  execute(db, `INSERT INTO syllabus_topics (id, institution_id, subject_id, chapter_name, topic_title, completed, completed_by_user_id, updated_at) VALUES ('syl_2', 'inst_greenwood', 'sub_gw_math', 'Ch 5: Arithmetic Progressions', 'Nth Term & Sum of Series', 0, null, ?)`, [now]);
  execute(db, `INSERT INTO syllabus_topics (id, institution_id, subject_id, chapter_name, topic_title, completed, completed_by_user_id, updated_at) VALUES ('syl_3', 'inst_greenwood', 'sub_gw_sci', 'Ch 6: Chemical Reactions', 'Balancing Redox Equations', 1, 'usr_gw_teacher', ?)`, [now]);

  execute(db, `INSERT INTO homework (id, institution_id, section_batch_id, subject_id, teacher_user_id, title, description, due_date, created_at) VALUES ('hw_1', 'inst_greenwood', 'sec_gw_10a', 'sub_gw_math', 'usr_gw_teacher', 'Quadratic Word Problems Worksheet 4', 'Solve questions 1-12 showing full discriminant verification.', '2026-12-10', ?)`, [now]);
  execute(db, `INSERT INTO homework (id, institution_id, section_batch_id, subject_id, teacher_user_id, title, description, due_date, created_at) VALUES ('hw_2', 'inst_greenwood', 'sec_gw_10a', 'sub_gw_sci', 'usr_gw_teacher', 'Lab Record: Acid-Base Titration', 'Submit observation table and pH curve summary.', '2026-12-12', ?)`, [now]);

  execute(db, `INSERT INTO examinations (id, institution_id, title, exam_type, academic_year_id, exam_date, status, published_at) VALUES ('ex_gw_term1', 'inst_greenwood', 'Term 1 Mid-Year Assessment', 'TERM', 'ay_gw_2627', '2026-11-18', 'MARKS_ENTRY', NULL)`);
  execute(db, `INSERT INTO examinations (id, institution_id, title, exam_type, academic_year_id, exam_date, status, published_at) VALUES ('ex_ait_sem4', 'inst_aurelia', 'Semester 4 End-Term Examination', 'SEMESTER', 'ay_ait_2627', '2026-11-22', 'PUBLISHED', ?)`, [now]);

  execute(db, `INSERT INTO exam_marks (id, institution_id, examination_id, student_id, subject_id, internal_marks, practical_marks, theory_marks, total_marks, grade_letter, entered_by_user_id, approved) VALUES ('em_1', 'inst_greenwood', 'ex_gw_term1', 'stu_gw_1', 'sub_gw_math', 18, 0, 74, 92, 'A+', 'usr_gw_teacher', 0)`);
  execute(db, `INSERT INTO exam_marks (id, institution_id, examination_id, student_id, subject_id, internal_marks, practical_marks, theory_marks, total_marks, grade_letter, entered_by_user_id, approved) VALUES ('em_2', 'inst_greenwood', 'ex_gw_term1', 'stu_gw_1', 'sub_gw_sci', 17, 19, 51, 87, 'A', 'usr_gw_teacher', 0)`);
  execute(db, `INSERT INTO exam_marks (id, institution_id, examination_id, student_id, subject_id, internal_marks, practical_marks, theory_marks, total_marks, grade_letter, entered_by_user_id, approved) VALUES ('em_3', 'inst_aurelia', 'ex_ait_sem4', 'stu_ait_1', 'sub_ait_os', 26, 22, 43, 91, 'O', 'usr_ait_faculty', 1)`);

  // 7. Fees, Ledgers & Transactions
  execute(db, `INSERT INTO fee_structures (id, institution_id, title, academic_unit_id, category, amount, due_date, installment_label) VALUES ('fs_gw_t2', 'inst_greenwood', 'Grade 10 Tuition & Lab Fee (Term 2)', 'unit_gw_10', 'TUITION', 28500, '2026-12-20', 'Term 2')`);
  execute(db, `INSERT INTO fee_structures (id, institution_id, title, academic_unit_id, category, amount, due_date, installment_label) VALUES ('fs_gw_bus', 'inst_greenwood', 'School Bus Route 04 (Quarterly)', 'unit_gw_10', 'TRANSPORT', 6400, '2026-12-20', 'Q3')`);
  execute(db, `INSERT INTO fee_structures (id, institution_id, title, academic_unit_id, category, amount, due_date, installment_label) VALUES ('fs_ait_sem4', 'inst_aurelia', 'B.Tech CSE Semester 4 Tuition & Lab', 'unit_ait_cse', 'TUITION', 64000, '2026-12-28', 'Sem 4')`);

  execute(db, `INSERT INTO fee_ledger (id, institution_id, student_id, fee_structure_id, amount_due, concession_amount, amount_paid, status) VALUES ('fl_1', 'inst_greenwood', 'stu_gw_1', 'fs_gw_t2', 28500, 0, 15000, 'PARTIAL')`);
  execute(db, `INSERT INTO fee_ledger (id, institution_id, student_id, fee_structure_id, amount_due, concession_amount, amount_paid, status) VALUES ('fl_2', 'inst_greenwood', 'stu_gw_1', 'fs_gw_bus', 6400, 0, 6400, 'PAID')`);
  execute(db, `INSERT INTO fee_ledger (id, institution_id, student_id, fee_structure_id, amount_due, concession_amount, amount_paid, status) VALUES ('fl_3', 'inst_greenwood', 'stu_gw_2', 'fs_gw_t2', 28500, 2500, 26000, 'PAID')`);
  execute(db, `INSERT INTO fee_ledger (id, institution_id, student_id, fee_structure_id, amount_due, concession_amount, amount_paid, status) VALUES ('fl_4', 'inst_greenwood', 'stu_gw_3', 'fs_gw_t2', 28500, 0, 0, 'PENDING')`);

  execute(db, `INSERT INTO fee_transactions (id, institution_id, fee_ledger_id, student_id, receipt_no, amount, mode, reference, collected_by_user_id, created_at) VALUES ('ft_1', 'inst_greenwood', 'fl_1', 'stu_gw_1', 'GW-RCPT-2026-0812', 15000, 'UPI', 'UPI-634991820', 'usr_gw_off_acc', ?)`, [now]);
  execute(db, `INSERT INTO fee_transactions (id, institution_id, fee_ledger_id, student_id, receipt_no, amount, mode, reference, collected_by_user_id, created_at) VALUES ('ft_2', 'inst_greenwood', 'fl_2', 'stu_gw_1', 'GW-RCPT-2026-0815', 6400, 'ONLINE', 'PAY-99401283', 'usr_gw_parent', ?)`, [now]);

  // 8. Leave, Certificates, PTM, Notices, Transport, Library, Inventory, Visitors, Payroll, Grievances
  execute(db, `INSERT INTO leave_requests (id, institution_id, applicant_user_id, applicant_type, student_id, leave_type, from_date, to_date, reason, attachment_name, status, created_at) VALUES ('lv_1', 'inst_greenwood', 'usr_gw_student', 'STUDENT', 'stu_gw_1', 'MEDICAL', '2026-12-08', '2026-12-09', 'Dental extraction procedure', 'dental_note_aarav.pdf', 'PENDING', ?)`, [now]);
  execute(db, `INSERT INTO leave_requests (id, institution_id, applicant_user_id, applicant_type, student_id, leave_type, from_date, to_date, reason, attachment_name, status, created_at) VALUES ('lv_2', 'inst_greenwood', 'usr_gw_teacher', 'STAFF', NULL, 'CASUAL', '2026-12-14', '2026-12-14', 'Family function outstation', '', 'PENDING', ?)`, [now]);

  execute(db, `INSERT INTO certificate_requests (id, institution_id, student_id, cert_type, purpose, status, certificate_no, created_at) VALUES ('cert_1', 'inst_greenwood', 'stu_gw_1', 'BONAFIDE', 'Passport renewal verification', 'REQUESTED', '', ?)`, [now]);

  execute(db, `INSERT INTO ptm_slots (id, institution_id, teacher_user_id, slot_date, time_range, mode, agenda, booked_by_parent_id, student_id, status) VALUES ('ptm_1', 'inst_greenwood', 'usr_gw_teacher', '2026-12-13', '10:00 AM - 10:20 AM', 'OFFLINE', 'Term 1 Mathematics & Science Readiness', 'usr_gw_parent', 'stu_gw_1', 'BOOKED')`);
  execute(db, `INSERT INTO ptm_slots (id, institution_id, teacher_user_id, slot_date, time_range, mode, agenda, booked_by_parent_id, student_id, status) VALUES ('ptm_2', 'inst_greenwood', 'usr_gw_teacher', '2026-12-13', '10:30 AM - 10:50 AM', 'ONLINE', 'Term 1 Academic Progress Review', NULL, NULL, 'OPEN')`);

  execute(db, `INSERT INTO notices (id, institution_id, title, body, category, audience, published_by_user_id, approved_by_user_id, status, created_at) VALUES ('not_1', 'inst_greenwood', 'Winter Science Exhibition & PTM Schedule', 'Parents are invited to visit the Science Wing from 9:30 AM before scheduled PTM slots on Dec 13.', 'CIRCULAR', 'ALL', 'usr_gw_off_sup', 'usr_gw_principal', 'APPROVED', ?)`, [now]);
  execute(db, `INSERT INTO notices (id, institution_id, title, body, category, audience, published_by_user_id, approved_by_user_id, status, created_at) VALUES ('not_2', 'inst_greenwood', 'Pending Term 2 Fee Installment Window', 'Please clear Term 2 installments on or before Dec 20 via the Parent Portal.', 'NOTICE', 'PARENTS', 'usr_gw_off_acc', 'usr_gw_principal', 'APPROVED', ?)`, [now]);
  execute(db, `INSERT INTO notices (id, institution_id, title, body, category, audience, published_by_user_id, approved_by_user_id, status, created_at) VALUES ('not_3', 'inst_aurelia', 'Semester 4 Grade Cards Published', 'Students may download verified grade cards and CGPA transcripts from the Examinations tab.', 'CIRCULAR', 'ALL', 'usr_ait_principal', 'usr_ait_principal', 'APPROVED', ?)`, [now]);

  execute(db, `INSERT INTO transport_routes (id, institution_id, route_name, vehicle_no, driver_name, driver_phone, attendant_name, stops_json, pickup_time, drop_time, fee_amount, gps_status) VALUES ('tr_1', 'inst_greenwood', 'Route 04 - Kothrud & Paud Corridor', 'MH-12-SF-4092', 'Ramesh Yadav', '+91 98229 45011', 'Sunita Pawar', '["Kothrud Depot","MIT Corner","Vanaz","Greenwood Campus"]', '07:15 AM', '03:15 PM', 6400, 'ON_ROUTE')`);
  execute(db, `INSERT INTO library_books (id, institution_id, isbn, title, author, category, total_copies, available_copies, barcode) VALUES ('bk_1', 'inst_greenwood', '978-0-14-345123-1', 'Concepts of Physics Vol. 1', 'H.C. Verma', 'Science', 14, 11, 'LIB-GW-0101')`);
  execute(db, `INSERT INTO library_books (id, institution_id, isbn, title, author, category, total_copies, available_copies, barcode) VALUES ('bk_2', 'inst_greenwood', '978-0-19-807452-2', 'Higher Algebra', 'Hall & Knight', 'Mathematics', 10, 9, 'LIB-GW-0108')`);
  execute(db, `INSERT INTO library_issues (id, institution_id, book_id, borrower_user_id, issued_at, due_at, returned_at, status) VALUES ('li_1', 'inst_greenwood', 'bk_1', 'usr_gw_student', '2026-12-01', '2026-12-15', NULL, 'ISSUED')`);

  execute(db, `INSERT INTO inventory_assets (id, institution_id, asset_code, name, category, location, quantity, condition, assigned_to) VALUES ('ast_1', 'inst_greenwood', 'LAB-PHY-019', 'Digital Oscilloscope 50MHz', 'Physics Lab', 'Lab Block 2', 12, 'GOOD', 'Science Dept')`);
  execute(db, `INSERT INTO visitor_passes (id, institution_id, visitor_name, phone, purpose, host_name, pass_code, visit_date, status) VALUES ('vp_1', 'inst_greenwood', 'Rakesh Tiwari', '+91 98234 55112', 'Parent Admission Tour', 'Pooja Sawant', 'QR-GW-2607', '2026-12-07', 'APPROVED')`);

  execute(db, `INSERT INTO hr_payroll (id, institution_id, user_id, month_label, basic_salary, allowances, deductions, net_pay, status, bank_last4) VALUES ('pay_1', 'inst_greenwood', 'usr_gw_teacher', 'November 2026', 48000, 12000, 4200, 55800, 'PAID', '8841')`);
  execute(db, `INSERT INTO hr_payroll (id, institution_id, user_id, month_label, basic_salary, allowances, deductions, net_pay, status, bank_last4) VALUES ('pay_2', 'inst_greenwood', 'usr_gw_hod', 'November 2026', 64000, 16000, 6500, 73500, 'PAID', '1920')`);
  execute(db, `INSERT INTO grievances (id, institution_id, submitted_by_user_id, category, subject, description, status, assigned_to_role, resolution_note, created_at) VALUES ('grv_1', 'inst_greenwood', 'usr_gw_parent', 'TRANSPORT', 'Morning Bus Stop Timing Consistency', 'Bus arrived 6 minutes early on Tuesday before regular pickup window.', 'OPEN', 'TRANSPORT_MANAGER', '', ?)`, [now]);

  // 9. Central Automation Rules (9 Standard Automations)
  const rules = [
    ["ar_1", "inst_greenwood", "ABSENTEE_ALERT", "Daily Absentee Parent Notification", "OFFICE", "WHATSAPP", 1, "0 10 * * 1-6", '{"delayMinutes":15}'],
    ["ar_2", "inst_greenwood", "FEE_REMINDER", "Fee Installment Due Reminders", "ACCOUNTANT", "EMAIL", 1, "0 9 * * 1", '{"daysBeforeDue":[7,2]}'],
    ["ar_3", "inst_greenwood", "PTM_NOTIFICATION", "PTM Slot Confirmation & Reminder", "TEACHER", "SMS", 1, "", '{"remindHoursBefore":24}'],
    ["ar_4", "inst_greenwood", "RESULT_PUBLICATION", "Exam Result Published Broadcast", "PRINCIPAL", "EMAIL", 1, "", '{"attachSummary":true}'],
    ["ar_5", "inst_greenwood", "HOLIDAY_BROADCAST", "Holiday & Emergency Circular Alert", "PRINCIPAL", "PUSH", 1, "", '{"channels":["PUSH","SMS"]}'],
    ["ar_6", "inst_greenwood", "LEAVE_APPROVAL", "Leave Application Status Alerts", "HR_MANAGER", "EMAIL", 1, "", '{}'],
    ["ar_7", "inst_greenwood", "CERTIFICATE_GEN", "Certificate Dispatch Notification", "REGISTRAR", "EMAIL", 1, "", '{}'],
    ["ar_8", "inst_greenwood", "BACKUP_SCHEDULE", "Nightly Encrypted Database Backup", "INSTITUTION_ADMIN", "EMAIL", 1, "0 2 * * *", '{"retentionDays":30}'],
    ["ar_9", "inst_greenwood", "TIMETABLE_SUB", "Substitute Teacher Assignment Alert", "COORDINATOR", "PUSH", 1, "", '{}'],
  ];
  for (const r of rules) {
    execute(db, `INSERT INTO automation_rules (id, institution_id, event_key, title, owner_role, channel, enabled, schedule_cron, config_json) VALUES (?,?,?,?,?,?,?,?,?)`, r);
  }
  execute(db, `INSERT INTO automation_logs (id, institution_id, rule_id, event_key, dedup_key, recipient_summary, channel, status, payload_json, created_at) VALUES ('al_1', 'inst_greenwood', 'ar_1', 'ABSENTEE_ALERT', 'ABSENT:stu_gw_3:2026-12-05', 'Guardian of Kabir Verma', 'WHATSAPP', 'SENT', '{"date":"2026-12-05","mode":"sandbox"}', ?)`, [now]);

  // 10. Commercial Pipeline Data: Pricing, Requests, Proposals, Subscriptions, Licenses, Releases, Onboarding, Tickets, CMS
  const plans = [
    ["plan_starter", "starter", "Starter", "Small Schools (up to 500 students)", 7999, 79990, 95000, 15000, 500, 60, 50, "Email & Ticket SLA (24h)", '["student","academics","attendance","fees","documents"]', '["Student & Parent Portal","Faculty Portal","Office Core","Daily Attendance & Notices","Fee Ledgers & Receipts","Cloud Subdomain"]', 0, 1, 1],
    ["plan_pro", "professional", "Professional", "Growing Schools & Junior Colleges", 15999, 159990, 185000, 25000, 2000, 200, 200, "Priority SLA (8h) + Onboarding", '["student","academics","attendance","exams","fees","documents","automation","library"]', '["All 8 Role Portals","School & College Mode","Examinations & Report Cards","Central Automation Engine","RFID / Biometric Ready","Excel/CSV Bulk Migration"]', 1, 1, 2],
    ["plan_ent", "enterprise", "Enterprise", "Large Institutions & Engineering Colleges", 29999, 299990, 340000, 45000, 8000, 800, 1000, "Dedicated Success Manager (4h SLA)", schoolModules, '["All 12 ERP Modules","HR & Payroll Suite","Transport GPS & Fleet","AI & Institutional Analytics","WhatsApp Business & UPI Connectors","Hybrid / Dedicated Deployment Option"]', 0, 1, 3],
    ["plan_custom", "custom", "Custom / Trust", "Multi-Campus Trusts & Universities", 0, 0, 0, 0, 25000, 2500, 5000, "24/7 Dedicated Engineering SLA", schoolModules, '["Multi-Institution Consolidation","Custom Self-Hosted / Air-Gapped Installer","Custom RBAC & ERP Workflows","Custom Domain & White-Label","Dedicated Database & Migration Team"]', 0, 1, 4],
  ];
  for (const p of plans) {
    execute(db, `INSERT INTO pricing_plans (id, slug, name, target_customer, monthly_price, annual_price, self_hosted_price, setup_fee, student_limit, staff_limit, storage_gb, support_sla, included_modules_json, features_json, is_featured, is_active, sort_order, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [...p, now]);
  }

  // Requests (CF-REQ-2026-001 -> Approved with sent proposal for Dr. Sanjay Deshpande)
  execute(
    db,
    `INSERT INTO institution_requests (id, request_code, applicant_user_id, institution_name, institution_type, contact_person, official_email, contact_number, city, state, student_range, staff_range, current_system, required_modules_json, deployment_preference, additional_requirements, status, assigned_manager, internal_notes, info_prompt, applicant_reply, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      "req_1", "CF-REQ-2026-001", "usr_cust_nalanda", "Nalanda Junior & Degree College", "COLLEGE",
      "Dr. Sanjay Deshpande", "director@nalanda-academy.edu.in", "+91 98201 44110", "Nashik", "Maharashtra",
      "1,500 - 3,000", "120 - 250", "Excel + Tally",
      '["student","academics","attendance","exams","fees","hr","automation"]',
      "CLOUD", "Need both Junior College and Degree College semester credit workflows with CSV migration.",
      "APPROVED", "Ananya Sharma", "Verified AICTE & state board recognition. Approved for Professional/Enterprise bundle.", "", "", now, now,
    ],
  );
  execute(
    db,
    `INSERT INTO institution_requests (id, request_code, applicant_user_id, institution_name, institution_type, contact_person, official_email, contact_number, city, state, student_range, staff_range, current_system, required_modules_json, deployment_preference, additional_requirements, status, assigned_manager, internal_notes, info_prompt, applicant_reply, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      "req_2", "CF-REQ-2026-002", null, "Horizon Valley International School", "SCHOOL",
      "Meenal Kapoor", "admin@horizonvalley.org", "+91 98111 22990", "Gurugram", "Haryana",
      "500 - 1,500", "60 - 120", "Manual Registers",
      '["student","attendance","fees","transport","documents"]',
      "CLOUD", "RFID gate integration and bus route tracking for 18 buses.",
      "NEW", "Ananya Sharma", "", "", "", now, now,
    ],
  );
  execute(
    db,
    `INSERT INTO institution_requests (id, request_code, applicant_user_id, institution_name, institution_type, contact_person, official_email, contact_number, city, state, student_range, staff_range, current_system, required_modules_json, deployment_preference, additional_requirements, status, assigned_manager, internal_notes, info_prompt, applicant_reply, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      "req_3", "CF-REQ-2026-003", null, "Bharati Engineering Campus", "ENGINEERING_COLLEGE",
      "Prof. Arvind Kulkarni", "dean.it@bharati.edu.in", "+91 97650 33102", "Kolhapur", "Maharashtra",
      "3,000+", "250+", "Legacy Desktop ERP",
      '["student","academics","exams","fees","hr","ai_analytics"]',
      "SELF_HOSTED", "Require self-hosted Docker deployment inside campus intranet.",
      "UNDER_EVALUATION", "Rohan Deshmukh", "Reviewing campus server specs (16-core Linux VM).", "", "", now, now,
    ],
  );

  // Proposal for CF-REQ-2026-001
  execute(
    db,
    `INSERT INTO proposals (id, request_id, proposal_code, plan_slug, billing_cycle, deployment_type, selected_modules_json, base_amount, modules_amount, setup_fee, discount_amount, gst_rate, total_amount, valid_until, notes, customer_note, status, created_at, updated_at)
     VALUES ('prop_1', 'req_1', 'CF-PROP-2026-001', 'professional', 'ANNUAL', 'CLOUD', '["student","academics","attendance","exams","fees","hr","automation"]', 159990, 24000, 25000, 15000, 18, 228908, '2026-12-31', 'Includes CSV student/staff migration and 3 live staff training sessions.', '', 'SENT', ?, ?)`,
    [now, now],
  );

  // Subscriptions, Licenses, Releases, Deployments & Onboarding for Greenwood & Aurelia
  execute(db, `INSERT INTO subscriptions (id, institution_id, plan_slug, status, billing_cycle, renewal_date, student_limit, staff_limit, updated_at) VALUES ('sub_gw', 'inst_greenwood', 'enterprise', 'ACTIVE', 'ANNUAL', '2027-06-30', 3000, 300, ?)`, [now]);
  execute(db, `INSERT INTO subscriptions (id, institution_id, plan_slug, status, billing_cycle, renewal_date, student_limit, staff_limit, updated_at) VALUES ('sub_ait', 'inst_aurelia', 'enterprise', 'ACTIVE', 'ANNUAL', '2027-08-15', 5000, 450, ?)`, [now]);

  const gwLicKey = "CF-LIC-GPS-2026-9941";
  const aitLicKey = "CF-LIC-AIT-2026-7712";
  execute(
    db,
    `INSERT INTO licenses (id, license_key, institution_id, deployment_type, enabled_modules_json, student_limit, issued_at, expires_at, grace_ends_at, signature_hash, status)
     VALUES ('lic_gw', ?, 'inst_greenwood', 'CLOUD', ?, 3000, '2026-07-01T00:00:00.000Z', '2027-06-30T23:59:59.000Z', '2027-07-30T23:59:59.000Z', ?, 'ACTIVE')`,
    [gwLicKey, schoolModules, signLicensePayload(gwLicKey, "inst_greenwood", "CLOUD", "2027-06-30T23:59:59.000Z")],
  );
  execute(
    db,
    `INSERT INTO licenses (id, license_key, institution_id, deployment_type, enabled_modules_json, student_limit, issued_at, expires_at, grace_ends_at, signature_hash, status)
     VALUES ('lic_ait', ?, 'inst_aurelia', 'HYBRID', ?, 5000, '2026-08-15T00:00:00.000Z', '2027-08-15T23:59:59.000Z', '2027-09-14T23:59:59.000Z', ?, 'ACTIVE')`,
    [aitLicKey, schoolModules, signLicensePayload(aitLicKey, "inst_aurelia", "HYBRID", "2027-08-15T23:59:59.000Z")],
  );

  execute(db, `INSERT INTO software_releases (id, version, title, release_notes, security_patch, compatibility_notes, package_sha256, is_current, released_at) VALUES ('rel_240', '2.4.0', 'CampusFlow OS v2.4.0 — Dual Mode & No-Code Admin Studio', 'Adds 5-Minute Institutional Setup Wizard, 8 segmented Office workspaces, and deduplicated Automation Engine.', 1, 'Node 22/24 LTS, PostgreSQL 16+, Redis 7+', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 1, '2026-12-01')`);
  execute(db, `INSERT INTO software_releases (id, version, title, release_notes, security_patch, compatibility_notes, package_sha256, is_current, released_at) VALUES ('rel_232', '2.3.2', 'CampusFlow OS v2.3.2 — Security & Audit Hardening', 'Introduces Scoped Support Access Grants and strict guardian verification enforcement.', 1, 'Node 22/24 LTS, PostgreSQL 16+', '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4', 0, '2026-10-18')`);

  execute(db, `INSERT INTO deployment_jobs (id, institution_id, deployment_type, target_url, release_version, status, logs_json, created_at, updated_at) VALUES ('dep_gw', 'inst_greenwood', 'CLOUD', 'https://greenwood.campusflow.in', '2.4.0', 'ACTIVE', '["Tenant schema initialized","Initial Admin activated","Go-Live verified"]', ?, ?)`, [now, now]);
  execute(db, `INSERT INTO deployment_jobs (id, institution_id, deployment_type, target_url, release_version, status, logs_json, created_at, updated_at) VALUES ('dep_ait', 'inst_aurelia', 'HYBRID', 'https://erp.aurelia.edu.in', '2.4.0', 'ACTIVE', '["Hybrid node registered","License key bound","College mode configured"]', ?, ?)`, [now, now]);

  const onboardingSteps = [
    ["setup_identity", "Institution Identity & Branding Configured", 1],
    ["setup_hierarchy", "Academic Hierarchy (Standards/Courses & Subjects) Built", 1],
    ["import_records", "Student, Parent & Staff CSV Records Imported", 1],
    ["configure_fees", "Fee Structures & Receipt Templates Verified", 1],
    ["go_live", "Principal & Admin Go-Live Sign-Off", 1],
  ];
  for (let i = 0; i < onboardingSteps.length; i++) {
    const [key, title, completed] = onboardingSteps[i];
    execute(db, `INSERT INTO onboarding_checklists (id, institution_id, step_key, title, completed, notes, verified_by, sort_order, updated_at) VALUES (?,?,?,?,?,?,?,?,?)`, [`ob_gw_${i}`, "inst_greenwood", key, title, completed, "Verified during onboarding", "Ananya Sharma", i + 1, now]);
  }

  execute(
    db,
    `INSERT INTO support_tickets (id, ticket_code, institution_id, user_id, requester_email, category, priority, subject, description, status, assigned_to, messages_json, created_at, updated_at)
     VALUES ('tkt_1', 'CF-TKT-2026-104', 'inst_greenwood', 'usr_gw_admin', 'admin@greenwood.edu.in', 'HARDWARE', 'MEDIUM', 'RFID Gate Reader Batch Sync Interval', 'Confirming optimal polling interval for Gate 2 RFID reader.', 'OPEN', 'Ananya Sharma', '[{"author":"admin@greenwood.edu.in","body":"Can we adjust batch sync to 30s?","at":"2026-12-06T09:00:00Z"}]', ?, ?)`,
    [now, now],
  );

  // Roadmap Items
  const roadmap = [
    ["rm_1", "Native Tally & Zoho Books GST Ledger Export", "Finance", "One-click GST-reconciled voucher export from Accountant Workspace.", "IN_PROGRESS", 42],
    ["rm_2", "Biometric Offline Edge Sync Agent", "Hardware", "Local SQLite buffer for gate attendance devices during ISP outages.", "PLANNED", 31],
    ["rm_3", "Multi-Campus Trust Consolidation Dashboard", "Management", "Compare revenue, attendance, and academic performance across sister schools.", "IN_PROGRESS", 27],
    ["rm_4", "No-Code Institutional Setup Wizard & Admin Studio", "Platform", "Configure School/College mode, grading, fees, certificates, and RBAC via UI.", "RELEASED", 58],
  ];
  for (const r of roadmap) {
    execute(db, `INSERT INTO roadmap_items (id, title, category, description, status, votes_count) VALUES (?,?,?,?,?,?)`, r);
  }

  // Website CMS Blocks, Blog, Case Studies & Help Articles
  execute(
    db,
    `INSERT INTO cms_blocks (id, block_key, section, title, subtitle, payload_json, updated_by, updated_at)
     VALUES ('cms_hero', 'homepage_hero', 'Home', 'One Platform for Classrooms, Offices, Fees, and Campus Governance', 'Eight role-isolated workspaces, an automated attendance and fee engine, and a five-minute Admin Studio built for K-12 schools and degree colleges.', '{"primaryCta":"Request a Demo","secondaryCta":"Explore Interactive Demo","announcement":"Release v2.4.0 — School & College Dual-Mode + No-Code Setup Studio"}', 'seller@campusflow.in', ?)`,
    [now],
  );

  const blogs = [
    ["post_1", "why-institutions-need-role-isolated-portals", "Why One Shared Login Shouldn't Mean One Shared Dashboard", "Architecture", "Separating teacher operations, clerical desks, principal approvals, and trustee intelligence eliminates accidental leaks and clerical errors.", "Educational institutions handle everything from medical leave notes and Aadhaar proofs to payroll ledgers and exam marks. Giving every staff member an identical admin screen creates operational risk. CampusFlow isolates workspaces by responsibility while keeping academic, attendance, and financial truth connected underneath.", 6],
    ["post_2", "school-mode-vs-college-mode-erp-design", "Designing One ERP Core for Both K-12 Schools and Autonomous Colleges", "Product Engineering", "How dynamic academic trees transform Standards & Divisions into Courses, Departments, Semesters, and Credits without custom forks.", "Instead of maintaining two brittle codebases for schools and degree colleges, CampusFlow models academic structures declaratively in tenant settings so institutions switch terminology, grading scales, and promotion workflows from the Admin Studio.", 5],
    ["post_3", "controlled-erp-onboarding-over-zip-downloads", "Why Controlled Onboarding Outperforms Download-and-Forget ERP ZIPs", "Operations", "A structured Request -> Evaluation -> Approval -> Migration lifecycle guarantees clean data, valid licenses, and trained staff on Day 1.", "Buying school software as an unverified download often leads to broken spreadsheets and abandoned rollouts. CampusFlow couples interactive evaluation with guided onboarding checklists and verifiable licensing.", 4],
  ];
  for (const b of blogs) {
    execute(db, `INSERT INTO blog_posts (id, slug, title, category, summary, content, reading_minutes, published, created_at) VALUES (?,?,?,?,?,?,?,1,?)`, [...b, now]);
  }

  const stories = [
    ["cs_1", "greenwood-illustrative-school-workflow", "Greenwood Public School (Illustrative Deployment)", "K-12 School (1,800 Students)", 1, "Consolidated 6 disconnected Excel trackers, fee receipt books, and paper leave slips into role-isolated CampusFlow portals.", '["Manual register reconciliation took 3.5 hrs daily","Paper bonafide certificates required 2-day turnaround","Parents called office directly for fee balances"]', '["Teacher mobile/RFID attendance notifies absent parents automatically","Bonafide certificates verified & dispatched in under 4 minutes","84% of Term 2 fees settled online with instant receipts"]', "Approx. 18 office hours/week saved (illustrative benchmark)"],
    ["cs_2", "aurelia-illustrative-college-workflow", "Aurelia Institute of Technology (Illustrative Deployment)", "Engineering College (3,200 Students)", 1, "Adopted College Mode with semester credit rules, HOD syllabus tracking, and hybrid campus database deployment.", '["Departmental marksheets compiled manually in spreadsheets","Attendance shortages caught only at semester end","Lab assets tracked in static folders"]', '["Faculty enter internal/practical marks with Principal publication lock","Low-attendance deficiency alerts generated weekly for HODs","QR/Asset inventory tied directly to lab departments"]', "Approx. 65% faster exam result compilation (illustrative benchmark)"],
  ];
  for (const s of stories) {
    execute(db, `INSERT INTO case_studies (id, slug, institution_name, institution_type, is_illustrative, summary, before_json, after_json, time_saved_label, published) VALUES (?,?,?,?,?,?,?,?,?,1)`, s);
  }

  const helps = [
    ["hlp_1", "five-minute-institution-setup", "Admin", "Getting Started", "5-Minute Institutional Setup Wizard Guide", "Log in as Institution Admin, open Setup Wizard (/app/institution-admin/setup), select School or College Mode, upload logo/colors, choose a hierarchy template, set attendance/grading rules, and import CSV rosters.", 1],
    ["hlp_2", "editing-hierarchy-fees-and-roles", "Admin", "Admin Setup Guide", "Editing Standards, Courses, Fees, and Roles Live", "Use Admin Studio (/app/institution-admin/studio) to add or rename grades, courses, fee heads, certificate templates, and custom role permissions anytime without developer help.", 2],
    ["hlp_3", "teacher-attendance-and-marks", "Teacher", "Teacher Guide", "Marking Attendance & Submitting Internal Marks", "Teachers mark assigned classes manually or review RFID/Face logs, edit within the institution's correction window, and submit internal marks for Principal approval.", 3],
    ["hlp_4", "parent-guardian-verification", "Student & Parent", "Student / Parent Guide", "Switching Children & Paying Fees as a Verified Guardian", "Verified guardians see a child selector in the topbar to switch between linked children, review attendance/results, book PTM slots, and download GST fee receipts.", 4],
    ["hlp_5", "csv-migration-checklist", "Office", "Migration Guide", "Preparing Student & Fee CSVs for Bulk Import", "Export students with Admission No, Full Name, Target Standard/Course, Division/Batch, Roll No, and Parent Email. Run dry-run validation in Admin Studio before committing.", 5],
  ];
  for (const h of helps) {
    execute(db, `INSERT INTO help_articles (id, slug, role_audience, category, title, content, sort_order) VALUES (?,?,?,?,?,?,?)`, h);
  }

  // Initial Audit Log
  execute(db, `INSERT INTO audit_logs (id, institution_id, actor_user_id, actor_role, action, target_type, target_id, details_json, created_at) VALUES ('aud_init_1', 'inst_greenwood', 'usr_gw_admin', 'INSTITUTION_ADMIN', 'INSTITUTION_INITIALIZED', 'Institution', 'inst_greenwood', '{"mode":"SCHOOL","setupCompleted":true}', ?)`, [now]);

  db.exec("COMMIT");
  return { seeded: true };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
