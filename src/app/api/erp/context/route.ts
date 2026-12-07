import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { getDb, queryOne } from "@/db/client";
import { getCurrentSession } from "@/lib/auth";

const ctxSchema = z.object({
  institutionId: z.string().optional(),
  portalRole: z.string().optional(),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ctxSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid context request" }, { status: 400 });
  }

  const db = getDb();
  const membership = queryOne<{ institution_id: string; portal_role: string }>(
    db,
    `SELECT institution_id, portal_role FROM institution_memberships
     WHERE user_id = ? AND status = 'ACTIVE'
       ${parsed.data.institutionId ? "AND institution_id = ?" : ""}
       ${parsed.data.portalRole ? "AND portal_role = ?" : ""}
     LIMIT 1`,
    [
      session.user.id,
      ...(parsed.data.institutionId ? [parsed.data.institutionId] : []),
      ...(parsed.data.portalRole ? [parsed.data.portalRole] : []),
    ],
  );

  if (!membership) {
    return NextResponse.json({ error: "Requested institution or role is not assigned to your account." }, { status: 403 });
  }

  const cookieStore = await cookies();
  cookieStore.set("cf_institution_id", membership.institution_id, { path: "/", sameSite: "lax", httpOnly: true });
  cookieStore.set("cf_portal_role", membership.portal_role, { path: "/", sameSite: "lax", httpOnly: true });

  return NextResponse.json({ ok: true, institutionId: membership.institution_id, portalRole: membership.portal_role });
}
