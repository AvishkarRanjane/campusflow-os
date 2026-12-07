import React from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb, queryAll } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import { canPublishResults } from "@/lib/rbac";
import { KpiTile, PanelCard, StatusBadge } from "@/components/ui/primitives";
import { ErpActionButton } from "@/components/erp/PortalActionWidgets";
import { SuperintendentNoticeForm } from "@/components/erp/OfficeClientPanels";

export default async function LeadershipPortalPage() {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");

  const db = getDb();
  const instId = ctx.institution.id;
  const students = queryAll<{ id: string }>(db, `SELECT id FROM students WHERE institution_id = ?`, [instId]);
  const faculty = queryAll<{ id: string }>(db, `SELECT id FROM institution_memberships WHERE institution_id = ? AND portal_role IN ('TEACHER','HOD','SUPERVISOR')`, [instId]);
  const corrections = queryAll<{ id: string; reason: string; requested_status: string; status: string }>(
    db, `SELECT id, reason, requested_status, status FROM attendance_corrections WHERE institution_id = ?`, [instId],
  );
  const exams = queryAll<{ id: string; title: string; exam_type: string; exam_date: string; status: string }>(
    db, `SELECT * FROM examinations WHERE institution_id = ?`, [instId],
  );
  const topics = queryAll<{ completed: number }>(db, `SELECT completed FROM syllabus_topics WHERE institution_id = ?`, [instId]);
  const leaves = queryAll<{ id: string; applicant_type: string; leave_type: string; from_date: string; reason: string; status: string }>(
    db, `SELECT id, applicant_type, leave_type, from_date, reason, status FROM leave_requests WHERE institution_id = ?`, [instId],
  );
  const grievances = queryAll<{ id: string; category: string; subject: string; description: string; status: string }>(
    db, `SELECT id, category, subject, description, status FROM grievances WHERE institution_id = ?`, [instId],
  );
  const adminUsers = queryAll<{ user_id: string; name: string }>(
    db, `SELECT m.user_id, u.name FROM institution_memberships m JOIN "user" u ON u.id = m.user_id WHERE m.institution_id = ? AND m.portal_role = 'INSTITUTION_ADMIN'`, [instId],
  );

  const canPublish = canPublishResults(ctx.membership, Boolean(ctx.config.allowTeacherPublishResults));
  const syllabusPct = topics.length ? Math.round((topics.filter((t) => t.completed === 1).length / topics.length) * 100) : 100;

  return (
    <div className="space-y-6">
      <div
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-white p-4"
        style={{ borderLeftWidth: "5px", borderLeftColor: ctx.institution.primary_color || "#0F4C5C" }}
      >
        <div className="flex items-center gap-3">
          {ctx.institution.logo_data_url ? (
            <Image
              unoptimized
              src={ctx.institution.logo_data_url}
              alt={ctx.institution.name}
              width={48}
              height={48}
              className="h-12 w-12 rounded-lg border border-[var(--border)] bg-white object-cover"
            />
          ) : (
            <div
              className="flex h-12 w-12 items-center justify-center rounded-lg text-sm font-bold text-white"
              style={{ backgroundColor: ctx.institution.primary_color || "#0F4C5C" }}
            >
              {ctx.institution.logo_text || "CF"}
            </div>
          )}
          <div>
            <h2 className="font-display text-lg font-bold">{ctx.institution.name}</h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              {ctx.institution.institution_code ? `${ctx.institution.institution_code} • ` : ""}
              AY {ctx.institution.academic_year || "2026-27"}
              {ctx.institution.address ? ` • ${ctx.institution.address}` : ""}
            </p>
          </div>
        </div>
        {ctx.membership.portal_role === "PRINCIPAL" && (
          <Link
            href="/app/institution-admin/studio"
            className="rounded-lg px-3.5 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: ctx.institution.primary_color || "#0F4C5C" }}
          >
            Manage Staff, Students &amp; Settings -&gt;
          </Link>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Total Students" value={students.length} hint={ctx.modeVocab.modeLabel} />
        <KpiTile label="Academic Faculty" value={faculty.length} hint={`Role scope: ${ctx.membership.portal_role}`} />
        <KpiTile label="Syllabus Completion" value={`${syllabusPct}%`} tone="primary" />
        <KpiTile label="Pending Approvals" value={corrections.filter((c) => c.status === "PENDING").length + leaves.filter((l) => l.status !== "APPROVED" && l.status !== "REJECTED").length} tone="warning" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Examination Supervision & Publication Lock */}
        <PanelCard className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Examination Supervision &amp; Result Lock</h2>
            <StatusBadge tone={canPublish ? "success" : "neutral"}>{canPublish ? "Final Authority" : "View Scope"}</StatusBadge>
          </div>
          <div className="divide-y divide-[var(--border)] text-xs">
            {exams.map((ex) => (
              <div key={ex.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <div className="font-semibold">{ex.title}</div>
                  <div className="text-[var(--muted-foreground)]">{ex.exam_type} • {ex.exam_date}</div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone={ex.status === "PUBLISHED" ? "success" : "warning"}>{ex.status}</StatusBadge>
                  {canPublish && ex.status !== "PUBLISHED" && (
                    <ErpActionButton
                      label="Authorize & Publish"
                      variant="accent"
                      payload={{ op: "PUBLISH_RESULTS", examinationId: ex.id }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </PanelCard>

        {/* Attendance Correction Approvals */}
        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">Attendance Correction Approvals</h2>
          <div className="divide-y divide-[var(--border)] text-xs">
            {corrections.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <div className="font-semibold">Requested → {c.requested_status}</div>
                  <div className="text-[var(--muted-foreground)]">{c.reason}</div>
                </div>
                {c.status === "PENDING" ? (
                  <div className="flex gap-1.5">
                    <ErpActionButton label="Approve" payload={{ op: "DECIDE_ATTENDANCE_CORRECTION", correctionId: c.id, decision: "APPROVED" }} />
                    <ErpActionButton label="Reject" variant="danger" payload={{ op: "DECIDE_ATTENDANCE_CORRECTION", correctionId: c.id, decision: "REJECTED" }} />
                  </div>
                ) : (
                  <StatusBadge tone={c.status === "APPROVED" ? "success" : "danger"}>{c.status}</StatusBadge>
                )}
              </div>
            ))}
          </div>
        </PanelCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Leave & Grievance Welfare */}
        <PanelCard className="space-y-3">
          <h2 className="text-base font-semibold">Leave Approvals &amp; Student Welfare</h2>
          <div className="divide-y divide-[var(--border)] text-xs">
            {leaves.map((lv) => (
              <div key={lv.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <div className="font-semibold">{lv.applicant_type} {lv.leave_type} ({lv.from_date})</div>
                  <div className="text-[var(--muted-foreground)]">{lv.reason}</div>
                </div>
                {lv.status !== "APPROVED" && lv.status !== "REJECTED" ? (
                  <ErpActionButton label="Approve" payload={{ op: "DECIDE_LEAVE", leaveId: lv.id, decision: "APPROVED" }} />
                ) : (
                  <StatusBadge tone="success">{lv.status}</StatusBadge>
                )}
              </div>
            ))}
            {grievances.map((g) => (
              <div key={g.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <div className="font-semibold">Grievance: {g.subject}</div>
                  <div className="text-[var(--muted-foreground)]">{g.description}</div>
                </div>
                {g.status === "OPEN" ? (
                  <ErpActionButton
                    label="Resolve"
                    variant="outline"
                    payload={{ op: "RESOLVE_GRIEVANCE", grievanceId: g.id, resolutionNote: "Reviewed by Principal office." }}
                  />
                ) : (
                  <StatusBadge tone="success">{g.status}</StatusBadge>
                )}
              </div>
            ))}
          </div>
        </PanelCard>

        {/* Notices + Scoped Admin Support Grant */}
        <div className="space-y-4">
          <SuperintendentNoticeForm />
          {ctx.membership.portal_role === "PRINCIPAL" && adminUsers[0] && (
            <PanelCard className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">Scoped PII Support Grant (Admin Security Gate)</div>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Temporarily authorize {adminUsers[0].name} (2 hours) to troubleshoot medical/ID vault records with full audit logging.
                </p>
              </div>
              <ErpActionButton
                label="Grant 2h Support Access"
                variant="outline"
                payload={{
                  op: "GRANT_SCOPED_SUPPORT",
                  targetUserId: adminUsers[0].user_id,
                  reason: "Principal-authorized troubleshooting window",
                  hours: 2,
                }}
              />
            </PanelCard>
          )}
        </div>
      </div>
    </div>
  );
}
