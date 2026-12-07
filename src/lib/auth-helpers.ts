import { cookies } from "next/headers";
import { getDb, queryAll, queryOne } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";
import { getCurrentSession } from "./auth";
import { getModeVocabulary, type ModeVocabulary } from "./academic-mode";
import { evaluateLicenseStanding, type LicenseEvaluation } from "./licensing";
import { hasActiveScopedSupportGrant, type MembershipRecord, type PortalRole } from "./rbac";

export interface InstitutionRecord {
  id: string;
  slug: string;
  name: string;
  short_code: string;
  institution_type: string;
  academic_mode: "SCHOOL" | "COLLEGE";
  status: string;
  deployment_type: string;
  logo_text: string;
  primary_color: string;
  accent_color: string;
  custom_domain: string;
  city: string;
  state: string;
  address: string;
  website: string;
  principal_name: string;
  academic_year: string;
  logo_data_url: string;
  institution_code: string;
  contact_email: string;
  contact_phone: string;
  account_manager: string;
  setup_completed: number;
  enabled_modules_json: string;
  config_json: string;
  updated_at?: string;
}

export interface ErpRequestContext {
  userId: string;
  userName: string;
  userEmail: string;
  loginId: string | null;
  mustChangePassword: boolean;
  platformRole: string;
  institution: InstitutionRecord;
  membership: MembershipRecord;
  allMemberships: MembershipRecord[];
  modeVocab: ModeVocabulary;
  license: LicenseEvaluation;
  hasScopedSupportGrant: boolean;
  config: Record<string, unknown>;
  enabledModules: string[];
}

export async function getErpContext(): Promise<ErpRequestContext | null> {
  const session = await getCurrentSession();
  if (!session?.user) return null;

  await ensureSeeded();
  const db = getDb();
  const userRow = queryOne<{
    id: string;
    name: string;
    email: string;
    platformRole: string;
    activeInstitutionId: string | null;
    loginId: string | null;
    mustChangePassword: number;
    isActive: number;
  }>(
    db,
    `SELECT id, name, email, platformRole, activeInstitutionId, "loginId", "mustChangePassword", "isActive" FROM "user" WHERE id = ?`,
    [session.user.id],
  );
  if (!userRow || userRow.isActive === 0) return null;

  const memberships = queryAll<MembershipRecord>(
    db,
    `SELECT * FROM institution_memberships WHERE user_id = ? AND status = 'ACTIVE'`,
    [userRow.id],
  );
  if (memberships.length === 0) return null;

  const cookieStore = await cookies();
  const cookieInstId = cookieStore.get("cf_institution_id")?.value;
  const cookieRole = cookieStore.get("cf_portal_role")?.value as PortalRole | undefined;

  const targetInstId = cookieInstId || userRow.activeInstitutionId || memberships[0].institution_id;
  const membership =
    memberships.find((m) => m.institution_id === targetInstId && (!cookieRole || m.portal_role === cookieRole)) ||
    memberships.find((m) => m.institution_id === targetInstId) ||
    memberships[0];

  const institution = queryOne<InstitutionRecord>(
    db,
    `SELECT * FROM institutions WHERE id = ?`,
    [membership.institution_id],
  );
  if (!institution || institution.status === "SUSPENDED") return null;

  const licenseRow = queryOne<{ status: string; expires_at: string; grace_ends_at: string }>(
    db,
    `SELECT status, expires_at, grace_ends_at FROM licenses WHERE institution_id = ? ORDER BY issued_at DESC LIMIT 1`,
    [institution.id],
  );

  const license: LicenseEvaluation = licenseRow
    ? evaluateLicenseStanding(licenseRow)
    : {
        standing: "ACTIVE",
        canWrite: true,
        canReadAndExport: true,
        daysRemaining: 365,
        message: "Cloud provisioning active.",
      };

  let config: Record<string, unknown> = {};
  let enabledModules: string[] = [];
  try {
    config = JSON.parse(institution.config_json || "{}") as Record<string, unknown>;
  } catch {
    config = {};
  }
  try {
    enabledModules = JSON.parse(institution.enabled_modules_json || "[]") as string[];
  } catch {
    enabledModules = [];
  }

  return {
    userId: userRow.id,
    userName: userRow.name,
    userEmail: userRow.email,
    loginId: userRow.loginId ?? null,
    mustChangePassword: userRow.mustChangePassword === 1,
    platformRole: userRow.platformRole,
    institution,
    membership,
    allMemberships: memberships,
    modeVocab: getModeVocabulary(institution.academic_mode),
    license,
    hasScopedSupportGrant: hasActiveScopedSupportGrant(db, institution.id, userRow.id),
    config,
    enabledModules,
  };
}

export async function getSellerSession() {
  const session = await getCurrentSession();
  if (!session?.user) return null;
  const db = getDb();
  const userRow = queryOne<{ id: string; name: string; email: string; platformRole: string }>(
    db,
    `SELECT id, name, email, platformRole FROM "user" WHERE id = ?`,
    [session.user.id],
  );
  if (!userRow) return null;
  if (userRow.platformRole !== "SELLER_OWNER" && userRow.platformRole !== "SELLER_OPS") {
    return null;
  }
  return userRow;
}

export async function getCustomerSession() {
  const session = await getCurrentSession();
  if (!session?.user) return null;
  const db = getDb();
  const userRow = queryOne<{ id: string; name: string; email: string; platformRole: string }>(
    db,
    `SELECT id, name, email, platformRole FROM "user" WHERE id = ?`,
    [session.user.id],
  );
  return userRow ?? null;
}
