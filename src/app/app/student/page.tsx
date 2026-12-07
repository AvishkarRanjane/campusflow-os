import React from "react";
import { redirect } from "next/navigation";
import { getDb, queryAll, queryOne } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import { InlineCallout, KpiTile, PanelCard, StatusBadge } from "@/components/ui/primitives";
import { ErpActionButton } from "@/components/erp/PortalActionWidgets";
import { HomeworkSubmitBox, LeaveAndCertQuickForms } from "@/components/erp/StudentParentClientPanels";

export default async function StudentPortalPage() {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (ctx.membership.portal_role !== "STUDENT") redirect("/app");

  const db = getDb();
  const instId = ctx.institution.id;
  const student = queryOne<{
    id: string; admission_no: string; full_name: string; academic_unit_id: string; section_batch_id: string; roll_no: string;
  }>(db, `SELECT id, admission_no, full_name, academic_unit_id, section_batch_id, roll_no FROM students WHERE institution_id = ? AND user_id = ?`, [instId, ctx.userId]);

  if (!student) {
    return <InlineCallout tone="warning" title="Profile Pending" message="Your student enrollment profile is awaiting Office registration." />;
  }

  const attendance = queryAll<{ id: string; attendance_date: string; status: string; capture_method: string }>(
    db, `SELECT id, attendance_date, status, capture_method FROM attendance_records WHERE institution_id = ? AND student_id = ? ORDER BY attendance_date DESC`, [instId, student.id],
  );
  const presentCount = attendance.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
  const attRate = attendance.length ? Math.round((presentCount / attendance.length) * 100) : 100;

  const homeworks = queryAll<{ id: string; title: string; description: string; due_date: string }>(
    db, `SELECT id, title, description, due_date FROM homework WHERE institution_id = ? AND section_batch_id = ?`, [instId, student.section_batch_id],
  );

  const marks = queryAll<{ id: string; exam_title: string; exam_status: string; subject_name: string; total_marks: number; grade_letter: string }>(
    db,
    `SELECT em.id, ex.title AS exam_title, ex.status AS exam_status, sub.name AS subject_name, em.total_marks, em.grade_letter
     FROM exam_marks em
     JOIN examinations ex ON ex.id = em.examination_id
     JOIN subjects sub ON sub.id = em.subject_id
     WHERE em.institution_id = ? AND em.student_id = ? AND ex.status = 'PUBLISHED'`,
    [instId, student.id],
  );

  const ledgers = queryAll<{ id: string; title: string; amount_due: number; concession_amount: number; amount_paid: number; status: string }>(
    db,
    `SELECT fl.id, fs.title, fl.amount_due, fl.concession_amount, fl.amount_paid, fl.status
     FROM fee_ledger fl JOIN fee_structures fs ON fs.id = fl.fee_structure_id
     WHERE fl.institution_id = ? AND fl.student_id = ?`,
    [instId, student.id],
  );

  const notices = queryAll<{ id: string; title: string; body: string; category: string }>(
    db, `SELECT id, title, body, category FROM notices WHERE institution_id = ? AND status = 'APPROVED' ORDER BY created_at DESC LIMIT 4`, [instId],
  );

  const routes = queryAll<{ id: string; route_name: string; vehicle_no: string; driver_name: string; pickup_time: string; drop_time: string; gps_status: string }>(
    db, `SELECT * FROM transport_routes WHERE institution_id = ?`, [instId],
  );

  const certs = queryAll<{ id: string; cert_type: string; purpose: string; status: string; certificate_no: string }>(
    db, `SELECT * FROM certificate_requests WHERE institution_id = ? AND student_id = ?`, [instId, student.id],
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Admission / Roll" value={student.admission_no} hint={`Roll ${student.roll_no} • ${ctx.modeVocab.modeLabel}`} />
        <KpiTile label="Attendance Summary" value={`${attRate}%`} hint={`${presentCount}/${attendance.length} sessions`} tone={attRate >= 75 ? "success" : "warning"} />
        <KpiTile label="Pending Homework" value={homeworks.length} hint="Active class assignments" />
        <KpiTile
          label="Pending Fee Balance"
          value={`₹${ledgers.reduce((s, l) => s + Math.max(0, l.amount_due - l.concession_amount - l.amount_paid), 0).toLocaleString("en-IN")}`}
          tone="primary"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Academics & Homework */}
        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">Academics &amp; Homework Submissions</h2>
          {homeworks.length === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)]">No homework assigned yet for your class.</p>
          ) : (
            homeworks.map((hw) => (
              <div key={hw.id} className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-xs">
                <div className="flex justify-between font-semibold">
                  <span>{hw.title}</span>
                  <span className="text-[var(--muted-foreground)]">Due {hw.due_date}</span>
                </div>
                <p className="mt-1 text-[var(--muted-foreground)]">{hw.description}</p>
                <HomeworkSubmitBox homeworkId={hw.id} studentId={student.id} />
              </div>
            ))
          )}
        </PanelCard>

        {/* Attendance Log + Correction Request */}
        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">Attendance Log (Read-Only)</h2>
          <div className="divide-y divide-[var(--border)] text-xs">
            {attendance.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2">
                <div>
                  <span className="font-mono font-semibold">{a.attendance_date}</span> • {a.capture_method}
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone={a.status === "PRESENT" ? "success" : a.status === "ABSENT" ? "danger" : "warning"}>
                    {a.status}
                  </StatusBadge>
                  {a.status !== "PRESENT" && (
                    <ErpActionButton
                      label="Request Correction"
                      variant="outline"
                      payload={{
                        op: "REQUEST_ATTENDANCE_CORRECTION",
                        attendanceRecordId: a.id,
                        requestedStatus: "PRESENT",
                        reason: "Student submitted correction request for review",
                      }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </PanelCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Examinations & Report Card */}
        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">{ctx.modeVocab.reportCardTitle} &amp; Results</h2>
          {marks.length === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)]">
              No published examination results yet. Results remain locked until Principal authorizes publication.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border)] text-xs">
              {marks.map((m) => (
                <div key={m.id} className="flex justify-between py-2">
                  <span>{m.exam_title} — <strong>{m.subject_name}</strong></span>
                  <span className="font-semibold tabular-nums">{m.total_marks}/100 ({m.grade_letter})</span>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        {/* Fees & Receipts */}
        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">Fees, Installments &amp; Receipts</h2>
          {ledgers.length === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)]">No fee dues assigned to your ledger yet.</p>
          ) : (
            <div className="divide-y divide-[var(--border)] text-xs">
              {ledgers.map((l) => {
                const bal = Math.max(0, l.amount_due - l.concession_amount - l.amount_paid);
                return (
                  <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <div className="font-semibold">{l.title}</div>
                      <div className="text-[var(--muted-foreground)] tabular-nums">
                        Paid ₹{l.amount_paid.toLocaleString()} / ₹{(l.amount_due - l.concession_amount).toLocaleString()}
                      </div>
                    </div>
                    {bal > 0 ? (
                      <ErpActionButton
                        label={`Pay ₹${bal.toLocaleString()}`}
                        variant="accent"
                        payload={{ op: "PAY_FEE", ledgerId: l.id, studentId: student.id, amount: bal, mode: "ONLINE" }}
                      />
                    ) : (
                      <StatusBadge tone="success">PAID</StatusBadge>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </PanelCard>
      </div>

      <LeaveAndCertQuickForms studentId={student.id} />

      <div className="grid gap-6 lg:grid-cols-2">
        <PanelCard className="space-y-2 text-xs">
          <h3 className="text-sm font-semibold">{ctx.modeVocab.transportLabel} &amp; Notices</h3>
          {routes.map((r) => (
            <div key={r.id} className="rounded border border-[var(--border)] bg-[var(--background)] p-2.5">
              <div className="font-semibold">{r.route_name} ({r.vehicle_no})</div>
              <div className="text-[var(--muted-foreground)]">Driver: {r.driver_name} • Pickup {r.pickup_time} • GPS: {r.gps_status}</div>
            </div>
          ))}
          {notices.map((n) => (
            <div key={n.id} className="border-t border-[var(--border)] pt-2">
              <div className="font-semibold">{n.title}</div>
              <div className="text-[var(--muted-foreground)]">{n.body}</div>
            </div>
          ))}
        </PanelCard>

        <PanelCard className="space-y-2 text-xs">
          <h3 className="text-sm font-semibold">Digital Document Vault &amp; Certificates</h3>
          <div className="divide-y divide-[var(--border)]">
            {certs.map((c) => (
              <div key={c.id} className="flex justify-between py-2">
                <span>{c.cert_type} ({c.purpose})</span>
                <StatusBadge tone={c.status === "DISPATCHED" ? "success" : "warning"}>
                  {c.certificate_no || c.status}
                </StatusBadge>
              </div>
            ))}
          </div>
        </PanelCard>
      </div>
    </div>
  );
}
