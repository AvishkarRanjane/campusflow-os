-- CampusFlow OS — Complete Relational Schema (SQLite / node:sqlite)
-- Covers Better Auth, Commercial Website CMS, Customer Account, Seller Control Panel,
-- Multi-Tenant 8-Portal ERP, School/College Mode, Setup/Admin Studio, and Automation Engine.

PRAGMA foreign_keys = ON;

-- 1. Better Auth Core + MFA + Platform Identity
CREATE TABLE IF NOT EXISTS "user" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL UNIQUE,
  "emailVerified" INTEGER NOT NULL DEFAULT 0,
  "image" TEXT,
  "createdAt" DATE NOT NULL,
  "updatedAt" DATE NOT NULL,
  "twoFactorEnabled" INTEGER DEFAULT 0,
  "platformRole" TEXT NOT NULL DEFAULT 'CUSTOMER',
  "activeInstitutionId" TEXT,
  "loginId" TEXT UNIQUE,
  "mustChangePassword" INTEGER NOT NULL DEFAULT 0,
  "mobileNumber" TEXT NOT NULL DEFAULT '',
  "isActive" INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS "session" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "expiresAt" DATE NOT NULL,
  "token" TEXT NOT NULL UNIQUE,
  "createdAt" DATE NOT NULL,
  "updatedAt" DATE NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "account" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "accountId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "idToken" TEXT,
  "accessTokenExpiresAt" DATE,
  "refreshTokenExpiresAt" DATE,
  "scope" TEXT,
  "password" TEXT,
  "createdAt" DATE NOT NULL,
  "updatedAt" DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS "verification" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "identifier" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "expiresAt" DATE NOT NULL,
  "createdAt" DATE NOT NULL,
  "updatedAt" DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS "twoFactor" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "secret" TEXT NOT NULL,
  "backupCodes" TEXT NOT NULL,
  "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "verified" INTEGER DEFAULT 0,
  "failedVerificationCount" INTEGER DEFAULT 0,
  "lockedUntil" DATE
);

CREATE INDEX IF NOT EXISTS "session_userId_idx" ON "session"("userId");
CREATE INDEX IF NOT EXISTS "account_userId_idx" ON "account"("userId");
CREATE INDEX IF NOT EXISTS "verification_identifier_idx" ON "verification"("identifier");
CREATE INDEX IF NOT EXISTS "twoFactor_secret_idx" ON "twoFactor"("secret");
CREATE INDEX IF NOT EXISTS "twoFactor_userId_idx" ON "twoFactor"("userId");

