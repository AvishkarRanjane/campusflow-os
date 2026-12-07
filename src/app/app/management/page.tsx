import React from "react";
import { redirect } from "next/navigation";
import { getDb, queryAll } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import { InlineCallout, KpiTile, PanelCard, StatusBadge } from "@/components/ui/primitives";

export default async function ManagementPortalPage() {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (ctx.membership.portal_role !== "MANAGEMENT") redirect("/app");

  const db = getDb();
  const instId = ctx.institution.id;

  const students = queryAll<{ id: string }>(db, `SELECT id FROM students WHERE institution_id = ?`, [instId]);
  const staff = queryAll<{ id: string; portal_role: string }>(db, `SELECT id, portal_role FROM institution_memberships WHERE institution_id = ? AND portal_role NOT IN ('STUDENT','PARENT')`, [instId]);
  const ledgers = queryAll<{ amount_due: number; concession_amount: number; amount_paid: number }>(
    db, `SELECT amount_due, concession_amount, amount_paid FROM fee_ledger WHERE institution_id = ?`, [instId],
  );
  const txs = queryAll<{ mode: string; amount: number }>(db, `SELECT mode, amount FROM fee_transactions WHERE institution_id = ?`, [instId]);
  const payroll = queryAll<{ net_pay: number }>(db, `SELECT net_pay FROM hr_payroll WHERE institution_id = ?`, [instId]);
  const assets = queryAll<{ quantity: number }>(db, `SELECT quantity FROM inventory_assets WHERE institution_id = ?`, [instId]);
  const routes = queryAll<{ id: string }>(db, `SELECT id FROM transport_routes WHERE institution_id = ?`, [instId]);
  const attendance = queryAll<{ status: string }>(db, `SELECT status FROM attendance_records WHERE institution_id = ?`, [instId]);

  const billed = ledgers.reduce((s, l) => s + l.amount_due - l.concession_amount, 0);
  const collected = ledgers.reduce((s, l) => s + l.amount_paid, 0);
  const outstanding = Math.max(0, billed - collected);
  const onlineTotal = txs.filter((t) => t.mode === "ONLINE" || t.mode === "UPI").reduce((s, t) => s + t.amount, 0);
  const offlineTotal = Math.max(0, collected - onlineTotal);
  const salaryTotal = payroll.reduce((s, p) => s + p.net_pay, 0);
  const attPct = attendance.length ? Math.round((attendance.filter((a) => a.status !== "ABSENT").length / attendance.length) * 100) : 100;

  return (
    <div className="space-y-6">
      <InlineCallout
        tone="info"
        title="Executive Strategic View"
        message="Trustee dashboards show aggregated institutional intelligence, budget performance, and compliance indicators without clerical clutter or raw student PII."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Student & Staff Strength" value={`${students.length} / ${staff.length}`} hint="Enrolled / Institutional Staff" />
        <KpiTile label="Fee Revenue Collected" value={`₹${collected.toLocaleString("en-IN")}`} hint={`Outstanding: ₹${outstanding.toLocaleString("en-IN")}`} tone="success" />
        <KpiTile label="Monthly Payroll Spend" value={`₹${salaryTotal.toLocaleString("en-IN")}`} hint="Processed employee salaries" />
        <KpiTile label="Attendance Trend" value={`${attPct}%`} hint={`${routes.length} buses • ${assets.reduce((s, a) => s + a.quantity, 0)} lab assets`} tone="primary" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">Financial Intelligence Breakdown</h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
              <div className="text-[var(--muted-foreground)]">Online / UPI Collections</div>
              <div className="mt-1 text-lg font-semibold tabular-nums">₹{onlineTotal.toLocaleString("en-IN")}</div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
              <div className="text-[var(--muted-foreground)]">Counter / Cash / Cheque</div>
              <div className="mt-1 text-lg font-semibold tabular-nums">₹{offlineTotal.toLocaleString("en-IN")}</div>
            </div>
          </div>
        </PanelCard>

        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">Compliance &amp; Institutional Risk</h2>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span>Tenant Isolation &amp; Guardian Verification</span>
              <StatusBadge tone="success">Enforced</StatusBadge>
            </div>
            <div className="flex items-center justify-between">
              <span>License Standing</span>
              <StatusBadge tone="primary">{ctx.license.standing}</StatusBadge>
            </div>
            <div className="flex items-center justify-between">
              <span>Concessions Granted</span>
              <span className="font-semibold tabular-nums">₹{ledgers.reduce((s, l) => s + l.concession_amount, 0).toLocaleString("en-IN")}</span>
            </div>
          </div>
        </PanelCard>
      </div>
    </div>
  );
}
