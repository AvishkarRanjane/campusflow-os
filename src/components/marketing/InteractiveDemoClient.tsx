"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  GraduationCap,
  Settings2,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { Button, InlineCallout, StatusBadge } from "@/components/ui/primitives";
import { getModeVocabulary, type AcademicMode } from "@/lib/academic-mode";

type DemoRole = "STUDENT" | "TEACHER" | "OFFICE" | "PRINCIPAL" | "MANAGEMENT" | "ADMIN_STUDIO";

interface SandboxStudent {
  id: string;
  roll: string;
  name: string;
  attendance: "PRESENT" | "ABSENT" | "LATE";
  marks: number;
  feeDue: number;
  feePaid: number;
  certStatus: "NONE" | "REQUESTED" | "ISSUED";
}

const INITIAL_SCHOOL_STUDENTS: SandboxStudent[] = [
  { id: "s1", roll: "101", name: "Aarav Mehta", attendance: "PRESENT", marks: 92, feeDue: 28500, feePaid: 15000, certStatus: "REQUESTED" },
  { id: "s2", roll: "102", name: "Diya Nair", attendance: "PRESENT", marks: 88, feeDue: 28500, feePaid: 28500, certStatus: "ISSUED" },
  { id: "s3", roll: "103", name: "Kabir Verma", attendance: "ABSENT", marks: 79, feeDue: 28500, feePaid: 0, certStatus: "NONE" },
];

const INITIAL_COLLEGE_STUDENTS: SandboxStudent[] = [
  { id: "c1", roll: "4CS014", name: "Rohan Hegde", attendance: "PRESENT", marks: 91, feeDue: 64000, feePaid: 40000, certStatus: "REQUESTED" },
  { id: "c2", roll: "4CS019", name: "Sneha Kulkarni", attendance: "LATE", marks: 84, feeDue: 64000, feePaid: 64000, certStatus: "ISSUED" },
  { id: "c3", roll: "4CS027", name: "Arjun Menon", attendance: "ABSENT", marks: 73, feeDue: 64000, feePaid: 32000, certStatus: "NONE" },
];

