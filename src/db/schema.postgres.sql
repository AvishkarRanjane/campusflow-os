-- CampusFlow OS — Production PostgreSQL Schema (Docker / Managed Postgres)
-- Mirrors src/db/schema.sql with native PostgreSQL types and constraints.

CREATE TABLE IF NOT EXISTS "user" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL UNIQUE,
  "emailVerified" BOOLEAN NOT NULL DEFAULT FALSE,
  "image" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "twoFactorEnabled" BOOLEAN DEFAULT FALSE,
  "platformRole" TEXT NOT NULL DEFAULT 'CUSTOMER',
  "activeInstitutionId" TEXT,
  "loginId" TEXT UNIQUE,
  "mustChangePassword" BOOLEAN NOT NULL DEFAULT FALSE,
  "mobileNumber" TEXT NOT NULL DEFAULT '',
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS "session" (
  "id" TEXT PRIMARY KEY,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "token" TEXT NOT NULL UNIQUE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "account" (
  "id" TEXT PRIMARY KEY,
  "accountId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "idToken" TEXT,
  "accessTokenExpiresAt" TIMESTAMPTZ,
  "refreshTokenExpiresAt" TIMESTAMPTZ,
  "scope" TEXT,
  "password" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "verification" (
  "id" TEXT PRIMARY KEY,
  "identifier" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "twoFactor" (
  "id" TEXT PRIMARY KEY,
  "secret" TEXT NOT NULL,
  "backupCodes" TEXT NOT NULL,
  "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "verified" BOOLEAN DEFAULT FALSE,
  "failedVerificationCount" INTEGER DEFAULT 0,
  "lockedUntil" TIMESTAMPTZ
);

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
  setup_completed BOOLEAN NOT NULL DEFAULT FALSE,
  enabled_modules_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
  required_modules_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  deployment_preference TEXT NOT NULL,
  additional_requirements TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'NEW',
  assigned_manager TEXT NOT NULL DEFAULT 'Ananya Sharma',
  internal_notes TEXT NOT NULL DEFAULT '',
  info_prompt TEXT NOT NULL DEFAULT '',
  applicant_reply TEXT NOT NULL DEFAULT '',
  provisioned_institution_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  institution_id TEXT,
  actor_user_id TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