-- 2. Commercial Website CMS & Plans (Editable from Seller Admin)
CREATE TABLE IF NOT EXISTS cms_blocks (
  id TEXT PRIMARY KEY,
  block_key TEXT NOT NULL UNIQUE,
  section TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  payload_json TEXT NOT NULL DEFAULT '{}',
  updated_by TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pricing_plans (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  target_customer TEXT NOT NULL,
  monthly_price INTEGER NOT NULL DEFAULT 0,
  annual_price INTEGER NOT NULL DEFAULT 0,
  self_hosted_price INTEGER NOT NULL DEFAULT 0,
  setup_fee INTEGER NOT NULL DEFAULT 0,
  student_limit INTEGER NOT NULL DEFAULT 500,
  staff_limit INTEGER NOT NULL DEFAULT 60,
  storage_gb INTEGER NOT NULL DEFAULT 50,
  support_sla TEXT NOT NULL DEFAULT 'Business Hours',
  included_modules_json TEXT NOT NULL DEFAULT '[]',
  features_json TEXT NOT NULL DEFAULT '[]',
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS blog_posts (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  summary TEXT NOT NULL,
  content TEXT NOT NULL,
  reading_minutes INTEGER NOT NULL DEFAULT 5,
  published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS case_studies (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  institution_name TEXT NOT NULL,
  institution_type TEXT NOT NULL,
  is_illustrative INTEGER NOT NULL DEFAULT 1,
  summary TEXT NOT NULL,
  before_json TEXT NOT NULL DEFAULT '[]',
  after_json TEXT NOT NULL DEFAULT '[]',
  time_saved_label TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS help_articles (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  role_audience TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sales_leads (
  id TEXT PRIMARY KEY,
  source_type TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  organization TEXT NOT NULL DEFAULT '',
  inquiry_type TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NEW',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

-- 3. Institutions (Multi-Tenant Root + White-Label & Mode Config)
CREATE TABLE IF NOT EXISTS institutions (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_code TEXT NOT NULL,
  institution_type TEXT NOT NULL DEFAULT 'SCHOOL',
  academic_mode TEXT NOT NULL DEFAULT 'SCHOOL',
  status TEXT NOT NULL DEFAULT 'PROVISIONING',
  deployment_type TEXT NOT NULL DEFAULT 'CLOUD',
  logo_text TEXT NOT NULL DEFAULT 'CF',
  primary_color TEXT NOT NULL DEFAULT '#0F4C5C',
  accent_color TEXT NOT NULL DEFAULT '#C85A17',
  custom_domain TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  principal_name TEXT NOT NULL DEFAULT '',
  academic_year TEXT NOT NULL DEFAULT '2026-27',
  logo_data_url TEXT NOT NULL DEFAULT '',
  institution_code TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  account_manager TEXT NOT NULL DEFAULT 'Rohan Deshmukh',
  setup_completed INTEGER NOT NULL DEFAULT 0,
  enabled_modules_json TEXT NOT NULL DEFAULT '[]',
  config_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 4. Commercial Pipeline: Requests -> Demos -> Proposals -> Agreements -> Invoices -> Subscriptions -> Licenses -> Deployments -> Support
CREATE TABLE IF NOT EXISTS institution_requests (
  id TEXT PRIMARY KEY,
  request_code TEXT NOT NULL UNIQUE,
  applicant_user_id TEXT,
  institution_name TEXT NOT NULL,
  institution_type TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  official_email TEXT NOT NULL,
  contact_number TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  student_range TEXT NOT NULL,
  staff_range TEXT NOT NULL,
  current_system TEXT NOT NULL,
  required_modules_json TEXT NOT NULL DEFAULT '[]',
  deployment_preference TEXT NOT NULL,
  additional_requirements TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'NEW',
  assigned_manager TEXT NOT NULL DEFAULT 'Ananya Sharma',
  internal_notes TEXT NOT NULL DEFAULT '',
  info_prompt TEXT NOT NULL DEFAULT '',
  applicant_reply TEXT NOT NULL DEFAULT '',
  provisioned_institution_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS demo_bookings (
  id TEXT PRIMARY KEY,
  request_id TEXT,
  institution_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  scheduled_at TEXT NOT NULL,
  demo_token TEXT NOT NULL UNIQUE,
  demo_mode TEXT NOT NULL DEFAULT 'SCHOOL',
  expires_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'SCHEDULED',
  converted_institution_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS proposals (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL REFERENCES institution_requests(id) ON DELETE CASCADE,
  proposal_code TEXT NOT NULL UNIQUE,
  plan_slug TEXT NOT NULL,
  billing_cycle TEXT NOT NULL DEFAULT 'ANNUAL',
  deployment_type TEXT NOT NULL DEFAULT 'CLOUD',
  selected_modules_json TEXT NOT NULL DEFAULT '[]',
  base_amount INTEGER NOT NULL,
  modules_amount INTEGER NOT NULL DEFAULT 0,
  setup_fee INTEGER NOT NULL DEFAULT 0,
  discount_amount INTEGER NOT NULL DEFAULT 0,
  gst_rate INTEGER NOT NULL DEFAULT 18,
  total_amount INTEGER NOT NULL,
  valid_until TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  customer_note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'SENT',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agreements (
  id TEXT PRIMARY KEY,
  proposal_id TEXT NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  request_id TEXT NOT NULL REFERENCES institution_requests(id) ON DELETE CASCADE,
  agreement_code TEXT NOT NULL UNIQUE,
  terms_summary TEXT NOT NULL,
  accepted_by_name TEXT NOT NULL DEFAULT '',
  accepted_at TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  invoice_code TEXT NOT NULL UNIQUE,
  proposal_id TEXT,
  institution_id TEXT,
  request_id TEXT,
  customer_user_id TEXT,
  customer_name TEXT NOT NULL,
  subtotal INTEGER NOT NULL,
  gst_amount INTEGER NOT NULL,
  total_amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  payment_method TEXT NOT NULL DEFAULT '',
  transaction_ref TEXT NOT NULL DEFAULT '',
  paid_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  plan_slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  billing_cycle TEXT NOT NULL DEFAULT 'ANNUAL',
  renewal_date TEXT NOT NULL,
  student_limit INTEGER NOT NULL DEFAULT 1500,
  staff_limit INTEGER NOT NULL DEFAULT 150,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS licenses (
  id TEXT PRIMARY KEY,
  license_key TEXT NOT NULL UNIQUE,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  deployment_type TEXT NOT NULL,
  enabled_modules_json TEXT NOT NULL DEFAULT '[]',
  student_limit INTEGER NOT NULL DEFAULT 1500,
  issued_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  grace_ends_at TEXT NOT NULL,
  signature_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE'
);

CREATE TABLE IF NOT EXISTS software_releases (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  release_notes TEXT NOT NULL,
  security_patch INTEGER NOT NULL DEFAULT 0,
  compatibility_notes TEXT NOT NULL,
  package_sha256 TEXT NOT NULL,
  is_current INTEGER NOT NULL DEFAULT 0,
  released_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS deployment_jobs (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  deployment_type TEXT NOT NULL,
  target_url TEXT NOT NULL,
  release_version TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  logs_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS download_tokens (
  id TEXT PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  release_version TEXT NOT NULL,
  license_key TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_count INTEGER NOT NULL DEFAULT 0,
  max_uses INTEGER NOT NULL DEFAULT 3,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS onboarding_checklists (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  step_key TEXT NOT NULL,
  title TEXT NOT NULL,
  completed INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  verified_by TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id TEXT PRIMARY KEY,
  ticket_code TEXT NOT NULL UNIQUE,
  institution_id TEXT,
  user_id TEXT,
  requester_email TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'MEDIUM',
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NEW',
  assigned_to TEXT NOT NULL DEFAULT 'Unassigned',
  messages_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS roadmap_items (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PLANNED',
  votes_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS roadmap_votes (
  id TEXT PRIMARY KEY,
  roadmap_item_id TEXT NOT NULL REFERENCES roadmap_items(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(roadmap_item_id, user_id)
);

-- 5. Institutional Memberships & Custom RBAC Roles
CREATE TABLE IF NOT EXISTS institution_memberships (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  portal_role TEXT NOT NULL,
  office_workspace TEXT NOT NULL DEFAULT 'NONE',
  department_name TEXT NOT NULL DEFAULT '',
  designation TEXT NOT NULL DEFAULT '',
  employee_code TEXT NOT NULL DEFAULT '',
  mobile_number TEXT NOT NULL DEFAULT '',
  can_publish_results INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  UNIQUE(institution_id, user_id, portal_role)
);

CREATE TABLE IF NOT EXISTS custom_roles (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  permissions_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL
);

-- 6. Academic Structure (Adapts dynamically to School vs College Mode)
CREATE TABLE IF NOT EXISTS academic_years (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_current INTEGER NOT NULL DEFAULT 1,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS academic_units (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'STANDARD',
  department_name TEXT NOT NULL DEFAULT 'General',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_batches (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  academic_unit_id TEXT NOT NULL REFERENCES academic_units(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  semester_label TEXT NOT NULL DEFAULT '',
  class_lead_user_id TEXT
);

CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  academic_unit_id TEXT NOT NULL REFERENCES academic_units(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  max_marks INTEGER NOT NULL DEFAULT 100,
  pass_marks INTEGER NOT NULL DEFAULT 35,
  credits INTEGER NOT NULL DEFAULT 4
);

CREATE TABLE IF NOT EXISTS teacher_assignments (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  teacher_user_id TEXT NOT NULL,
  section_batch_id TEXT NOT NULL REFERENCES section_batches(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE
);

-- 7. Students, Guardians & Admissions
CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  user_id TEXT,
  admission_no TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  academic_unit_id TEXT NOT NULL REFERENCES academic_units(id),
  section_batch_id TEXT NOT NULL REFERENCES section_batches(id),
  roll_no TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  medical_notes TEXT NOT NULL DEFAULT '',
  gov_id_masked TEXT NOT NULL DEFAULT '',
  admission_date TEXT NOT NULL,
  date_of_birth TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  parent_name TEXT NOT NULL DEFAULT '',
  parent_mobile TEXT NOT NULL DEFAULT '',
  parent_email TEXT NOT NULL DEFAULT '',
  login_id TEXT NOT NULL DEFAULT '',
  UNIQUE(institution_id, admission_no)
);

CREATE TABLE IF NOT EXISTS guardian_links (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  parent_user_id TEXT NOT NULL,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  relationship TEXT NOT NULL DEFAULT 'Guardian',
  verified INTEGER NOT NULL DEFAULT 0,
  UNIQUE(institution_id, parent_user_id, student_id)
);

CREATE TABLE IF NOT EXISTS admissions (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  application_code TEXT NOT NULL,
  applicant_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  target_unit_name TEXT NOT NULL,
  previous_school TEXT NOT NULL DEFAULT '',
  merit_score REAL NOT NULL DEFAULT 0,
  documents_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'SUBMITTED',
  created_at TEXT NOT NULL
);

-- 8. Attendance, Syllabus, Homework & Examinations
CREATE TABLE IF NOT EXISTS attendance_records (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  section_batch_id TEXT NOT NULL REFERENCES section_batches(id) ON DELETE CASCADE,
  subject_id TEXT,
  attendance_date TEXT NOT NULL,
  status TEXT NOT NULL,
  capture_method TEXT NOT NULL DEFAULT 'MANUAL',
  marked_by_user_id TEXT NOT NULL,
  locked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS attendance_corrections (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  attendance_record_id TEXT NOT NULL REFERENCES attendance_records(id) ON DELETE CASCADE,
  requested_by_user_id TEXT NOT NULL,
  requested_status TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  reviewed_by_user_id TEXT,
  reviewed_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS syllabus_topics (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  chapter_name TEXT NOT NULL,
  topic_title TEXT NOT NULL,
  completed INTEGER NOT NULL DEFAULT 0,
  completed_by_user_id TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS homework (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  section_batch_id TEXT NOT NULL REFERENCES section_batches(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  teacher_user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  due_date TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS homework_submissions (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  homework_id TEXT NOT NULL REFERENCES homework(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  file_name TEXT NOT NULL DEFAULT '',
  score INTEGER,
  feedback TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'SUBMITTED',
  submitted_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS examinations (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  exam_type TEXT NOT NULL,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
  exam_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'SCHEDULED',
  published_at TEXT
);

CREATE TABLE IF NOT EXISTS exam_marks (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  examination_id TEXT NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  internal_marks REAL NOT NULL DEFAULT 0,
  practical_marks REAL NOT NULL DEFAULT 0,
  theory_marks REAL NOT NULL DEFAULT 0,
  total_marks REAL NOT NULL DEFAULT 0,
  grade_letter TEXT NOT NULL DEFAULT 'B',
  entered_by_user_id TEXT NOT NULL,
  approved INTEGER NOT NULL DEFAULT 0,
  UNIQUE(examination_id, student_id, subject_id)
);

-- 9. Fees & Finance
CREATE TABLE IF NOT EXISTS fee_structures (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  academic_unit_id TEXT,
  category TEXT NOT NULL,
  amount INTEGER NOT NULL,
  due_date TEXT NOT NULL,
  installment_label TEXT NOT NULL DEFAULT 'Term 1'
);

CREATE TABLE IF NOT EXISTS fee_ledger (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  fee_structure_id TEXT NOT NULL REFERENCES fee_structures(id) ON DELETE CASCADE,
  amount_due INTEGER NOT NULL,
  concession_amount INTEGER NOT NULL DEFAULT 0,
  amount_paid INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'PENDING'
);

CREATE TABLE IF NOT EXISTS fee_transactions (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  fee_ledger_id TEXT NOT NULL REFERENCES fee_ledger(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  receipt_no TEXT NOT NULL,
  amount INTEGER NOT NULL,
  mode TEXT NOT NULL,
  reference TEXT NOT NULL DEFAULT '',
  collected_by_user_id TEXT,
  created_at TEXT NOT NULL
);

-- 10. Requests, Certificates, PTM, Notices, Transport, Library, Inventory, Visitors, HR, Grievances
CREATE TABLE IF NOT EXISTS leave_requests (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  applicant_user_id TEXT NOT NULL,
  applicant_type TEXT NOT NULL,
  student_id TEXT,
  leave_type TEXT NOT NULL,
  from_date TEXT NOT NULL,
  to_date TEXT NOT NULL,
  reason TEXT NOT NULL,
  attachment_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'PENDING',
  reviewed_by_user_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS certificate_requests (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  cert_type TEXT NOT NULL,
  purpose TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'REQUESTED',
  certificate_no TEXT NOT NULL DEFAULT '',
  issued_by_user_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ptm_slots (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  teacher_user_id TEXT NOT NULL,
  slot_date TEXT NOT NULL,
  time_range TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'OFFLINE',
  agenda TEXT NOT NULL DEFAULT '',
  booked_by_parent_id TEXT,
  student_id TEXT,
  status TEXT NOT NULL DEFAULT 'OPEN'
);

CREATE TABLE IF NOT EXISTS notices (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'ALL',
  published_by_user_id TEXT NOT NULL,
  approved_by_user_id TEXT,
  status TEXT NOT NULL DEFAULT 'APPROVED',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS transport_routes (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  route_name TEXT NOT NULL,
  vehicle_no TEXT NOT NULL,
  driver_name TEXT NOT NULL,
  driver_phone TEXT NOT NULL,
  attendant_name TEXT NOT NULL DEFAULT '',
  stops_json TEXT NOT NULL DEFAULT '[]',
  pickup_time TEXT NOT NULL,
  drop_time TEXT NOT NULL,
  fee_amount INTEGER NOT NULL DEFAULT 0,
  gps_status TEXT NOT NULL DEFAULT 'ON_ROUTE'
);

CREATE TABLE IF NOT EXISTS library_books (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  isbn TEXT NOT NULL,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  category TEXT NOT NULL,
  total_copies INTEGER NOT NULL DEFAULT 1,
  available_copies INTEGER NOT NULL DEFAULT 1,
  barcode TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS library_issues (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES library_books(id) ON DELETE CASCADE,
  borrower_user_id TEXT NOT NULL,
  issued_at TEXT NOT NULL,
  due_at TEXT NOT NULL,
  returned_at TEXT,
  status TEXT NOT NULL DEFAULT 'ISSUED'
);

CREATE TABLE IF NOT EXISTS inventory_assets (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  asset_code TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  condition TEXT NOT NULL DEFAULT 'GOOD',
  assigned_to TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS visitor_passes (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  visitor_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  purpose TEXT NOT NULL,
  host_name TEXT NOT NULL,
  pass_code TEXT NOT NULL,
  visit_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'APPROVED'
);

CREATE TABLE IF NOT EXISTS hr_payroll (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  month_label TEXT NOT NULL,
  basic_salary INTEGER NOT NULL,
  allowances INTEGER NOT NULL DEFAULT 0,
  deductions INTEGER NOT NULL DEFAULT 0,
  net_pay INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'PROCESSED',
  bank_last4 TEXT NOT NULL DEFAULT '4412'
);

CREATE TABLE IF NOT EXISTS grievances (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  submitted_by_user_id TEXT NOT NULL,
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN',
  assigned_to_role TEXT NOT NULL DEFAULT 'SUPERINTENDENT',
  resolution_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

-- 11. Central Automation Engine, Scoped Support Access & Audit Logs
CREATE TABLE IF NOT EXISTS automation_rules (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  event_key TEXT NOT NULL,
  title TEXT NOT NULL,
  owner_role TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'EMAIL',
  enabled INTEGER NOT NULL DEFAULT 1,
  schedule_cron TEXT NOT NULL DEFAULT '',
  config_json TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS automation_logs (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  rule_id TEXT,
  event_key TEXT NOT NULL,
  dedup_key TEXT NOT NULL UNIQUE,
  recipient_summary TEXT NOT NULL,
  channel TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'SENT',
  payload_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS scoped_support_grants (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  granted_to_user_id TEXT NOT NULL,
  granted_by_user_id TEXT NOT NULL,
  scope_reason TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  institution_id TEXT,
  actor_user_id TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_memberships_inst_user ON institution_memberships(institution_id, user_id);
CREATE INDEX IF NOT EXISTS idx_students_inst ON students(institution_id);
CREATE INDEX IF NOT EXISTS idx_attendance_inst_date ON attendance_records(institution_id, attendance_date);
CREATE INDEX IF NOT EXISTS idx_fee_ledger_inst_stu ON fee_ledger(institution_id, student_id);
CREATE INDEX IF NOT EXISTS idx_audit_inst_time ON audit_logs(institution_id, created_at);

-- 12. Classroom Timetable, Study Materials & Teacher-Parent Communication
CREATE TABLE IF NOT EXISTS timetable_slots (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  section_batch_id TEXT NOT NULL REFERENCES section_batches(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  teacher_user_id TEXT NOT NULL,
  day_of_week TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  room_label TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS study_materials (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  section_batch_id TEXT NOT NULL REFERENCES section_batches(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  teacher_user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  topic_name TEXT NOT NULL DEFAULT '',
  resource_url TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS parent_messages (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  sender_user_id TEXT NOT NULL,
  recipient_user_id TEXT NOT NULL,
  sender_role TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
