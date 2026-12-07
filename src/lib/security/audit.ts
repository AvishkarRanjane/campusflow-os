import type { DatabaseSync } from "node:sqlite";
import { execute, nowIso, uid } from "@/db/client";

export function logAudit(
  db: DatabaseSync,
  entry: {
    institutionId?: string | null;
    actorUserId: string;
    actorRole: string;
    action: string;
    targetType: string;
    targetId: string;
    details?: Record<string, unknown>;
  },
): string {
  const id = uid("aud");
  execute(
    db,
    `INSERT INTO audit_logs (id, institution_id, actor_user_id, actor_role, action, target_type, target_id, details_json, created_at)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [
      id,
      entry.institutionId ?? null,
      entry.actorUserId,
      entry.actorRole,
      entry.action,
      entry.targetType,
      entry.targetId,
      JSON.stringify(entry.details ?? {}),
      nowIso(),
    ],
  );
  return id;
}
