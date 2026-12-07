import { NextResponse } from "next/server";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { z } from "zod";
import { execute, getDb, nowIso, queryOne } from "@/db/client";
import { getCurrentSession } from "@/lib/auth";
import { logAudit } from "@/lib/security/audit";

const changeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(80),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = changeSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "New password must be at least 8 characters long." },
      { status: 400 },
    );
  }

  const db = getDb();
  const account = queryOne<{ id: string; password: string | null }>(
    db,
    `SELECT id, password FROM "account" WHERE "userId" = ? AND "providerId" = 'credential' LIMIT 1`,
    [session.user.id],
  );
  if (!account || !account.password) {
    return NextResponse.json({ error: "Credential account not found." }, { status: 404 });
  }

  const matches = await verifyPassword({
    password: parsed.data.currentPassword,
    hash: account.password,
  });
  if (!matches) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
  }

  const nextHash = await hashPassword(parsed.data.newPassword);
  const now = nowIso();
  execute(
    db,
    `UPDATE "account" SET "password" = ?, "updatedAt" = ? WHERE id = ?`,
    [nextHash, now, account.id],
  );
  execute(
    db,
    `UPDATE "user" SET "mustChangePassword" = 0, "updatedAt" = ? WHERE id = ?`,
    [now, session.user.id],
  );

  const mem = queryOne<{ institution_id: string; portal_role: string }>(
    db,
    `SELECT institution_id, portal_role FROM institution_memberships WHERE user_id = ? LIMIT 1`,
    [session.user.id],
  );
  logAudit(db, {
    institutionId: mem?.institution_id ?? null,
    actorUserId: session.user.id,
    actorRole: mem?.portal_role ?? "USER",
    action: "USER_PASSWORD_CHANGED",
    targetType: "User",
    targetId: session.user.id,
  });

  return NextResponse.json({ ok: true });
}
