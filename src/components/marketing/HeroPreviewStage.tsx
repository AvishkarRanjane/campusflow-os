"use client";

import React, { useState } from "react";
import { CheckCircle2, GraduationCap, Settings2, ShieldCheck, Users } from "lucide-react";
import { StatusBadge } from "@/components/ui/primitives";

type PreviewPortal = "STUDENT" | "TEACHER" | "OFFICE" | "PRINCIPAL" | "STUDIO";

const PORTAL_TABS: Array<{ id: PreviewPortal; label: string }> = [
  { id: "TEACHER", label: "Faculty" },
  { id: "STUDENT", label: "Student & Parent" },
  { id: "OFFICE", label: "Office Desks" },
  { id: "PRINCIPAL", label: "Principal" },
  { id: "STUDIO", label: "Admin Studio" },
];

export function HeroPreviewStage() {
  const [mode, setMode] = useState<"SCHOOL" | "COLLEGE">("SCHOOL");
  const [portal, setPortal] = useState<PreviewPortal>("TEACHER");

  const isSchool = mode === "SCHOOL";

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white">
      {/* Window Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border)] bg-[#EFEEE9] px-3.5 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#15803D]" />
          <span className="truncate text-xs font-semibold text-[var(--foreground)]">
            {isSchool ? "Greenwood Public School" : "Aurelia Institute of Technology"}
          </span>
          <span className="hidden font-mono text-[11px] text-[var(--muted-foreground)] sm:inline">
            · {isSchool ? "greenwood.campusflow.in" : "aurelia.campusflow.in"}
          </span>
        </div>

        <div className="inline-flex shrink-0 rounded-lg border border-[var(--border-strong)] bg-white p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode("SCHOOL")}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              isSchool ? "bg-[var(--primary)] text-white" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            School Mode
          </button>
          <button
            type="button"
            onClick={() => setMode("COLLEGE")}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              !isSchool ? "bg-[var(--primary)] text-white" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            College Mode
          </button>
        </div>
      </div>

      {/* Horizontal Tab Rail — never wraps awkwardly on mobile */}
      <div className="flex overflow-x-auto no-scrollbar border-b border-[var(--border)] bg-white px-2 sm:px-4">
        {PORTAL_TABS.map((tab) => {
          const active = portal === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPortal(tab.id)}
              className={`shrink-0 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors sm:px-3.5 ${
                active
                  ? "border-[var(--primary)] text-[var(--primary)]"
                  : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Interactive Ledger Content */}
      <div className="p-4 sm:p-5">
        {portal === "TEACHER" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-[var(--muted-foreground)]">
                  {isSchool ? "Standard 10 · Division A · Class Teacher" : "B.Tech CSE · Semester 4 · Coordinator"}
                </div>
                <div className="mt-0.5 text-sm font-semibold text-[var(--foreground)]">
                  Attendance &amp; Assessment Queue
                </div>
              </div>
              <StatusBadge tone="success">RFID + Manual Synced</StatusBadge>
            </div>
            <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)] text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="font-medium">{isSchool ? "Aarav Mehta (Roll 101)" : "Rohan Hegde (4CS014)"}</span>
                <span className="font-mono text-[#15803D]">Present · 07:54 RFID</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="font-medium">{isSchool ? "Kabir Verma (Roll 103)" : "Sneha Kulkarni (4CS019)"}</span>
                <span className="font-mono text-[#B45309]">Absent · Guardian Alert Queued</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="font-medium">{isSchool ? "Term 1 Math Marks (18/20)" : "CS401 Operating Systems Lab"}</span>
                <span className="font-medium text-[var(--primary)]">Awaiting Principal Publish</span>
              </div>
            </div>
          </div>
        )}

        {portal === "STUDENT" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs text-[var(--muted-foreground)]">
                  {isSchool ? "Verified Guardian · Child: Aarav Mehta" : "Student Portal · PRN AIT-2025-CS014"}
                </div>
                <div className="mt-0.5 text-sm font-semibold">
                  {isSchool ? "Report Card & Term 2 Fee Balance" : "Semester 4 Grade Card & Credit Ledger"}
                </div>
              </div>
              <GraduationCap className="h-4 w-4 shrink-0 text-[var(--primary)]" />
            </div>
            <div className="grid grid-cols-3 divide-x divide-[var(--border)] border border-[var(--border)] bg-[#FBFBF9]">
              <div className="p-3">
                <div className="text-[11px] text-[var(--muted-foreground)]">Attendance</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums">94.2%</div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-[var(--muted-foreground)]">{isSchool ? "Term Grade" : "CGPA"}</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums">{isSchool ? "A+" : "9.14"}</div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-[var(--muted-foreground)]">Due Fee</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums">₹13,500</div>
              </div>
            </div>
          </div>
        )}

        {portal === "OFFICE" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold">Segmented Clerical Desks (8 Workspaces)</div>
              <Users className="h-4 w-4 shrink-0 text-[var(--primary)]" />
            </div>
            <div className="grid grid-cols-1 divide-y divide-[var(--border)] border border-[var(--border)] text-xs sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <div className="divide-y divide-[var(--border)]">
                <div className="px-3 py-2.5"><span className="font-semibold">Admission Clerk:</span> Merit &amp; docs</div>
                <div className="px-3 py-2.5"><span className="font-semibold">Exam Clerk:</span> Hall tickets &amp; seating</div>
              </div>
              <div className="divide-y divide-[var(--border)]">
                <div className="px-3 py-2.5"><span className="font-semibold">Accountant:</span> Fee ledger &amp; receipts</div>
                <div className="px-3 py-2.5"><span className="font-semibold">Registrar:</span> Bonafide &amp; TC desk</div>
              </div>
            </div>
          </div>
        )}

        {portal === "PRINCIPAL" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold">
                {isSchool ? "Principal Sign-Off & Lock Queue" : "Dean & HOD Oversight Queue"}
              </div>
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803D]" />
            </div>
            <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)] text-xs">
              <div className="flex items-center justify-between gap-2 py-2.5">
                <span>Attendance Correction (#AC-104)</span>
                <span className="rounded bg-[var(--primary)] px-2.5 py-1 font-medium text-white">Approved</span>
              </div>
              <div className="flex items-center justify-between gap-2 py-2.5">
                <span>{isSchool ? "Term 1 Report Publication Lock" : "Semester 4 Grade Release Lock"}</span>
                <span className="rounded bg-[var(--accent)] px-2.5 py-1 font-medium text-white">Authorize</span>
              </div>
            </div>
          </div>
        )}

        {portal === "STUDIO" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold">Zero-Code Institutional Edit Studio</div>
              <Settings2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            </div>
            <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)] text-xs">
              {[
                "Switch School Mode and College Mode schema without data loss",
                "Add or rename Standards, Courses, Semesters, Subjects & Fee Heads",
                "Customize certificate PDF layouts, grading scales & role permissions",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 py-2.5 text-[var(--foreground)]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--muted-foreground)]">
          <span>Interactive sample preview · Switch modes or tabs above</span>
          <span className="font-mono text-[var(--primary)]">Live RBAC boundary enforced</span>
        </div>
      </div>
    </div>
  );
}
