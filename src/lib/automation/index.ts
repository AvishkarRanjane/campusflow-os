import type { DatabaseSync } from "node:sqlite";
import { execute, nowIso, queryOne, uid } from "@/db/client";

export interface DispatchAutomationInput {
  institutionId: string;
  eventKey: string;
  dedupKey: string;
  recipientSummary: string;
  payload: Record<string, unknown>;
}

export function dispatchAutomationEvent(
  db: DatabaseSync,
  input: DispatchAutomationInput,
): { dispatched: boolean; status: "SENT" | "SKIPPED_DUP" | "DISABLED"; logId?: string } {
  const existingDup = queryOne<{ id: string }>(
    db,
    `SELECT id FROM automation_logs WHERE dedup_key = ?`,
    [input.dedupKey],
  );
  if (existingDup) {
    return { dispatched: false, status: "SKIPPED_DUP" };
  }

  const rule = queryOne<{ id: string; enabled: number; channel: string }>(
    db,
    `SELECT id, enabled, channel FROM automation_rules WHERE institution_id = ? AND event_key = ? LIMIT 1`,
    [input.institutionId, input.eventKey],
  );

  if (rule && rule.enabled === 0) {
    return { dispatched: false, status: "DISABLED" };
  }

  const channel = rule?.channel ?? "EMAIL";
  const mode = process.env.MESSAGING_PROVIDER || "sandbox";
  const logId = uid("alog");

  execute(
    db,
    `INSERT INTO automation_logs (id, institution_id, rule_id, event_key, dedup_key, recipient_summary, channel, status, payload_json, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [
      logId,
      input.institutionId,
      rule?.id ?? null,
      input.eventKey,
      input.dedupKey,
      input.recipientSummary,
      channel,
      "SENT",
      JSON.stringify({ ...input.payload, adapterMode: mode }),
      nowIso(),
    ],
  );

  return { dispatched: true, status: "SENT", logId };
}
