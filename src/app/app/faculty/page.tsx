import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb, queryAll } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import { InlineCallout, KpiTile, PanelCard, StatusBadge } from "@/components/ui/primitives";
import { ErpActionButton } from "@/components/erp/PortalActionWidgets";
import {
  ClassTeacherStudentPanel,
  FacultyAttendanceBoard,
  FacultyHomeworkForm,
  FacultyMarksEntryForm,
} from "@/components/erp/FacultyClientPanels";

export default async function FacultyDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ assignment?: string }>;
}) {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (ctx.membership.portal_role !== "TEACHER") redirect("/app");

  const db = getDb();
  const instId = ctx.institution.id;
  const sp = await searchParams;

  const assignments = queryAll<{
    id: string;
    academic_unit_id: string;
    section_batch_id: string;
    subject_id: string;
    section_name: string;
    subject_name: string;
    unit_name: string;
  }>(
    db,
    `SELECT ta.id, sb.academic_unit_id, ta.section_batch_id, ta.subject_id, sb.name AS section_name, sub.name AS subject_name, au.name AS unit_name
     FROM teacher_assignments ta
     JOIN section_batches sb ON sb.id = ta.section_batch_id
     JOIN academic_units au ON au.id = sb.academic_unit_id
     JOIN subjects sub ON sub.id = ta.subject_id
     WHERE ta.institution_id = ? AND ta.teacher_user_id = ?`,
    [instId, ctx.userId],
  );

  const activeAssignment =
    assignments.find((a) => a.id === sp.assignment) || assignments[0] || null;
  const primaryUnit = activeAssignment?.academic_unit_id || "";
  const primarySec = activeAssignment?.section_batch_id || "";
  const primarySub = activeAssignment?.subject_id || "";

  const students = primarySec
    ? queryAll<{ id: string; roll_no: string; full_name: string; login_id: string; parent_name: string; parent_mobile: string }>(
        db,
        `SELECT id, roll_no, full_name, login_id, parent_name, parent_mobile FROM students WHERE institution_id = ? AND section_batch_id = ? ORDER BY roll_no ASC`,
        [instId, primarySec],
      )
    : [];

  const topics = primarySub
    ? queryAll<{ id: string; chapter_name: string; topic_title: string; completed: number }>(
        db,
        `SELECT id, chapter_name, topic_title, completed FROM syllabus_topics WHERE institution_id = ? AND subject_id = ?`,
        [instId, primarySub],
      )
    : [];

  const exams = queryAll<{ id: string; title: string }>(
    db,
    `SELECT id, title FROM examinations WHERE institution_id = ?`,
    [instId],
  );

  const subjects = queryAll<{ id: string; name: string }>(
    db,
    `SELECT DISTINCT sub.id, sub.name FROM teacher_assignments ta JOIN subjects sub ON sub.id = ta.subject_id WHERE ta.teacher_user_id = ? AND ta.institution_id = ?`,
    [ctx.userId, instId],
  );

  const leaves = queryAll<{ id: string; leave_type: string; from_date: string; to_date: string; reason: string; status: string }>(
    db,
    `SELECT id, leave_type, from_date, to_date, reason, status FROM leave_requests WHERE institution_id = ? AND applicant_type = 'STUDENT'`,
    [instId],
  );

  const ptms = queryAll<{ id: string; slot_date: string; time_range: string; mode: string; agenda: string; status: string }>(
    db,
    `SELECT id, slot_date, time_range, mode, agenda, status FROM ptm_slots WHERE institution_id = ? AND teacher_user_id = ?`,
    [instId, ctx.userId],
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Assigned Subjects" value={assignments.length} hint={activeAssignment ? `${activeAssignment.unit_name} · ${activeAssignment.section_name}` : "Unassigned"} tone="primary" />
        <KpiTile label="Class Roster" value={students.length} hint={`${ctx.modeVocab.leadTitle} scope`} />
        <KpiTile label="Syllabus Topics" value={`${topics.filter((t) => t.completed === 1).length}/${topics.length}`} hint="Completed" tone="success" />
        <KpiTile label="Pending Leave Reviews" value={leaves.filter((l) => l.status === "PENDING").length} hint="Student medical notes" />
      </div>

      {assignments.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {assignments.map((a) => (
            <Link
              key={a.id}
              href={`/app/faculty?assignment=${a.id}`}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                a.id === activeAssignment?.id
                  ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                  : "border-[var(--border)] bg-white text-[var(--foreground)]"
              }`}
            >
              {a.unit_name} · {a.section_name} — {a.subject_name}
            </Link>
          ))}
        </div>
      )}

      {!activeAssignment ? (
        <InlineCallout
          tone="warning"
          title="No Classes Assigned Yet"
          message="Your Institution Admin has not assigned a Standard/Course or Subject to your profile yet. Once assigned in Admin Studio -> Staff & Assignments, your live student roster appears here and in the Mobile App automatically."
        />
      ) : (
        <>
          <FacultyAttendanceBoard students={students} sectionBatchId={primarySec} subjectId={primarySub} />

          <div className="grid gap-6 lg:grid-cols-2">
            <FacultyMarksEntryForm exams={exams} students={students} subjects={subjects} />
            <FacultyHomeworkForm sectionBatchId={primarySec} subjectId={primarySub} />
          </div>

          <ClassTeacherStudentPanel
            academicUnitId={primaryUnit}
            unitName={activeAssignment.unit_name}
            sectionBatchId={primarySec}
            sectionName={activeAssignment.section_name}
            students={students}
          />
        </>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <PanelCard className="space-y-3">
          <h3 className="text-base font-semibold">Syllabus Topic Tracker</h3>
          <div className="divide-y divide-[var(--border)] text-xs">
            {topics.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <div className="font-semibold">{t.chapter_name}</div>
                  <div className="text-[var(--muted-foreground)]">{t.topic_title}</div>
                </div>
                <ErpActionButton
                  label={t.completed === 1 ? "Completed" : "Mark Done"}
                  variant={t.completed === 1 ? "outline" : "primary"}
                  payload={{ op: "TOGGLE_SYLLABUS", topicId: t.id, completed: t.completed !== 1 }}
                />
              </div>
            ))}
          </div>
        </PanelCard>

        <PanelCard className="space-y-3">
          <h3 className="text-base font-semibold">Student Medical Leaves &amp; PTM Slots</h3>
          <div className="divide-y divide-[var(--border)] text-xs">
            {leaves.map((lv) => (
              <div key={lv.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <div className="font-semibold">{lv.leave_type}: {lv.from_date} to {lv.to_date}</div>
                  <div className="text-[var(--muted-foreground)]">{lv.reason}</div>
                </div>
                {lv.status === "PENDING" ? (
                  <ErpActionButton
                    label="Review & Endorse"
                    payload={{ op: "DECIDE_LEAVE", leaveId: lv.id, decision: "REVIEWED" }}
                  />
                ) : (
                  <StatusBadge tone="success">{lv.status}</StatusBadge>
                )}
              </div>
            ))}
            {ptms.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2">
                <span>PTM {p.slot_date} • {p.time_range} ({p.mode})</span>
                <StatusBadge tone={p.status === "BOOKED" ? "success" : "primary"}>{p.status}</StatusBadge>
              </div>
            ))}
          </div>
        </PanelCard>
      </div>
    </div>
  );
}