export function InteractiveDemoClient() {
  const [mode, setMode] = useState<AcademicMode>("SCHOOL");
  const [role, setRole] = useState<DemoRole>("TEACHER");
  const [schoolStudents, setSchoolStudents] = useState(INITIAL_SCHOOL_STUDENTS);
  const [collegeStudents, setCollegeStudents] = useState(INITIAL_COLLEGE_STUDENTS);
  const [resultsPublished, setResultsPublished] = useState(false);
  const [correctionApproved, setCorrectionApproved] = useState(false);
  const [institutionTitle, setInstitutionTitle] = useState("");
  const [attendanceMin, setAttendanceMin] = useState(75);
  const [events, setEvents] = useState<string[]>([
    "Initialized fictional sample campus dataset (zero production student records accessed).",
  ]);

  const vocab = getModeVocabulary(mode);
  const students = mode === "SCHOOL" ? schoolStudents : collegeStudents;
  const setStudents = mode === "SCHOOL" ? setSchoolStudents : setCollegeStudents;
  const displayName =
    institutionTitle.trim() ||
    (mode === "SCHOOL" ? "Greenwood Public School (Sample)" : "Aurelia Institute of Technology (Sample)");

  const pushEvent = (msg: string) => {
    setEvents((prev) => [msg, ...prev].slice(0, 6));
  };

  const updateAttendance = (id: string, status: "PRESENT" | "ABSENT" | "LATE") => {
    const target = students.find((s) => s.id === id);
    setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, attendance: status } : s)));
    if (target) {
      pushEvent(
        status === "ABSENT"
          ? `Teacher marked ${target.name} ABSENT -> Automation queued Guardian Alert (${vocab.modeLabel}).`
          : `Teacher marked ${target.name} ${status} -> Synced to ${vocab.reportCardTitle} & Parent Portal.`,
      );
    }
  };

  const payFee = (id: string) => {
    const target = students.find((s) => s.id === id);
    setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, feePaid: s.feeDue } : s)));
    if (target) {
      pushEvent(
        `Accountant/Parent settled remaining ₹${(target.feeDue - target.feePaid).toLocaleString()} for ${target.name} -> Receipt generated.`,
      );
    }
  };

  const issueCertificate = (id: string) => {
    const target = students.find((s) => s.id === id);
    setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, certStatus: "ISSUED" } : s)));
    if (target) {
      pushEvent(`Registrar approved & dispatched Bonafide Certificate for ${target.name}.`);
    }
  };

  const updateMarks = (id: string, delta: number) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, marks: Math.max(0, Math.min(100, s.marks + delta)) } : s)),
    );
  };

  const totalCollected = students.reduce((acc, s) => acc + s.feePaid, 0);
  const totalDue = students.reduce((acc, s) => acc + s.feeDue, 0);

  const roleItems: Array<{ id: DemoRole; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "TEACHER", label: "Faculty & Teacher", sub: `${vocab.leadTitle} & Marks`, icon: UserCheck },
    { id: "STUDENT", label: "Student & Parent", sub: "Attendance, Fees & Results", icon: GraduationCap },
    { id: "OFFICE", label: "Office & Admin", sub: "Fees & Certificate Desk", icon: Users },
    { id: "PRINCIPAL", label: "Principal / Leadership", sub: "Approvals & Result Lock", icon: ShieldCheck },
    { id: "MANAGEMENT", label: "Management / Trustee", sub: "Executive Finance & Risk", icon: Building2 },
    { id: "ADMIN_STUDIO", label: "Admin Studio", sub: "No-Code Setup Controls", icon: Settings2 },
  ];

  return (
    <div className="space-y-6">
      <InlineCallout
        tone="info"
        title="Fictional Sandbox Environment"
        message="All students, fees, and marks below are fictional sample data. Switch roles or toggle School/College Mode to see connected updates across portals."
      />

      {/* Sandbox Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-strong)] bg-white p-4 sm:p-5 lg:flex-row lg:items-center">
        <div>
          <div className="text-xs font-medium text-[var(--muted-foreground)]">Active Demo Tenant</div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold sm:text-xl">{displayName}</h2>
            <StatusBadge tone="primary">{vocab.modeLabel}</StatusBadge>
            <StatusBadge tone={resultsPublished ? "success" : "warning"}>
              {resultsPublished ? "Results Published" : "Results Pending Principal Lock"}
            </StatusBadge>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="inline-flex w-full rounded-lg border border-[var(--border-strong)] bg-[var(--muted)] p-1 text-xs sm:w-auto">
            <button
              type="button"
              onClick={() => {
                setMode("SCHOOL");
                pushEvent("Switched sandbox institution to School Mode (Standards / Divisions / Class Teacher).");
              }}
              className={`min-h-[36px] flex-1 rounded-md px-3 font-semibold transition-colors sm:flex-initial ${
                mode === "SCHOOL" ? "bg-white text-[var(--foreground)]" : "text-[var(--muted-foreground)]"
              }`}
            >
              School Mode
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("COLLEGE");
                pushEvent("Switched sandbox institution to College Mode (Courses / Semesters / CGPA).");
              }}
              className={`min-h-[36px] flex-1 rounded-md px-3 font-semibold transition-colors sm:flex-initial ${
                mode === "COLLEGE" ? "bg-white text-[var(--foreground)]" : "text-[var(--muted-foreground)]"
              }`}
            >
              College Mode
            </button>
          </div>

          <Link
            href="/request-demo"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Request For Your Campus <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Main Split Frame */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white">
        {/* Mobile/Tablet Horizontally Scrollable Role Selector — keeps interactive workspace above fold */}
        <div className="flex overflow-x-auto no-scrollbar gap-1.5 border-b border-[var(--border)] bg-[#FBFBF9] p-3 lg:hidden">
          {roleItems.map((item) => {
            const active = role === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRole(item.id)}
                className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[var(--primary)] text-white"
                    : "border border-[var(--border)] bg-white text-[var(--foreground)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-12">
          {/* Desktop Left Navigation Rail + Event Feed */}
          <div className="order-last border-t border-[var(--border)] bg-[#FBFBF9] lg:order-none lg:col-span-4 lg:border-r lg:border-t-0">
            <div className="hidden divide-y divide-[var(--border)] border-b border-[var(--border)] lg:block">
              {roleItems.map((item) => {
                const Icon = item.icon;
                const active = role === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRole(item.id)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                      active ? "bg-white text-[var(--primary)] font-semibold" : "hover:bg-[var(--muted)]/60"
                    }`}
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <div className="text-sm">{item.label}</div>
                      <div className="text-xs font-normal text-[var(--muted-foreground)]">{item.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                <Bell className="h-3.5 w-3.5 text-[var(--accent)]" /> Live Cross-Portal Feed
              </div>
              <ul className="mt-3 divide-y divide-[var(--border)] border-t border-[var(--border)] text-xs">
                {events.map((ev, idx) => (
                  <li key={idx} className="py-2.5 leading-relaxed text-[var(--foreground)]">
                    {ev}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Interactive Role Stage */}
          <div className="p-4 sm:p-6 lg:col-span-8">
            {role === "TEACHER" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold">
                      Faculty Workspace — {mode === "SCHOOL" ? "Standard 10 · Division A" : "B.Tech CSE · Semester 4 Batch B1"}
                    </h3>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Mark attendance or adjust internal marks below; final result publication stays locked until Principal approval.
                    </p>
                  </div>
                  <StatusBadge tone="primary">Min Attendance Policy: {attendanceMin}%</StatusBadge>
                </div>

                {/* Desktop/Tablet Table */}
                <div className="hidden overflow-x-auto rounded-lg border border-[var(--border)] md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[var(--muted)] text-xs text-[var(--muted-foreground)]">
                      <tr>
                        <th className="px-4 py-2.5">Roll / ID</th>
                        <th className="px-4 py-2.5">Student</th>
                        <th className="px-4 py-2.5">Attendance Action</th>
                        <th className="px-4 py-2.5">Internal Marks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {students.map((stu) => (
                        <tr key={stu.id}>
                          <td className="px-4 py-3 font-mono text-xs">{stu.roll}</td>
                          <td className="px-4 py-3 font-medium">{stu.name}</td>
                          <td className="px-4 py-3">
                            <div className="flex gap-1.5">
                              {(["PRESENT", "ABSENT", "LATE"] as const).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => updateAttendance(stu.id, st)}
                                  className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                                    stu.attendance === st
                                      ? st === "PRESENT"
                                        ? "border-[#15803D] bg-[#15803D] text-white"
                                        : st === "ABSENT"
                                          ? "border-[#B91C1C] bg-[#B91C1C] text-white"
                                          : "border-[#B45309] bg-[#B45309] text-white"
                                      : "border-[var(--border)] bg-white text-[var(--foreground)] hover:bg-[var(--muted)]"
                                  }`}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2 tabular-nums">
                              <button
                                type="button"
                                onClick={() => updateMarks(stu.id, -2)}
                                className="rounded border border-[var(--border)] px-2.5 py-1 text-xs hover:bg-[var(--muted)]"
                              >
                                -2
                              </button>
                              <span className="w-12 text-center font-mono text-xs font-semibold">{stu.marks}/100</span>
                              <button
                                type="button"
                                onClick={() => updateMarks(stu.id, 2)}
                                className="rounded border border-[var(--border)] px-2.5 py-1 text-xs hover:bg-[var(--muted)]"
                              >
                                +2
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Stacked Cards */}
                <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] md:hidden">
                  {students.map((stu) => (
                    <div key={stu.id} className="space-y-3 p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{stu.name}</span>
                        <span className="font-mono text-xs text-[var(--muted-foreground)]">{stu.roll}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(["PRESENT", "ABSENT", "LATE"] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateAttendance(stu.id, st)}
                            className={`min-h-[40px] rounded-md border text-xs font-semibold ${
                              stu.attendance === st
                                ? st === "PRESENT"
                                  ? "border-[#15803D] bg-[#15803D] text-white"
                                  : st === "ABSENT"
                                    ? "border-[#B91C1C] bg-[#B91C1C] text-white"
                                    : "border-[#B45309] bg-[#B45309] text-white"
                                : "border-[var(--border)] bg-white text-[var(--foreground)]"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between border-t border-[var(--border)] pt-2.5 text-xs">
                        <span className="text-[var(--muted-foreground)]">Internal Marks</span>
                        <div className="flex items-center gap-2 tabular-nums">
                          <button
                            type="button"
                            onClick={() => updateMarks(stu.id, -2)}
                            className="flex h-8 w-8 items-center justify-center rounded border border-[var(--border)]"
                          >
                            -2
                          </button>
                          <span className="w-12 text-center font-mono font-semibold">{stu.marks}/100</span>
                          <button
                            type="button"
                            onClick={() => updateMarks(stu.id, 2)}
                            className="flex h-8 w-8 items-center justify-center rounded border border-[var(--border)]"
                          >
                            +2
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {role === "STUDENT" && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-semibold">
                    {mode === "SCHOOL" ? "Verified Parent & Student View" : "Student Academic & Fee Ledger"}
                  </h3>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Live read-only view of teacher-marked attendance, {vocab.reportCardTitle.toLowerCase()}, and fee checkout.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {students.map((stu) => {
                    const balance = stu.feeDue - stu.feePaid;
                    return (
                      <div key={stu.id} className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold">{stu.name}</span>
                          <span className="font-mono text-xs text-[var(--muted-foreground)]">{stu.roll}</span>
                        </div>
                        <div className="mt-3 space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-[var(--muted-foreground)]">Today&apos;s Status</span>
                            <StatusBadge tone={stu.attendance === "PRESENT" ? "success" : stu.attendance === "ABSENT" ? "danger" : "warning"}>
                              {stu.attendance}
                            </StatusBadge>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[var(--muted-foreground)]">{vocab.reportCardTitle}</span>
                            <span className="font-medium tabular-nums">
                              {resultsPublished ? `${stu.marks}% (${stu.marks >= 90 ? "A+" : "A"})` : "Pending Lock"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[var(--muted-foreground)]">Pending Fee</span>
                            <span className="font-mono font-semibold tabular-nums">₹{balance.toLocaleString()}</span>
                          </div>
                        </div>
                        {balance > 0 ? (
                          <Button size="sm" variant="accent" className="mt-4 w-full" onClick={() => payFee(stu.id)}>
                            <CreditCard className="h-3.5 w-3.5" /> Pay Balance Online
                          </Button>
                        ) : (
                          <div className="mt-4 flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[#15803D]/25 bg-[#15803D]/10 text-xs font-medium text-[#15803D]">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Paid · Receipt Ready
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {role === "OFFICE" && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-semibold">Office &amp; Administration (Accountant + Registrar Preview)</h3>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Each clerk stays confined to their assigned departmental desk. Settle dues or dispatch a Bonafide certificate below.
                  </p>
                </div>
                <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
                  {students.map((stu) => (
                    <div key={stu.id} className="flex flex-col justify-between gap-3 p-3.5 text-sm sm:flex-row sm:items-center">
                      <div>
                        <div className="font-medium">{stu.name} ({stu.roll})</div>
                        <div className="text-xs text-[var(--muted-foreground)]">
                          Collected: ₹{stu.feePaid.toLocaleString()} / ₹{stu.feeDue.toLocaleString()} · Certificate: {stu.certStatus}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {stu.feePaid < stu.feeDue && (
                          <Button size="sm" variant="outline" onClick={() => payFee(stu.id)}>
                            Record Fee Payment
                          </Button>
                        )}
                        {stu.certStatus !== "ISSUED" && (
                          <Button size="sm" variant="primary" onClick={() => issueCertificate(stu.id)}>
                            <FileText className="h-3.5 w-3.5" /> Dispatch Bonafide
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {role === "PRINCIPAL" && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-semibold">Academic Leadership &amp; Principal Authority</h3>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Approve attendance corrections and authorize final {vocab.examTitle.toLowerCase()} publication across the campus.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-4">
                    <div className="text-xs font-medium text-[var(--muted-foreground)]">Attendance Correction Queue</div>
                    <div className="mt-1 text-sm font-semibold">Bus Delay Late-to-Present Request</div>
                    <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                      Submitted by guardian with route verification note.
                    </p>
                    <Button
                      size="sm"
                      variant={correctionApproved ? "outline" : "primary"}
                      disabled={correctionApproved}
                      className="mt-3 w-full sm:w-auto"
                      onClick={() => {
                        setCorrectionApproved(true);
                        pushEvent("Principal approved attendance correction request with full audit log.");
                      }}
                    >
                      {correctionApproved ? "Correction Approved (Audited)" : "Approve Correction"}
                    </Button>
                  </div>

                  <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-4">
                    <div className="text-xs font-medium text-[var(--muted-foreground)]">{vocab.examTitle} Lock</div>
                    <div className="mt-1 text-sm font-semibold">Authorize {vocab.reportCardTitle} Publication</div>
                    <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                      Releases teacher-entered marks to Student &amp; Parent portals immediately.
                    </p>
                    <Button
                      size="sm"
                      variant={resultsPublished ? "outline" : "accent"}
                      className="mt-3 w-full sm:w-auto"
                      onClick={() => {
                        const next = !resultsPublished;
                        setResultsPublished(next);
                        pushEvent(
                          next
                            ? `Principal authorized ${vocab.reportCardTitle} publication -> Students & Parents can now view marks.`
                            : "Principal locked examination results back to draft.",
                        );
                      }}
                    >
                      {resultsPublished ? "Unpublish / Lock Results" : "Authorize & Publish Results"}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {role === "MANAGEMENT" && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-semibold">Management &amp; Trustee Executive Overview</h3>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Strategic metrics updating automatically from academic and finance operations without clerical form clutter.
                  </p>
                </div>
                <div className="grid divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--background)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <div className="p-4">
                    <div className="text-xs text-[var(--muted-foreground)]">Fee Collection Progress</div>
                    <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                      ₹{totalCollected.toLocaleString()}
                    </div>
                    <div className="text-xs text-[var(--muted-foreground)]">of ₹{totalDue.toLocaleString()} billed</div>
                  </div>
                  <div className="p-4">
                    <div className="text-xs text-[var(--muted-foreground)]">Present Rate (Sample Class)</div>
                    <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                      {Math.round((students.filter((s) => s.attendance !== "ABSENT").length / students.length) * 100)}%
                    </div>
                    <div className="text-xs text-[var(--muted-foreground)]">Threshold: {attendanceMin}%</div>
                  </div>
                  <div className="p-4">
                    <div className="text-xs text-[var(--muted-foreground)]">Certificates Dispatched</div>
                    <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                      {students.filter((s) => s.certStatus === "ISSUED").length}
                    </div>
                    <div className="text-xs text-[var(--muted-foreground)]">Verified audit trail</div>
                  </div>
                </div>
              </div>
            )}

            {role === "ADMIN_STUDIO" && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-semibold">Admin Studio — Zero-Code Setup Preview</h3>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Edit branding, academic mode, attendance thresholds, fee heads, and roles directly from Admin Studio.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[var(--foreground)]">
                      Institution Display Name (Live Header Preview)
                    </label>
                    <input
                      type="text"
                      value={institutionTitle}
                      onChange={(e) => setInstitutionTitle(e.target.value)}
                      placeholder="Type your School or College name..."
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-base sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--foreground)]">
                      Minimum Attendance Policy ({attendanceMin}%)
                    </label>
                    <input
                      type="range"
                      min={60}
                      max={90}
                      value={attendanceMin}
                      onChange={(e) => setAttendanceMin(Number(e.target.value))}
                      className="mt-4 h-6 w-full accent-[var(--primary)]"
                    />
                  </div>
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-4 text-xs">
                  <div className="font-semibold text-[var(--foreground)]">Active Mode Terminology Map</div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    <div>Primary Unit: <span className="font-semibold">{vocab.unitSingular}</span></div>
                    <div>Class Lead: <span className="font-semibold">{vocab.leadTitle}</span></div>
                    <div>Grade Output: <span className="font-semibold">{vocab.reportCardTitle}</span></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
