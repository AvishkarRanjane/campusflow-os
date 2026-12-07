import React from "react";
import { redirect } from "next/navigation";
import { getDb, queryAll } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { ErpActionButton } from "@/components/erp/PortalActionWidgets";

export default async function CentralAutomationPage() {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");

  const db = getDb();
  const instId = ctx.institution.id;
  const rules = queryAll<{
    id: string; event_key: string; title: string; owner_role: string; channel: string; enabled: number; schedule_cron: string;
  }>(db, `SELECT * FROM automation_rules WHERE institution_id = ?`, [instId]);

  const logs = queryAll<{
    id: string; event_key: string; dedup_key: string; recipient_summary: string; channel: string; status: string; created_at: string;
  }>(db, `SELECT * FROM automation_logs WHERE institution_id = ? ORDER BY created_at DESC LIMIT 20`, [instId]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Central CampusFlow Automation Engine</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Decoupled backend workflow engine with role-scoped rule ownership and unique dedup_key duplicate-event prevention.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rules.map((r) => (
          <PanelCard key={r.id} className="flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <StatusBadge tone="primary">{r.owner_role}</StatusBadge>
                <StatusBadge tone={r.enabled === 1 ? "success" : "neutral"}>
                  {r.enabled === 1 ? "Enabled" : "Paused"}
                </StatusBadge>
              </div>
              <h3 className="mt-2 text-sm font-semibold">{r.title}</h3>
              <div className="mt-1 font-mono text-[11px] text-[var(--muted-foreground)]">
                {r.event_key} • Channel: {r.channel}
              </div>
            </div>
            <ErpActionButton
              label={r.enabled === 1 ? "Pause Rule" : "Enable Rule"}
              variant="outline"
              payload={{ op: "TOGGLE_AUTOMATION", ruleId: r.id, enabled: r.enabled !== 1 }}
            />
          </PanelCard>
        ))}
      </div>

      <PanelCard>
        <h3 className="text-base font-semibold">Deduplicated Delivery &amp; Execution Log</h3>
        <div className="mt-3 divide-y divide-[var(--border)] text-xs">
          {logs.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <span className="font-mono font-semibold text-[var(--primary)]">{l.event_key}</span> → {l.recipient_summary}
                <div className="font-mono text-[11px] text-[var(--muted-foreground)]">Dedup Key: {l.dedup_key}</div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge tone="success">{l.channel} • {l.status}</StatusBadge>
                <span className="font-mono text-[var(--muted-foreground)]">{l.created_at.slice(0, 16)}</span>
              </div>
            </div>
          ))}
        </div>
      </PanelCard>
    </div>
  );
}
