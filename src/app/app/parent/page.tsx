import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb, queryAll } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import { getVerifiedChildrenForParent } from "@/lib/rbac";
import { InlineCallout, KpiTile, PanelCard, StatusBadge } from "@/components/ui/primitives";
import { ErpActionButton } from "@/components/erp/PortalActionWidgets";
import { LeaveAndCertQuickForms } from "@/components/erp/StudentParentClientPanels";

export default async function ParentPortalPage({
  searchParams,
}: {
  searchParams: Promise<{ child?: string }>;
}) {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (ctx.membership.portal_role !== "PARENT") redirect("/app");

  const db = getDb();
  const instId = ctx.institution.id;
  const sp = await searchParams;

  // Strictly enforces verified = 1 guardian relationship
  const verifiedChildren = getVerifiedChildrenForParent(db, instId, ctx.userId);
  if (verifiedChildren.length === 0) {
    return (
      <InlineCallout
        tone="warning"
        title="No Verified Children Linked"
        message="Parent accounts can view records only after the Registrar verifies your guardian relationship."
      />
    );
  }

  const activeChild = verifiedChildren.find((c) => c.id === sp.child) || verifiedChildren[0];
  const attendance = queryAll<{ id: string; attendance_date: string; status: string }>(
    db, `SELECT id, attendance_date, status FROM attendance_records WHERE institution_id = ? AND student_id = ? ORDER BY attendance_date DESC`, [instId, activeChild.id],
  );
  const ledgers = queryAll<{ id: string; title: string; amount_due: number; concession_amount: number; amount_paid: number; status: string }>(
    db,
    `SELECT fl.id, fs.title, fl.amount_due, fl.concession_amount, fl.amount_paid, fl.status
     FROM fee_ledger fl JOIN fee_structures fs ON fs.id = fl.fee_structure_id
     WHERE fl.institution_id = ? AND fl.student_id = ?`,
    [instId, activeChild.id],
  );
  const ptmSlots = queryAll<{ id: string; slot_date: string; time_range: string; mode: string; agenda: string; status: string }>(
    db, `SELECT * FROM ptm_slots WHERE institution_id = ? ORDER BY slot_date ASC`, [instId],
  );

  return (
    <div className="space-y-6">
      <InlineCallout
        tone="info"
        title="Verified Guardian Guard Active"
        message="Only verified child relationships appear in your switcher. Unverified or pending links are strictly excluded."
      />

      {/* Child Switcher */}
      <PanelCard className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs text-[var(--muted-foreground)]">Viewing Verified Child</div>
          <div className="text-lg font-semibold">
            {activeChild.full_name} ({activeChild.admission_no}) — {activeChild.relationship}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {verifiedChildren.map((ch) => (
            <Link
              key={ch.id}
              href={`/app/parent?child=${ch.id}`}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                ch.id === activeChild.id ? "border-[var(--primary)] bg-[var(--primary)] text-white" : "border-[var(--border)] bg-white"
              }`}
            >
              {ch.full_name}
            </Link>
          ))}
        </div>
      </PanelCard>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiTile label="Verified Children" value={verifiedChildren.length} />
        <KpiTile label="Attendance Sessions" value={attendance.length} hint={`${attendance.filter((a) => a.status === "PRESENT").length} present`} tone="success" />
        <KpiTile
          label="Pending Fees"
          value={`₹${ledgers.reduce((s, l) => s + Math.max(0, l.amount_due - l.concession_amount - l.amount_paid), 0).toLocaleString("en-IN")}`}
          tone="primary"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">Fee Status &amp; Online Checkout</h2>
          <div className="divide-y divide-[var(--border)] text-xs">
            {ledgers.map((l) => {
              const bal = Math.max(0, l.amount_due - l.concession_amount - l.amount_paid);
              return (
                <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <div className="font-semibold">{l.title}</div>
                    <div className="text-[var(--muted-foreground)]">Paid ₹{l.amount_paid.toLocaleString()} of ₹{(l.amount_due - l.concession_amount).toLocaleString()}</div>
                  </div>
                  {bal > 0 ? (
                    <ErpActionButton
                      label={`Pay ₹${bal.toLocaleString()}`}
                      variant="accent"
                      payload={{ op: "PAY_FEE", ledgerId: l.id, studentId: activeChild.id, amount: bal, mode: "ONLINE" }}
                    />
                  ) : (
                    <StatusBadge tone="success">PAID</StatusBadge>
                  )}
                </div>
              );
            })}
          </div>
        </PanelCard>

        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">{ctx.modeVocab.meetingTitle} Slot Booking</h2>
          <div className="divide-y divide-[var(--border)] text-xs">
            {ptmSlots.map((slot) => (
              <div key={slot.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <div className="font-semibold">{slot.slot_date} • {slot.time_range} ({slot.mode})</div>
                  <div className="text-[var(--muted-foreground)]">{slot.agenda}</div>
                </div>
                {slot.status === "OPEN" ? (
                  <ErpActionButton
                    label="Book Slot"
                    payload={{ op: "BOOK_PTM", slotId: slot.id, studentId: activeChild.id }}
                  />
                ) : (
                  <StatusBadge tone="success">{slot.status}</StatusBadge>
                )}
              </div>
            ))}
          </div>
        </PanelCard>
      </div>

      <LeaveAndCertQuickForms studentId={activeChild.id} />
    </div>
  );
}
