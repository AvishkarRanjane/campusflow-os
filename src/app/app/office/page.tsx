import React from "react";
import { redirect } from "next/navigation";
import { getDb, queryAll } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import { canOfficeWorkspaceAccess } from "@/lib/rbac";
import { InlineCallout, KpiTile, PanelCard, StatusBadge } from "@/components/ui/primitives";
import { ErpActionButton } from "@/components/erp/PortalActionWidgets";
import {
  AccountantQuickPaymentForm,
  InventoryAddAssetForm,
  SuperintendentNoticeForm,
} from "@/components/erp/OfficeClientPanels";

export default async function OfficeWorkspacePage() {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (ctx.membership.portal_role !== "OFFICE") redirect("/app");

  const db = getDb();
  const instId = ctx.institution.id;
  const ws = ctx.membership.office_workspace;

  const canAdmissions = canOfficeWorkspaceAccess(ws, "admissions");
  const canFees = canOfficeWorkspaceAccess(ws, "fees");
  const canExams = canOfficeWorkspaceAccess(ws, "examination");
  const canCerts = canOfficeWorkspaceAccess(ws, "certificates");
  const canTransport = canOfficeWorkspaceAccess(ws, "transport");
  const canLibrary = canOfficeWorkspaceAccess(ws, "library");
  const canInventory = canOfficeWorkspaceAccess(ws, "inventory");
  const canAttendance = canOfficeWorkspaceAccess(ws, "attendance");

  const admissions = canAdmissions
    ? queryAll<{ id: string; application_code: string; applicant_name: string; target_unit_name: string; merit_score: number; status: string }>(
        db, `SELECT id, application_code, applicant_name, target_unit_name, merit_score, status FROM admissions WHERE institution_id = ?`, [instId],
      )
    : [];

  const ledgers = canFees
    ? queryAll<{ id: string; student_id: string; student_name: string; title: string; amount_due: number; concession_amount: number; amount_paid: number; status: string }>(
        db,
        `SELECT fl.*, s.full_name AS student_name, fs.title
         FROM fee_ledger fl JOIN students s ON s.id = fl.student_id JOIN fee_structures fs ON fs.id = fl.fee_structure_id
         WHERE fl.institution_id = ?`,
        [instId],
      )
    : [];

  const exams = canExams
    ? queryAll<{ id: string; title: string; exam_type: string; exam_date: string; status: string }>(
        db, `SELECT * FROM examinations WHERE institution_id = ?`, [instId],
      )
    : [];

  const certs = canCerts
    ? queryAll<{ id: string; student_name: string; admission_no: string; cert_type: string; purpose: string; status: string; certificate_no: string }>(
        db,
        `SELECT c.*, s.full_name AS student_name, s.admission_no FROM certificate_requests c JOIN students s ON s.id = c.student_id WHERE c.institution_id = ?`,
        [instId],
      )
    : [];

  const routes = canTransport
    ? queryAll<{ id: string; route_name: string; vehicle_no: string; driver_name: string; driver_phone: string; pickup_time: string; gps_status: string }>(
        db, `SELECT * FROM transport_routes WHERE institution_id = ?`, [instId],
      )
    : [];

  const books = canLibrary
    ? queryAll<{ id: string; title: string; author: string; barcode: string; total_copies: number; available_copies: number }>(
        db, `SELECT * FROM library_books WHERE institution_id = ?`, [instId],
      )
    : [];

  const assets = canInventory
    ? queryAll<{ id: string; asset_code: string; name: string; category: string; location: string; quantity: number; condition: string }>(
        db, `SELECT * FROM inventory_assets WHERE institution_id = ?`, [instId],
      )
    : [];

  const corrections = canAttendance
    ? queryAll<{ id: string; reason: string; requested_status: string; status: string }>(
        db, `SELECT id, reason, requested_status, status FROM attendance_corrections WHERE institution_id = ?`, [instId],
      )
    : [];

  const visitors = ws === "SUPERINTENDENT"
    ? queryAll<{ id: string; visitor_name: string; purpose: string; host_name: string; pass_code: string; status: string }>(
        db, `SELECT * FROM visitor_passes WHERE institution_id = ?`, [instId],
      )
    : [];

  return (
    <div className="space-y-6">
      <InlineCallout
        tone="info"
        title={`Departmental Isolation Active: ${ws.replaceAll("_", " ")}`}
        message="Office clerks receive strictly their designated workspace. Financial ledgers, admissions, certificates, library, transport, and inventory remain compartmentalized."
      />

      {/* Admission Clerk */}
      {canAdmissions && (
        <PanelCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Admission Management &amp; Merit Verification</h2>
            <StatusBadge tone="primary">{admissions.length} Applications</StatusBadge>
          </div>
          <div className="divide-y divide-[var(--border)] text-sm">
            {admissions.length === 0 ? (
              <p className="py-3 text-xs text-[var(--muted-foreground)]">No admission applications submitted yet.</p>
            ) : (
              admissions.map((adm) => (
                <div key={adm.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <span className="font-mono text-xs text-[var(--primary)]">{adm.application_code}</span>
                    <div className="font-semibold">{adm.applicant_name} — {adm.target_unit_name}</div>
                    <div className="text-xs text-[var(--muted-foreground)]">Merit Score: {adm.merit_score}%</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone={adm.status === "APPROVED" ? "success" : "warning"}>{adm.status}</StatusBadge>
                    {adm.status !== "APPROVED" && (
                      <ErpActionButton
                        label="Approve Admission"
                        payload={{ op: "DECIDE_ADMISSION", admissionId: adm.id, status: "APPROVED" }}
                      />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </PanelCard>
      )}

      {/* Accountant */}
      {canFees && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <KpiTile
              label="Total Billed"
              value={`₹${ledgers.reduce((s, l) => s + l.amount_due - l.concession_amount, 0).toLocaleString("en-IN")}`}
            />
            <KpiTile
              label="Total Collected"
              value={`₹${ledgers.reduce((s, l) => s + l.amount_paid, 0).toLocaleString("en-IN")}`}
              tone="success"
            />
            <KpiTile
              label="Outstanding Dues"
              value={`₹${ledgers.reduce((s, l) => s + Math.max(0, l.amount_due - l.concession_amount - l.amount_paid), 0).toLocaleString("en-IN")}`}
              tone="warning"
            />
          </div>
          <AccountantQuickPaymentForm ledgers={ledgers} />
          <PanelCard>
            <h3 className="text-sm font-semibold">Student Fee Ledger</h3>
            <div className="mt-3 divide-y divide-[var(--border)] text-xs">
              {ledgers.length === 0 ? (
                <p className="py-2 text-[var(--muted-foreground)]">No fee ledgers assigned yet. Add fee heads and sync students from Admin Studio.</p>
              ) : (
                ledgers.map((l) => (
                  <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <div className="font-semibold">{l.student_name}</div>
                      <div className="text-[var(--muted-foreground)]">{l.title}</div>
                    </div>
                    <div className="flex items-center gap-3 tabular-nums">
                      <span>Paid ₹{l.amount_paid.toLocaleString()} / ₹{(l.amount_due - l.concession_amount).toLocaleString()}</span>
                      <StatusBadge tone={l.status === "PAID" ? "success" : "warning"}>{l.status}</StatusBadge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </PanelCard>
        </div>
      )}

      {/* Examination Clerk */}
      {canExams && (
        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">Examination Configuration &amp; Hall Tickets</h2>
          <div className="divide-y divide-[var(--border)] text-sm">
            {exams.map((ex) => (
              <div key={ex.id} className="flex items-center justify-between py-3">
                <div>
                  <div className="font-semibold">{ex.title}</div>
                  <div className="text-xs text-[var(--muted-foreground)]">{ex.exam_type} • Date: {ex.exam_date}</div>
                </div>
                <StatusBadge tone={ex.status === "PUBLISHED" ? "success" : "primary"}>{ex.status}</StatusBadge>
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      {/* Registrar */}
      {canCerts && (
        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">Document &amp; Certificate Desk</h2>
          <div className="divide-y divide-[var(--border)] text-sm">
            {certs.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <div className="font-semibold">{c.student_name} ({c.admission_no}) — {c.cert_type} Certificate</div>
                  <div className="text-xs text-[var(--muted-foreground)]">Purpose: {c.purpose}</div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone={c.status === "DISPATCHED" ? "success" : "warning"}>
                    {c.certificate_no || c.status}
                  </StatusBadge>
                  {c.status !== "DISPATCHED" && (
                    <ErpActionButton label="Approve & Dispatch" payload={{ op: "ISSUE_CERTIFICATE", certId: c.id }} />
                  )}
                </div>
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      {/* Transport Manager */}
      {canTransport && (
        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">{ctx.modeVocab.transportLabel} &amp; Fleet Desk</h2>
          {routes.map((r) => (
            <div key={r.id} className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold">{r.route_name} ({r.vehicle_no})</span>
                <StatusBadge tone="success">{r.gps_status}</StatusBadge>
              </div>
              <div className="mt-1 text-[var(--muted-foreground)]">
                Driver: {r.driver_name} ({r.driver_phone}) • Pickup: {r.pickup_time}
              </div>
            </div>
          ))}
        </PanelCard>
      )}

      {/* Librarian */}
      {canLibrary && (
        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">Library Catalog &amp; Barcode Circulation</h2>
          <div className="divide-y divide-[var(--border)] text-sm">
            {books.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <div className="font-semibold">{b.title}</div>
                  <div className="text-xs text-[var(--muted-foreground)]">{b.author} • Barcode: {b.barcode}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs tabular-nums">{b.available_copies}/{b.total_copies} available</span>
                  <ErpActionButton
                    label="Issue Copy"
                    variant="outline"
                    payload={{ op: "LIBRARY_CIRCULATION", action: "ISSUE", bookId: b.id }}
                  />
                </div>
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      {/* Inventory Officer */}
      {canInventory && (
        <div className="space-y-4">
          <InventoryAddAssetForm />
          <PanelCard>
            <h3 className="text-sm font-semibold">Laboratory &amp; Asset Inventory</h3>
            <div className="mt-3 divide-y divide-[var(--border)] text-xs">
              {assets.map((a) => (
                <div key={a.id} className="flex justify-between py-2.5">
                  <span><span className="font-mono font-semibold">{a.asset_code}</span> — {a.name} ({a.location})</span>
                  <span className="font-semibold tabular-nums">Qty {a.quantity} • {a.condition}</span>
                </div>
              ))}
            </div>
          </PanelCard>
        </div>
      )}

      {/* Office Superintendent extras */}
      {ws === "SUPERINTENDENT" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <SuperintendentNoticeForm />
          <PanelCard className="space-y-3">
            <h3 className="text-sm font-semibold">Attendance Corrections &amp; Visitor Passes</h3>
            {corrections.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded border border-[var(--border)] p-2.5 text-xs">
                <span>{c.reason} (→ {c.requested_status})</span>
                {c.status === "PENDING" ? (
                  <ErpActionButton label="Approve" payload={{ op: "DECIDE_ATTENDANCE_CORRECTION", correctionId: c.id, decision: "APPROVED" }} />
                ) : (
                  <StatusBadge tone="success">{c.status}</StatusBadge>
                )}
              </div>
            ))}
            {visitors.map((v) => (
              <div key={v.id} className="flex justify-between text-xs pt-2">
                <span>{v.visitor_name} visiting {v.host_name}</span>
                <span className="font-mono font-semibold">{v.pass_code}</span>
              </div>
            ))}
          </PanelCard>
        </div>
      )}
    </div>
  );
}
