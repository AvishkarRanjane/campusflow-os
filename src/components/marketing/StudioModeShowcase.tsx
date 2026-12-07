"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

export function StudioModeShowcase() {
  const [schemaMode, setSchemaMode] = useState<"SCHOOL" | "COLLEGE">("SCHOOL");
  const [principalLock, setPrincipalLock] = useState(true);
  const [absentAlerts, setAbsentAlerts] = useState(true);

  const isSchool = schemaMode === "SCHOOL";

  return (
    <section className="border-y border-[var(--surface-dark-border)] bg-[var(--surface-dark)] py-16 text-[var(--surface-dark-fg)] sm:py-24">
      <div className="mx-auto grid max-w-7xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-5">
          <h2 className="font-display text-3xl leading-[1.12] tracking-tight text-white sm:text-4xl">
            Configure your entire institution from Admin Studio without code
          </h2>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            Every institution starts with the 5-Minute Setup Wizard and can refine hierarchies, fee heads, grading bands,
            certificate PDFs, and role rules live whenever academic policies change.
          </p>

          <ul className="space-y-3 border-t border-[var(--surface-dark-border)] pt-5 text-sm text-slate-200">
            {[
              "Switch School Mode (Standards & Divisions) or College Mode (Courses & Semesters)",
              "Edit certificate stamps, report headers, fee structures, and notification rules",
              "Import student, parent, and staff records with pre-commit CSV dry-run validation",
              "Configure minimum attendance rules and correction edit windows per campus",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2">
            <Link
              href="/solutions"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-600 px-4 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Compare School vs College Architecture <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Live Schema Preview Surface */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-[var(--surface-dark-border)] bg-[var(--surface-dark-elevated)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--surface-dark-border)] px-4 py-3.5 sm:px-6">
              <div>
                <div className="text-xs text-slate-400">Admin Studio Configuration Preview</div>
                <div className="text-sm font-semibold text-white">Tenant Schema &amp; Policy Controls</div>
              </div>
              <div className="inline-flex rounded-lg border border-slate-700 bg-[#111618] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setSchemaMode("SCHOOL")}
                  className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                    isSchool ? "bg-[var(--primary)] text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  K-12 School Schema
                </button>
                <button
                  type="button"
                  onClick={() => setSchemaMode("COLLEGE")}
                  className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                    !isSchool ? "bg-[var(--primary)] text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  College Schema
                </button>
              </div>
            </div>

            <div className="divide-y divide-[var(--surface-dark-border)] px-4 py-2 text-sm sm:px-6">
              <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-3 sm:items-center">
                <span className="text-xs font-medium text-slate-400">Academic Structure</span>
                <span className="font-mono text-xs text-slate-100 sm:col-span-2">
                  {isSchool
                    ? "Academic Year -> Standard (1–12) -> Division -> Subject"
                    : "Program (B.Tech / B.Sc) -> Department -> Semester -> Batch"}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-3 sm:items-center">
                <span className="text-xs font-medium text-slate-400">Grading Output</span>
                <span className="font-mono text-xs text-slate-100 sm:col-span-2">
                  {isSchool ? "Report Card (A1–E + Percentage)" : "Semester Credit Ledger & Cumulative CGPA"}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-3 sm:items-center">
                <span className="text-xs font-medium text-slate-400">Class Authority</span>
                <span className="font-mono text-xs text-slate-100 sm:col-span-2">
                  {isSchool ? "Assigned Class Teacher & Principal" : "Subject Faculty, HOD & Directorate"}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-3 sm:items-center">
                <span className="text-xs font-medium text-slate-400">Minimum Attendance Rule</span>
                <span className="font-mono text-xs text-emerald-300 sm:col-span-2">
                  {isSchool ? "75% Annual Term Threshold (Editable)" : "75% Per-Subject Semester Eligibility"}
                </span>
              </div>
            </div>

            <div className="grid gap-3 border-t border-[var(--surface-dark-border)] bg-[#141A1D] p-4 sm:grid-cols-2 sm:px-6">
              <button
                type="button"
                onClick={() => setPrincipalLock((prev) => !prev)}
                className="flex min-h-[44px] items-center justify-between rounded-lg border border-slate-700 bg-[var(--surface-dark-elevated)] px-3.5 py-2.5 text-left text-xs"
              >
                <span className="font-medium text-slate-200">Principal Result Publish Lock</span>
                <span className={`font-mono font-semibold ${principalLock ? "text-emerald-400" : "text-amber-300"}`}>
                  {principalLock ? "ENFORCED" : "DELEGATED"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setAbsentAlerts((prev) => !prev)}
                className="flex min-h-[44px] items-center justify-between rounded-lg border border-slate-700 bg-[var(--surface-dark-elevated)] px-3.5 py-2.5 text-left text-xs"
              >
                <span className="font-medium text-slate-200">Dedup Absentee Guardian Alerts</span>
                <span className={`font-mono font-semibold ${absentAlerts ? "text-emerald-400" : "text-slate-400"}`}>
                  {absentAlerts ? "ACTIVE" : "PAUSED"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
