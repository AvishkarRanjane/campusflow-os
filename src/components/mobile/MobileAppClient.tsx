"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileText,
  Home,
  LogOut,
  Monitor,
  RefreshCw,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import type { MobileStatePayload } from "@/lib/erp/mobile-queries";
import { Button, InlineCallout, StatusBadge } from "@/components/ui/primitives";
import { runErpOp } from "@/components/erp/PortalActionWidgets";

type TabDef = { id: string; label: string; icon: React.ComponentType<{ className?: string }> };

function roleTabsFor(state: MobileStatePayload): TabDef[] {
  if (state.teacher) {
    return [
      { id: "t_classes", label: "Classes", icon: BookOpen },
      { id: "t_att", label: "Attendance", icon: ClipboardCheck },
      { id: "t_hw", label: "Homework", icon: FileText },
      { id: "notices", label: "Notices", icon: Bell },
    ];
  }
  if (state.studentPortal) {
    return [
      { id: "s_overview", label: "Overview", icon: Home },
      { id: "s_academics", label: "Academics", icon: BookOpen },
      { id: "s_fees", label: "Fees", icon: CreditCard },
      { id: "s_requests", label: "Requests", icon: FileText },
    ];
  }
  if (state.office) {
    return [
      { id: "o_desk", label: "Desk", icon: Briefcase },
      { id: "o_adm", label: "Admissions", icon: Users },
      { id: "o_fin", label: "Fees & Docs", icon: CreditCard },
      { id: "notices", label: "Notices", icon: Bell },
    ];
  }
  if (state.admin) {
    return [
      { id: "a_status", label: "Status", icon: Settings },
      { id: "a_campus", label: "Campus", icon: BookOpen },
      { id: "a_people", label: "Directory", icon: Users },
      { id: "notices", label: "Notices", icon: Bell },
    ];
  }
  return [
    { id: "l_pulse", label: "Pulse", icon: ShieldCheck },
    { id: "l_approvals", label: "Approvals", icon: CheckCircle2 },
    { id: "l_exams", label: "Exams", icon: FileText },
    { id: "l_broadcast", label: "Broadcast", icon: Bell },
  ];
}

