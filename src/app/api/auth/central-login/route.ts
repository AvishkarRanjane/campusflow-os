import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, queryAll, queryOne } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";
import { auth } from "@/lib/auth";
import { resolvePortalHomePath, type MembershipRecord, type PortalRole } from "@/lib/rbac";
import { logAudit } from "@/lib/security/audit";

const centralLoginSchema = z.object({
  identifier: z.string().trim().min(3),
  password: z.string().min(1),
  channel: z.enum(["DESKTOP", "MOBILE", "WEB"]).optional().default("WEB"),
});

export async function POST(req: NextRequest) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = centralLoginSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid 10-digit Login ID (or Email) and Password." },
      { status: 400 },
    );
  }

  await ensureSeeded();
  const db = getDb();
  const ident = parsed.data.identifier.trim();

  const userRow = queryOne<{
    id: string;
    name: string;
    email: string;
    loginId: string | null;
    mustChangePassword: number;
    isActive: number;
    platformRole: string;
    activeInstitutionId: string | null;
  }>(
    db,
    `SELECT id, name, email, "loginId", "mustChangePassword", "isActive", platformRole, activeInstitutionId
     FROM "user"
     WHERE "loginId" = ? OR lower(email) = lower(?)
     LIMIT 1`,
    [ident, ident],
  );

  if (!userRow) {
    return NextResponse.json({ error: "Invalid Login ID / Email or Password." }, { status: 401 });
  }

  if (userRow.isActive === 0) {
    return NextResponse.json(
      { error: "This account has been deactivated by your institution administrator." },
      { status: 403 },
    );
  }

  const memberships = queryAll<MembershipRecord>(
    db,
    `SELECT * FROM institution_memberships WHERE user_id = ? AND status = 'ACTIVE'`,
    [userRow.id],
  );
  if (memberships.length === 0) {
    return NextResponse.json(
      { error: "Account is deactivated or has no active institution access." },
      { status: 403 },
    );
  }

  const targetInstId = userRow.activeInstitutionId || memberships[0].institution_id;
  const activeMembership =
    memberships.find((m) => m.institution_id === targetInstId) || memberships[0];

  const institution = queryOne<{
    id: string;
    slug: string;
    name: string;
    short_code: string;
    institution_code: string;
    institution_type: string;
    academic_mode: "SCHOOL" | "COLLEGE";
    status: string;
    logo_text: string;
    logo_data_url: string;
    primary_color: string;
    accent_color: string;
    principal_name: string;
    academic_year: string;
    city: string;
    state: string;
  }>(
    db,
    `SELECT id, slug, name, short_code, institution_code, institution_type, academic_mode, status,
            logo_text, logo_data_url, primary_color, accent_color, principal_name, academic_year, city, state
     FROM institutions WHERE id = ?`,
    [activeMembership.institution_id],
  );

  if (!institution || institution.status === "SUSPENDED") {
    return NextResponse.json(
      { error: "This institution environment is suspended or unavailable." },
      { status: 403 },
    );
  }

  const authResponse = await auth.api.signInEmail({
    body: {
      email: userRow.email,
      password: parsed.data.password,
    },
    headers: req.headers,
    asResponse: true,
  });

  if (!authResponse.ok) {
    return NextResponse.json({ error: "Invalid Login ID / Email or Password." }, { status: 401 });
  }

  const redirectTo =
    parsed.data.channel === "MOBILE"
      ? "/mobile"
      : resolvePortalHomePath(activeMembership.portal_role as PortalRole);

  logAudit(db, {
    institutionId: institution.id,
    actorUserId: userRow.id,
    actorRole: activeMembership.portal_role,
    action: `CENTRAL_LOGIN_${parsed.data.channel}`,
    targetType: "Session",
    targetId: userRow.loginId || userRow.email,
  });

  const response = NextResponse.json({
    ok: true,
    redirectTo,
    user: {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      loginId: userRow.loginId,
      portalRole: activeMembership.portal_role,
      officeWorkspace: activeMembership.office_workspace,
      mustChangePassword: userRow.mustChangePassword === 1,
    },
    institution: {
      id: institution.id,
      slug: institution.slug,
      name: institution.name,
      shortCode: institution.short_code,
      institutionCode: institution.institution_code,
      institutionType: institution.institution_type,
      academicMode: institution.academic_mode,
      logoText: institution.logo_text,
      logoDataUrl: institution.logo_data_url,
      primaryColor: institution.primary_color,
      accentColor: institution.accent_color,
      principalName: institution.principal_name,
      academicYear: institution.academic_year,
      city: institution.city,
      state: institution.state,
    },
  });

  const setCookies = authResponse.headers.getSetCookie
    ? authResponse.headers.getSetCookie()
    : ([authResponse.headers.get("set-cookie")].filter(Boolean) as string[]);
  for (const cookieVal of setCookies) {
    response.headers.append("set-cookie", cookieVal);
  }

  response.cookies.set("cf_institution_id", institution.id, {
    path: "/",
    sameSite: "lax",
  });
  response.cookies.set("cf_portal_role", activeMembership.portal_role, {
    path: "/",
    sameSite: "lax",
  });

  return response;
}