export function MobileAppClient({ initialState }: { initialState: MobileStatePayload }) {
  const router = useRouter();
  const [state, setState] = useState<MobileStatePayload>(initialState);
  const tabs = roleTabsFor(state);
  const [selectedTab, setSelectedTab] = useState<string>(tabs[0]?.id ?? "notices");
  const activeTab = tabs.some((t) => t.id === selectedTab) ? selectedTab : (tabs[0]?.id ?? "notices");
  const setActiveTab = setSelectedTab;
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedTime, setLastSyncedTime] = useState<string>("Live");
  const [selectedChildId, setSelectedChildId] = useState<string>(
    initialState.studentPortal?.activeChild?.id ?? "",
  );
  const [toast, setToast] = useState<string>("");
  const [errMsg, setErrMsg] = useState<string>("");
  const [busyOp, setBusyOp] = useState(false);

  // Teacher state
  const [selectedAssignIdx, setSelectedAssignIdx] = useState(0);
  const [attDate, setAttDate] = useState("2026-12-07");
  const [attMethod, setAttMethod] = useState<"MANUAL" | "RFID" | "FACE">("MANUAL");
  const [hwTitle, setHwTitle] = useState("");
  const [hwDesc, setHwDesc] = useState("");
  const [hwDue, setHwDue] = useState("2026-12-15");

  // Student / Parent state
  const [hwSubText, setHwSubText] = useState<Record<string, string>>({});
  const [leaveReason, setLeaveReason] = useState("");
  const [certType, setCertType] = useState<"BONAFIDE" | "TRANSFER" | "LEAVING" | "CHARACTER">("BONAFIDE");
  const [certPurpose, setCertPurpose] = useState("");

  // Leadership broadcast state
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");

  const pullLatestState = useCallback(
    async (childOverride?: string) => {
      try {
        const cid = childOverride ?? selectedChildId;
        const url = cid ? `/api/mobile/state?childId=${encodeURIComponent(cid)}` : "/api/mobile/state";
        const res = await fetch(url, { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/mobile/login");
          return;
        }
        if (res.ok) {
          const next = (await res.json()) as MobileStatePayload;
          setState(next);
          setLastSyncedTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
        }
      } catch {
        // Keep last good state silently during brief network blips
      }
    },
    [router, selectedChildId],
  );

  const syncNow = useCallback(
    async (childOverride?: string) => {
      setSyncing(true);
      try {
        await pullLatestState(childOverride);
      } finally {
        setSyncing(false);
      }
    },
    [pullLatestState],
  );

  // Immediate async mount sync + background 8s poll so Admin Studio edits appear live
  useEffect(() => {
    const bootTimer = setTimeout(() => {
      void pullLatestState();
    }, 0);
    const timer = setInterval(() => {
      void pullLatestState();
    }, 8000);
    return () => {
      clearTimeout(bootTimer);
      clearInterval(timer);
    };
  }, [pullLatestState]);

  const handleOp = async (payload: Record<string, unknown>, successText: string) => {
    setBusyOp(true);
    setErrMsg("");
    setToast("");
    try {
      await runErpOp(payload);
      setToast(successText);
      await syncNow();
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusyOp(false);
    }
  };

  const handleSignOut = async () => {
    await authClient.signOut();
    router.replace("/mobile/login");
    router.refresh();
  };

  const brandPrimary = state.branding.primaryColor || "#0F4C5C";
  const activeAssignment = state.teacher?.assignments[selectedAssignIdx] ?? state.teacher?.assignments[0] ?? null;
  const scopedStudents =
    activeAssignment && state.teacher
      ? state.teacher.students.filter((s) => s.section_batch_id === activeAssignment.section_batch_id)
      : [];

  return (
    <div className="min-h-screen bg-[#ECEFE9] text-[var(--foreground)]">
      <div className="mx-auto flex min-h-screen max-w-md flex-col border-x border-[var(--border)] bg-[var(--background)] shadow-sm">
        {/* Live-Branded Mobile Header */}
        <header
          className="sticky top-0 z-20 px-4 pb-3 pt-4 text-white shadow-sm"
          style={{ backgroundColor: brandPrimary }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 font-mono text-xs font-bold tracking-wider text-white ring-1 ring-white/25">
                {state.branding.logoText}
              </div>
              <div className="min-w-0">
                <h1 className="truncate font-display text-base font-bold leading-tight">
                  {state.branding.name}
                </h1>
                <div className="flex items-center gap-1.5 text-[11px] text-white/80">
                  <span>{state.modeVocab.modeLabel}</span>
                  {state.branding.city ? <span>• {state.branding.city}</span> : null}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => void syncNow()}
                title="Sync live campus configuration & data"
                className="inline-flex h-8 items-center gap-1 rounded-full bg-white/15 px-2.5 text-[11px] font-medium text-white hover:bg-white/25"
              >
                <RefreshCw className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`} />
                <span>{syncing ? "Syncing" : lastSyncedTime}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                aria-label="Sign out"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between rounded-lg bg-black/15 px-3 py-1.5 text-xs">
            <div className="truncate">
              <span className="font-semibold">{state.user.name}</span>
              <span className="ml-1.5 text-white/75">
                ({state.user.officeWorkspace !== "NONE"
                  ? state.user.officeWorkspace.replaceAll("_", " ")
                  : state.user.designation || state.user.portalRole})
              </span>
            </div>
            <Link
              href="/app"
              className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-white/90 underline-offset-2 hover:underline"
            >
              <Monitor className="h-3 w-3" /> Desktop
            </Link>
          </div>
        </header>

        {/* Scrollable Content Body */}
        <main className="flex-1 space-y-4 overflow-y-auto px-4 pb-24 pt-4">
          {toast && <InlineCallout tone="success" title="Synced" message={toast} />}
          {errMsg && <InlineCallout tone="danger" title="Action blocked" message={errMsg} />}

          {/* ---------------- TEACHER MOBILE ---------------- */}
          {state.teacher && activeTab === "t_classes" && (
            <div className="space-y-3">
              <h2 className="font-display text-base font-bold">My Assigned {state.modeVocab.sectionPlural} &amp; Subjects</h2>
              {state.teacher.assignments.length === 0 ? (
                <InlineCallout
                  tone="info"
                  title="No classes assigned yet"
                  message="Ask your Institution Admin to assign standards/courses and subjects to your account in Admin Studio -> Staff, Teachers & Assignments."
                />
              ) : (
                state.teacher.assignments.map((a, idx) => (
                  <div
                    key={a.id}
                    className="rounded-xl border border-[var(--border)] bg-white p-3.5 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold">
                          {a.unit_name} — {a.section_name}
                        </div>
                        <div className="text-xs text-[var(--muted-foreground)]">
                          {a.subject_code} • {a.subject_name}
                        </div>
                      </div>
                      {a.is_class_lead === 1 && <StatusBadge tone="accent">Class Lead</StatusBadge>}
                    </div>
                    <div className="mt-2.5 flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedAssignIdx(idx);
                          setActiveTab("t_att");
                        }}
                      >
                        Take Attendance
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedAssignIdx(idx);
                          setActiveTab("t_hw");
                        }}
                      >
                        Post Homework
                      </Button>
                    </div>
                  </div>
                ))
              )}

              {state.teacher.examinations.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                    Active Examinations
                  </h3>
                  {state.teacher.examinations.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                      <div>
                        <div className="font-semibold">{ex.title}</div>
                        <div className="text-[var(--muted-foreground)]">{ex.exam_date}</div>
                      </div>
                      <StatusBadge tone={ex.status === "PUBLISHED" ? "success" : "accent"}>{ex.status}</StatusBadge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {state.teacher && activeTab === "t_att" && (
            <div className="space-y-3">
              <h2 className="font-display text-base font-bold">Mobile Attendance Register</h2>
              {state.teacher.assignments.length === 0 ? (
                <InlineCallout tone="warning" title="No class assigned" message="Assign a class in Admin Studio before marking mobile attendance." />
              ) : (
                <>
                  <select
                    value={selectedAssignIdx}
                    onChange={(e) => setSelectedAssignIdx(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 text-xs font-medium"
                  >
                    {state.teacher.assignments.map((a, idx) => (
                      <option key={a.id} value={idx}>
                        {a.unit_name} ({a.section_name}) — {a.subject_name}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={attDate}
                      onChange={(e) => setAttDate(e.target.value)}
                      className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-xs"
                    />
                    <select
                      value={attMethod}
                      onChange={(e) => setAttMethod(e.target.value as typeof attMethod)}
                      className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-xs"
                    >
                      <option value="MANUAL">Manual Call</option>
                      <option value="RFID">RFID Sync</option>
                      <option value="FACE">Face Review</option>
                    </select>
                  </div>

                  {scopedStudents.length === 0 ? (
                    <InlineCallout tone="info" title="No students enrolled" message="Add students to this division from Admin Studio -> Students & Parents." />
                  ) : (
                    <div className="space-y-2">
                      {scopedStudents.map((stu) => {
                        const latest = state.teacher?.todayAttendance.find(
                          (a) => a.student_id === stu.id && a.attendance_date === attDate,
                        );
                        return (
                          <div key={stu.id} className="rounded-xl border border-[var(--border)] bg-white p-3">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="text-sm font-semibold">{stu.full_name}</div>
                                <div className="font-mono text-[11px] text-[var(--muted-foreground)]">
                                  Roll {stu.roll_no} • {stu.admission_no}
                                </div>
                              </div>
                              {latest && (
                                <StatusBadge tone={latest.status === "ABSENT" ? "danger" : "success"}>
                                  {latest.status}
                                </StatusBadge>
                              )}
                            </div>
                            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                              {(["PRESENT", "ABSENT", "LATE"] as const).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={busyOp || !activeAssignment}
                                  onClick={() =>
                                    activeAssignment &&
                                    void handleOp(
                                      {
                                        op: "MARK_ATTENDANCE",
                                        studentId: stu.id,
                                        sectionBatchId: activeAssignment.section_batch_id,
                                        subjectId: activeAssignment.subject_id,
                                        attendanceDate: attDate,
                                        status: st,
                                        captureMethod: attMethod,
                                      },
                                      `${stu.full_name} marked ${st}.`,
                                    )
                                  }
                                  className="min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--muted)] px-2 text-xs font-semibold hover:bg-white"
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {state.teacher && activeTab === "t_hw" && (
            <div className="space-y-4">
              <h2 className="font-display text-base font-bold">Publish Homework / Assignment</h2>
              {!activeAssignment ? (
                <InlineCallout tone="info" title="No class assigned" message="Assign a class in Admin Studio first." />
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleOp(
                      {
                        op: "CREATE_HOMEWORK",
                        sectionBatchId: activeAssignment.section_batch_id,
                        subjectId: activeAssignment.subject_id,
                        title: hwTitle,
                        description: hwDesc,
                        dueDate: hwDue,
                      },
                      `Homework "${hwTitle}" pushed to student & parent mobile apps.`,
                    ).then(() => {
                      setHwTitle("");
                      setHwDesc("");
                    });
                  }}
                  className="space-y-2.5 rounded-xl border border-[var(--border)] bg-white p-3.5"
                >
                  <div className="text-xs font-medium text-[var(--primary)]">
                    Target: {activeAssignment.unit_name} • {activeAssignment.section_name} ({activeAssignment.subject_name})
                  </div>
                  <input
                    required
                    value={hwTitle}
                    onChange={(e) => setHwTitle(e.target.value)}
                    placeholder="Homework title"
                    className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
                  />
                  <input
                    type="date"
                    value={hwDue}
                    onChange={(e) => setHwDue(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
                  />
                  <textarea
                    required
                    rows={3}
                    value={hwDesc}
                    onChange={(e) => setHwDesc(e.target.value)}
                    placeholder="Instructions for students..."
                    className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
                  />
                  <Button type="submit" variant="primary" size="md" className="w-full" disabled={busyOp}>
                    Publish to Mobile &amp; Web Portals
                  </Button>
                </form>
              )}

              <div className="space-y-2">
                {state.teacher.homeworks.map((h) => (
                  <div key={h.id} className="rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>{h.title}</span>
                      <span className="text-[var(--muted-foreground)]">Due {h.due_date}</span>
                    </div>
                    <p className="mt-1 text-[var(--muted-foreground)]">{h.subject_name} — {h.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ---------------- STUDENT / PARENT MOBILE ---------------- */}
          {state.studentPortal && (
            <>
              {state.studentPortal.isParent && state.studentPortal.children.length > 0 && (
                <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--border)] bg-white p-2.5">
                  {state.studentPortal.children.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setSelectedChildId(ch.id);
                        void syncNow(ch.id);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        state.studentPortal?.activeChild?.id === ch.id
                          ? "bg-[var(--primary)] text-white"
                          : "bg-[var(--muted)] text-[var(--foreground)]"
                      }`}
                    >
                      {ch.full_name}
                    </button>
                  ))}
                </div>
              )}

              {!state.studentPortal.activeChild ? (
                <InlineCallout
                  tone="info"
                  title="No student profile linked yet"
                  message="Ask your Institution Admin to enroll your student record or verify your guardian link in Admin Studio -> Students & Parents."
                />
              ) : (
                <>
                  {activeTab === "s_overview" && (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-[var(--border)] bg-white p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="font-display text-base font-bold">
                              {state.studentPortal.activeChild.full_name}
                            </div>
                            <div className="text-xs text-[var(--muted-foreground)]">
                              {state.studentPortal.activeChild.unit_name} • {state.studentPortal.activeChild.section_name} • Roll {state.studentPortal.activeChild.roll_no}
                            </div>
                          </div>
                          <StatusBadge tone="primary">{state.studentPortal.activeChild.admission_no}</StatusBadge>
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                          <div className="rounded-lg bg-[var(--muted)] p-2">
                            <div className="font-mono text-lg font-bold text-[#15803D]">
                              {state.studentPortal.attendanceSummary.percentage}%
                            </div>
                            <div className="text-[11px] text-[var(--muted-foreground)]">Attendance</div>
                          </div>
                          <div className="rounded-lg bg-[var(--muted)] p-2">
                            <div className="font-mono text-lg font-bold">
                              {state.studentPortal.homeworks.length}
                            </div>
                            <div className="text-[11px] text-[var(--muted-foreground)]">Homework</div>
                          </div>
                          <div className="rounded-lg bg-[var(--muted)] p-2">
                            <div className="font-mono text-lg font-bold text-[#B45309]">
                              ₹
                              {state.studentPortal.feeLedgers
                                .reduce((s, f) => s + Math.max(0, f.amount_due - f.concession_amount - f.amount_paid), 0)
                                .toLocaleString("en-IN")}
                            </div>
                            <div className="text-[11px] text-[var(--muted-foreground)]">Pending Fee</div>
                          </div>
                        </div>
                      </div>

                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                        Recent Attendance Events
                      </h3>
                      {state.studentPortal.attendance.length === 0 ? (
                        <div className="rounded-xl border border-[var(--border)] bg-white p-3 text-xs text-[var(--muted-foreground)]">
                          No attendance logs recorded yet.
                        </div>
                      ) : (
                        state.studentPortal.attendance.slice(0, 6).map((a) => (
                          <div key={a.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                            <div>
                              <div className="font-semibold">{a.subject_name}</div>
                              <div className="text-[var(--muted-foreground)]">{a.attendance_date} • {a.capture_method}</div>
                            </div>
                            <StatusBadge tone={a.status === "ABSENT" ? "danger" : a.status === "LATE" ? "warning" : "success"}>
                              {a.status}
                            </StatusBadge>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {activeTab === "s_academics" && (
                    <div className="space-y-4">
                      <h2 className="font-display text-base font-bold">Homework &amp; Exam Results</h2>
                      {state.studentPortal.homeworks.map((h) => (
                        <div key={h.id} className="rounded-xl border border-[var(--border)] bg-white p-3.5 text-xs">
                          <div className="flex justify-between font-semibold">
                            <span>{h.title}</span>
                            <span className="text-[var(--muted-foreground)]">Due {h.due_date}</span>
                          </div>
                          <p className="mt-1 text-[var(--muted-foreground)]">{h.subject_name} — {h.description}</p>
                          {!state.studentPortal?.isParent && (
                            <div className="mt-2.5 flex gap-2">
                              <input
                                value={hwSubText[h.id] || ""}
                                onChange={(e) => setHwSubText((p) => ({ ...p, [h.id]: e.target.value }))}
                                placeholder="Paste answer or note..."
                                className="flex-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs"
                              />
                              <Button
                                size="sm"
                                variant="primary"
                                disabled={busyOp || !(hwSubText[h.id] || "").trim()}
                                onClick={() =>
                                  state.studentPortal?.activeChild &&
                                  void handleOp(
                                    {
                                      op: "SUBMIT_HOMEWORK",
                                      homeworkId: h.id,
                                      studentId: state.studentPortal.activeChild.id,
                                      content: hwSubText[h.id],
                                    },
                                    `Submitted answer for ${h.title}.`,
                                  )
                                }
                              >
                                Submit
                              </Button>
                            </div>
                          )}
                        </div>
                      ))}

                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                        Published Report Cards
                      </h3>
                      {state.studentPortal.marks.length === 0 ? (
                        <div className="rounded-xl border border-[var(--border)] bg-white p-3 text-xs text-[var(--muted-foreground)]">
                          No published examination results yet.
                        </div>
                      ) : (
                        state.studentPortal.marks.map((m) => (
                          <div key={m.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                            <div>
                              <div className="font-semibold">{m.subject_name} ({m.subject_code})</div>
                              <div className="text-[var(--muted-foreground)]">{m.exam_title} • Total {m.total_marks}</div>
                            </div>
                            <StatusBadge tone="success">Grade {m.grade_letter}</StatusBadge>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {activeTab === "s_fees" && (
                    <div className="space-y-3">
                      <h2 className="font-display text-base font-bold">Fee Ledger &amp; Instant Receipts</h2>
                      {state.studentPortal.feeLedgers.length === 0 ? (
                        <InlineCallout tone="info" title="No fee dues posted" message="Fee structures configured by your Admin appear here automatically." />
                      ) : (
                        state.studentPortal.feeLedgers.map((fl) => {
                          const balance = Math.max(0, fl.amount_due - fl.concession_amount - fl.amount_paid);
                          return (
                            <div key={fl.id} className="rounded-xl border border-[var(--border)] bg-white p-3.5 text-xs">
                              <div className="flex items-center justify-between">
                                <div className="font-semibold">{fl.title}</div>
                                <StatusBadge tone={balance === 0 ? "success" : "warning"}>{fl.status}</StatusBadge>
                              </div>
                              <div className="mt-1 text-[var(--muted-foreground)]">
                                Due ₹{fl.amount_due.toLocaleString("en-IN")} • Paid ₹{fl.amount_paid.toLocaleString("en-IN")} • Balance ₹{balance.toLocaleString("en-IN")}
                              </div>
                              {balance > 0 && state.studentPortal?.activeChild && (
                                <Button
                                  size="sm"
                                  variant="primary"
                                  className="mt-2.5 w-full"
                                  disabled={busyOp}
                                  onClick={() =>
                                    state.studentPortal?.activeChild &&
                                    void handleOp(
                                      {
                                        op: "PAY_FEE",
                                        ledgerId: fl.id,
                                        studentId: state.studentPortal.activeChild.id,
                                        amount: balance,
                                        mode: "UPI",
                                      },
                                      `Paid ₹${balance.toLocaleString("en-IN")} via UPI Sandbox — receipt generated.`,
                                    )
                                  }
                                >
                                  Pay Balance ₹{balance.toLocaleString("en-IN")} (UPI)
                                </Button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {activeTab === "s_requests" && (
                    <div className="space-y-4">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!state.studentPortal?.activeChild) return;
                          void handleOp(
                            {
                              op: "APPLY_LEAVE",
                              leaveType: "MEDICAL",
                              fromDate: "2026-12-12",
                              toDate: "2026-12-13",
                              reason: leaveReason,
                              attachmentName: "mobile_medical_note.pdf",
                              studentId: state.studentPortal.activeChild.id,
                            },
                            "Leave application submitted.",
                          ).then(() => setLeaveReason(""));
                        }}
                        className="space-y-2 rounded-xl border border-[var(--border)] bg-white p-3.5"
                      >
                        <h3 className="text-sm font-semibold">Apply Medical Leave</h3>
                        <input
                          required
                          value={leaveReason}
                          onChange={(e) => setLeaveReason(e.target.value)}
                          placeholder="Reason (e.g. Fever & doctor rest)"
                          className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
                        />
                        <Button type="submit" size="sm" variant="primary" disabled={busyOp}>
                          Submit Leave
                        </Button>
                      </form>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!state.studentPortal?.activeChild) return;
                          void handleOp(
                            {
                              op: "REQUEST_CERTIFICATE",
                              studentId: state.studentPortal.activeChild.id,
                              certType,
                              purpose: certPurpose,
                            },
                            `${certType} request sent to Registrar.`,
                          ).then(() => setCertPurpose(""));
                        }}
                        className="space-y-2 rounded-xl border border-[var(--border)] bg-white p-3.5"
                      >
                        <h3 className="text-sm font-semibold">Request Official Certificate</h3>
                        <select
                          value={certType}
                          onChange={(e) => setCertType(e.target.value as typeof certType)}
                          className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
                        >
                          <option value="BONAFIDE">Bonafide Certificate</option>
                          <option value="TRANSFER">Transfer Certificate</option>
                          <option value="LEAVING">Leaving Certificate</option>
                          <option value="CHARACTER">Character Certificate</option>
                        </select>
                        <input
                          required
                          value={certPurpose}
                          onChange={(e) => setCertPurpose(e.target.value)}
                          placeholder="Purpose (Scholarship / Bank)"
                          className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
                        />
                        <Button type="submit" size="sm" variant="outline" disabled={busyOp}>
                          Send to Registrar
                        </Button>
                      </form>

                      {state.studentPortal.ptmSlots.map((slot) => (
                        <div key={slot.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                          <div>
                            <div className="font-semibold">{slot.teacher_name} ({slot.mode})</div>
                            <div className="text-[var(--muted-foreground)]">{slot.slot_date} • {slot.time_range}</div>
                          </div>
                          {slot.status === "OPEN" && state.studentPortal?.activeChild ? (
                            <Button
                              size="sm"
                              variant="primary"
                              disabled={busyOp}
                              onClick={() =>
                                state.studentPortal?.activeChild &&
                                void handleOp(
                                  {
                                    op: "BOOK_PTM",
                                    slotId: slot.id,
                                    studentId: state.studentPortal.activeChild.id,
                                  },
                                  "PTM slot booked.",
                                )
                              }
                            >
                              Book PTM
                            </Button>
                          ) : (
                            <StatusBadge tone="success">{slot.status}</StatusBadge>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* ---------------- OFFICE MOBILE ---------------- */}
          {state.office && activeTab === "o_desk" && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[var(--border)] bg-white p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
                  Assigned Office Desk: {state.office.workspace.replaceAll("_", " ")}
                </div>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  Permitted modules: {state.office.allowedModules.join(", ") || "Read-only"}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-[var(--muted)] p-2">
                    <div className="font-mono text-base font-bold">{state.office.summary.openAdmissions}</div>
                    <div className="text-[11px] text-[var(--muted-foreground)]">Admissions</div>
                  </div>
                  <div className="rounded-lg bg-[var(--muted)] p-2">
                    <div className="font-mono text-base font-bold">₹{state.office.summary.pendingFeeAmount.toLocaleString("en-IN")}</div>
                    <div className="text-[11px] text-[var(--muted-foreground)]">Pending Fees</div>
                  </div>
                  <div className="rounded-lg bg-[var(--muted)] p-2">
                    <div className="font-mono text-base font-bold">{state.office.summary.pendingCertificates}</div>
                    <div className="text-[11px] text-[var(--muted-foreground)]">Certificates</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {state.office && activeTab === "o_adm" && (
            <div className="space-y-2.5">
              <h2 className="font-display text-base font-bold">Admissions Queue</h2>
              {state.office.admissions.length === 0 ? (
                <InlineCallout tone="info" title="No admissions in this desk" message="Only Admission Clerks / Superintendents can verify and approve admission applications." />
              ) : (
                state.office.admissions.map((adm) => (
                  <div key={adm.id} className="rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>{adm.applicant_name}</span>
                      <StatusBadge>{adm.status}</StatusBadge>
                    </div>
                    <div className="mt-1 text-[var(--muted-foreground)]">
                      {adm.application_code} • {adm.target_unit_name} • Score {adm.merit_score}%
                    </div>
                    {adm.status !== "APPROVED" && adm.status !== "ADMITTED" && (
                      <Button
                        size="sm"
                        variant="primary"
                        className="mt-2"
                        disabled={busyOp}
                        onClick={() =>
                          void handleOp(
                            { op: "DECIDE_ADMISSION", admissionId: adm.id, status: "APPROVED" },
                            `Approved ${adm.applicant_name}.`,
                          )
                        }
                      >
                        Approve Admission
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {state.office && activeTab === "o_fin" && (
            <div className="space-y-4">
              {state.office.pendingFees.length > 0 && (
                <div className="space-y-2">
                  <h2 className="font-display text-base font-bold">Counter Fee Collection</h2>
                  {state.office.pendingFees.map((f) => {
                    const bal = Math.max(0, f.amount_due - f.concession_amount - f.amount_paid);
                    return (
                      <div key={f.id} className="rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                        <div className="flex justify-between font-semibold">
                          <span>{f.student_name} ({f.admission_no})</span>
                          <StatusBadge tone={bal === 0 ? "success" : "warning"}>{f.status}</StatusBadge>
                        </div>
                        <div className="mt-1 text-[var(--muted-foreground)]">{f.fee_title} • Balance ₹{bal.toLocaleString("en-IN")}</div>
                        {bal > 0 && (
                          <Button
                            size="sm"
                            variant="primary"
                            className="mt-2"
                            disabled={busyOp}
                            onClick={() =>
                              void handleOp(
                                { op: "PAY_FEE", ledgerId: f.id, studentId: f.student_id, amount: bal, mode: "CASH" },
                                `Collected ₹${bal.toLocaleString("en-IN")} for ${f.student_name}.`,
                              )
                            }
                          >
                            Mark Cash Paid (₹{bal.toLocaleString("en-IN")})
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {state.office.certificates.length > 0 && (
                <div className="space-y-2">
                  <h2 className="font-display text-base font-bold">Registrar Certificate Queue</h2>
                  {state.office.certificates.map((c) => (
                    <div key={c.id} className="rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                      <div className="flex justify-between font-semibold">
                        <span>{c.student_name} — {c.cert_type}</span>
                        <StatusBadge>{c.status}</StatusBadge>
                      </div>
                      <div className="mt-1 text-[var(--muted-foreground)]">{c.purpose}</div>
                      {c.status === "REQUESTED" && (
                        <Button
                          size="sm"
                          variant="primary"
                          className="mt-2"
                          disabled={busyOp}
                          onClick={() =>
                            void handleOp(
                              { op: "ISSUE_CERTIFICATE", certId: c.id },
                              `Issued certificate for ${c.student_name}.`,
                            )
                          }
                        >
                          Issue Certificate
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {state.office.pendingFees.length === 0 && state.office.certificates.length === 0 && (
                <InlineCallout tone="info" title="No financial or certificate items" message="Items visible here depend strictly on your assigned Office Workspace permissions." />
              )}
            </div>
          )}

          {/* ---------------- LEADERSHIP / MANAGEMENT / HR MOBILE ---------------- */}
          {state.leadership && activeTab === "l_pulse" && (
            <div className="space-y-3">
              <h2 className="font-display text-base font-bold">Campus Executive Pulse</h2>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[var(--border)] bg-white p-3">
                  <div className="text-[11px] text-[var(--muted-foreground)]">Students</div>
                  <div className="font-mono text-xl font-bold">{state.leadership.stats.totalStudents}</div>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-white p-3">
                  <div className="text-[11px] text-[var(--muted-foreground)]">Staff</div>
                  <div className="font-mono text-xl font-bold">{state.leadership.stats.totalStaff}</div>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-white p-3">
                  <div className="text-[11px] text-[var(--muted-foreground)]">Attendance Rate</div>
                  <div className="font-mono text-xl font-bold text-[#15803D]">{state.leadership.stats.attendanceRate}%</div>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-white p-3">
                  <div className="text-[11px] text-[var(--muted-foreground)]">Pending Approvals</div>
                  <div className="font-mono text-xl font-bold text-[#B45309]">
                    {state.leadership.stats.pendingCorrections + state.leadership.stats.openLeaves}
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-white p-3.5 text-xs">
                <div className="font-semibold">Fee Collection Snapshot</div>
                <div className="mt-1 flex justify-between text-[var(--muted-foreground)]">
                  <span>Collected: ₹{state.leadership.stats.feeCollected.toLocaleString("en-IN")}</span>
                  <span>Pending: ₹{state.leadership.stats.feePending.toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>
          )}

          {state.leadership && activeTab === "l_approvals" && (
            <div className="space-y-3">
              <h2 className="font-display text-base font-bold">Pending Approvals</h2>
              {state.leadership.corrections.map((c) => (
                <div key={c.id} className="rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                  <div className="font-semibold">Attendance Correction: {c.student_name}</div>
                  <div className="mt-1 text-[var(--muted-foreground)]">
                    {c.attendance_date}: {c.current_status} -&gt; {c.requested_status} ({c.reason})
                  </div>
                  {state.leadership?.canApprove && (
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={busyOp}
                        onClick={() =>
                          void handleOp(
                            { op: "DECIDE_ATTENDANCE_CORRECTION", correctionId: c.id, decision: "APPROVED" },
                            `Approved correction for ${c.student_name}.`,
                          )
                        }
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busyOp}
                        onClick={() =>
                          void handleOp(
                            { op: "DECIDE_ATTENDANCE_CORRECTION", correctionId: c.id, decision: "REJECTED" },
                            `Rejected correction for ${c.student_name}.`,
                          )
                        }
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))}

              {state.leadership.leaveRequests.map((lv) => (
                <div key={lv.id} className="rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                  <div className="font-semibold">{lv.applicant_name} ({lv.leave_type})</div>
                  <div className="mt-1 text-[var(--muted-foreground)]">{lv.from_date} to {lv.to_date} — {lv.reason}</div>
                  {state.leadership?.canApprove && (
                    <Button
                      size="sm"
                      variant="primary"
                      className="mt-2"
                      disabled={busyOp}
                      onClick={() =>
                        void handleOp(
                          { op: "DECIDE_LEAVE", leaveId: lv.id, decision: "APPROVED" },
                          `Approved leave for ${lv.applicant_name}.`,
                        )
                      }
                    >
                      Approve Leave
                    </Button>
                  )}
                </div>
              ))}

              {state.leadership.corrections.length === 0 && state.leadership.leaveRequests.length === 0 && (
                <InlineCallout tone="success" title="All caught up" message="No pending attendance corrections or leave requests." />
              )}
            </div>
          )}

          {state.leadership && activeTab === "l_exams" && (
            <div className="space-y-2.5">
              <h2 className="font-display text-base font-bold">Examination Publication Control</h2>
              {state.leadership.examinations.length === 0 ? (
                <InlineCallout tone="info" title="No examinations configured" message="Institution Admin adds examinations inside Admin Studio." />
              ) : (
                state.leadership.examinations.map((ex) => (
                  <div key={ex.id} className="rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>{ex.title}</span>
                      <StatusBadge tone={ex.status === "PUBLISHED" ? "success" : "warning"}>{ex.status}</StatusBadge>
                    </div>
                    <div className="mt-1 text-[var(--muted-foreground)]">{ex.exam_type} • {ex.exam_date}</div>
                    {ex.status !== "PUBLISHED" && state.leadership?.canPublishExamResults && (
                      <Button
                        size="sm"
                        variant="primary"
                        className="mt-2"
                        disabled={busyOp}
                        onClick={() =>
                          void handleOp(
                            { op: "PUBLISH_RESULTS", examinationId: ex.id },
                            `Published ${ex.title} to Student & Parent mobile apps.`,
                          )
                        }
                      >
                        Publish Official Results
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {state.leadership && activeTab === "l_broadcast" && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleOp(
                    { op: "CREATE_NOTICE", title: noticeTitle, body: noticeBody, category: "NOTICE", audience: "ALL" },
                    `Notice "${noticeTitle}" published campus-wide.`,
                  ).then(() => {
                    setNoticeTitle("");
                    setNoticeBody("");
                  });
                }}
                className="space-y-2.5 rounded-xl border border-[var(--border)] bg-white p-3.5"
              >
                <h2 className="font-display text-sm font-bold">Broadcast Campus Notice</h2>
                <input
                  required
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  placeholder="Headline"
                  className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
                />
                <textarea
                  required
                  rows={2}
                  value={noticeBody}
                  onChange={(e) => setNoticeBody(e.target.value)}
                  placeholder="Circular message..."
                  className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
                />
                <Button type="submit" size="sm" variant="primary" disabled={busyOp}>
                  Send Campus Notice
                </Button>
              </form>

              <div className="space-y-2">
                {state.notices.map((n) => (
                  <div key={n.id} className="rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                    <div className="font-semibold">{n.title}</div>
                    <p className="mt-1 text-[var(--muted-foreground)]">{n.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ---------------- ADMIN MOBILE OVERVIEW ---------------- */}
          {state.admin && activeTab === "a_status" && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[var(--border)] bg-white p-4">
                <h2 className="font-display text-base font-bold">Live Institution Configuration</h2>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  Changes saved in Desktop Admin Studio sync automatically to every Student, Teacher, Office, and Principal mobile app.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-[var(--muted)] p-2.5">
                    <span className="text-[var(--muted-foreground)]">{state.modeVocab.unitPlural}: </span>
                    <strong className="font-mono">{state.admin.stats.unitsCount}</strong>
                  </div>
                  <div className="rounded-lg bg-[var(--muted)] p-2.5">
                    <span className="text-[var(--muted-foreground)]">Subjects: </span>
                    <strong className="font-mono">{state.admin.stats.subjectsCount}</strong>
                  </div>
                  <div className="rounded-lg bg-[var(--muted)] p-2.5">
                    <span className="text-[var(--muted-foreground)]">Students: </span>
                    <strong className="font-mono">{state.admin.stats.studentsCount}</strong>
                  </div>
                  <div className="rounded-lg bg-[var(--muted)] p-2.5">
                    <span className="text-[var(--muted-foreground)]">Staff &amp; Teachers: </span>
                    <strong className="font-mono">{state.admin.stats.staffCount}</strong>
                  </div>
                </div>
                <Link
                  href="/app/institution-admin/studio"
                  className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-lg bg-[var(--primary)] text-xs font-semibold text-white"
                >
                  Open Full Admin Studio
                </Link>
              </div>
            </div>
          )}

          {state.admin && activeTab === "a_campus" && (
            <div className="space-y-2">
              <h2 className="font-display text-base font-bold">{state.modeVocab.unitPlural}</h2>
              {state.admin.units.length === 0 ? (
                <InlineCallout tone="info" title="No units configured" message="Open Desktop Admin Studio to add Standards or Courses." />
              ) : (
                state.admin.units.map((u) => (
                  <div key={u.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                    <span className="font-semibold">{u.name}</span>
                    <span className="text-[var(--muted-foreground)]">{u.department_name}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {state.admin && activeTab === "a_people" && (
            <div className="space-y-2">
              <h2 className="font-display text-base font-bold">Provisioned Users</h2>
              {state.admin.recentMembers.map((m) => (
                <div key={m.id} className="rounded-xl border border-[var(--border)] bg-white p-3 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{m.name}</span>
                    <StatusBadge>{m.portal_role}</StatusBadge>
                  </div>
                  <div className="text-[var(--muted-foreground)]">{m.email} • {m.designation}</div>
                </div>
              ))}
            </div>
          )}

          {/* ---------------- SHARED NOTICES TAB ---------------- */}
          {activeTab === "notices" && (
            <div className="space-y-2.5">
              <h2 className="font-display text-base font-bold">Campus Circulars &amp; Notices</h2>
              {state.notices.length === 0 ? (
                <InlineCallout tone="info" title="No notices posted yet" message="Circulars published by Principal or Office Superintendent appear here live." />
              ) : (
                state.notices.map((n) => (
                  <div key={n.id} className="rounded-xl border border-[var(--border)] bg-white p-3.5 text-xs">
                    <div className="flex justify-between gap-2 font-semibold">
                      <span>{n.title}</span>
                      <StatusBadge>{n.category}</StatusBadge>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-[var(--muted-foreground)]">{n.body}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </main>

        {/* Bottom Native-Style Navigation Tabs */}
        <nav className="sticky bottom-0 z-20 grid grid-cols-4 border-t border-[var(--border)] bg-white">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? "text-[var(--primary)] font-semibold" : "text-[var(--muted-foreground)]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
