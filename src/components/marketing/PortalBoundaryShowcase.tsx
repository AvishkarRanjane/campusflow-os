"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Lock } from "lucide-react";

interface PortalSpec {
  id: string;
  name: string;
  audience: string;
  summary: string;
  canDo: string[];
  blockedFrom: string[];
  connectedFlow: string;
}

const PORTALS: PortalSpec[] = [
  {
    id: "student-parent",
    name: "Student & Verified Parent",
    audience: "Students & Guardian Accounts",
    summary:
      "Students and parents share an identity gateway while receiving strictly separate workspaces. Parents switch smoothly between children only when their guardian link is verified.",
    canDo: [
      "View daily timetable, attendance history, and assignment deadlines",
      "Download hall tickets, published report cards, and CGPA statements",
      "Pay fee installments online and download GST-ready receipts",
      "Submit medical leave, book PTM slots, and track Bonafide/TC requests",
    ],
    blockedFrom: [
      "Editing marked attendance or viewing unlinked student records",
      "Accessing unreleased teacher draft marks prior to Principal sign-off",
    ],
    connectedFlow: "Teacher absentee marks and Accountant fee dues sync live to this portal with zero manual follow-up.",
  },
  {
    id: "faculty",
    name: "Faculty & Class Teacher",
    audience: "Subject Teachers, Class Teachers & Lab Coordinators",
    summary:
      "Designed around daily lectures and assigned divisions so teachers mark attendance quickly and submit internal marks without navigating complex back-office menus.",
    canDo: [
      "Mark assigned-class attendance manually or inspect RFID and Face check-in logs",
      "Update syllabus completion progress, homework briefs, and study materials",
      "Enter internal, lab, and assignment marks within configured windows",
      "Schedule PTM time slots and review assigned students' leave notes",
    ],
    blockedFrom: [
      "Marking attendance for unassigned sections or courses",
      "Publishing final institutional results or altering verified student biodata",
    ],
    connectedFlow: "Absent marks trigger deduplicated guardian notifications via Central Automation.",
  },
  {
    id: "leadership",
    name: "Academic Leadership",
    audience: "Principals, Vice Principals, Supervisors & HODs",
    summary:
      "Keeps academic authority distinct from daily classroom input, routing exception approvals and exam release locks cleanly to designated leaders.",
    canDo: [
      "Monitor institution-wide or department-scoped attendance compliance",
      "Approve or reject attendance correction requests with immutable audit trails",
      "Review grade normalization and release exam results campus-wide",
      "Verify faculty syllabus pace and escalate academic warnings",
    ],
    blockedFrom: [
      "Modifying accounting vouchers or system billing subscriptions",
      "Bypassing audited correction logs after an attendance lock period",
    ],
    connectedFlow: "Unlocking results here opens report card downloads immediately in Student & Parent portals.",
  },
  {
    id: "office",
    name: "Office & Administration",
    audience: "8 Dedicated Clerical Desks (Admission, Accounts, Exams, Registrar...)",
    summary:
      "Divides institutional administration into eight focused workspaces so each clerk handles their queue cleanly without touching unrelated campus ledgers.",
    canDo: [
      "Verify admission inquiries, documents, and merit confirmations",
      "Record cash/cheque/gateway fee settlements and concessions",
      "Issue verified Bonafide and Leaving Certificates with serial tracking",
      "Operate transport bus routes, library book circulation, and lab inventory",
    ],
    blockedFrom: [
      "Cross-desk browsing (an Admission Clerk cannot view Accounts ledgers)",
      "Viewing teacher appraisals or HR salary registers",
    ],
    connectedFlow: "Approved admissions assign section seats automatically; certificate dispatches notify parents instantly.",
  },
  {
    id: "management",
    name: "Management & Trustee",
    audience: "Directors, Trustees & Society Board",
    summary:
      "Delivers executive financial collection metrics, staffing ratios, compliance alerts, and admission funnel health without exposing clerical data-entry clutter.",
    canDo: [
      "Track real-time fee recovery against budgeted academic targets",
      "Compare attendance, admission conversion, and attrition across terms",
      "Export board-ready strategic summaries and compliance reports",
    ],
    blockedFrom: [
      "Editing student marks, overriding attendance ledgers, or adjusting receipts",
    ],
    connectedFlow: "Every figure aggregates directly from verified Accounts, Admissions, and HR tables.",
  },
  {
    id: "admin-studio",
    name: "Super Admin & Setup Studio",
    audience: "Institution IT Admin & Campus Setup Lead",
    summary:
      "Includes the 5-Minute Setup Wizard and live no-code Admin Studio so schools and colleges configure hierarchies, grading rules, fees, certificates, and RBAC themselves.",
    canDo: [
      "Switch between School Mode and College Mode templates",
      "Create standards, departments, semesters, subjects, and custom fields",
      "Customize certificate headers, fee structures, and portal toggles",
      "Import validated student and fee CSV batches in dry-run preview",
    ],
    blockedFrom: [
      "Reading raw student medical notes or Aadhaar IDs without a Scoped Support Grant",
    ],
    connectedFlow: "Changes saved in Admin Studio update labels, grading rules, and templates across every live portal immediately.",
  },
  {
    id: "hr",
    name: "HR & Employee Self-Service",
    audience: "HR Manager + Teaching & Non-Teaching Staff",
    summary:
      "Pairs a restricted HR payroll and appraisal engine with an Employee Self-Service portal accessible to every verified campus staff member.",
    canDo: [
      "HR Manager: onboard staff, configure pay structures, generate monthly payslips",
      "Every staff member: apply for leave, check service records, download payslips",
      "Approve departmental leave handoffs cleanly",
    ],
    blockedFrom: [
      "Non-HR staff viewing other employees' salary structures or appraisals",
    ],
    connectedFlow: "Staff leave approvals update substitution planning inside Academic Leadership calendars.",
  },
  {
    id: "external",
    name: "External & Applicant Portal",
    audience: "Prospective Families, Visitors & Alumni",
    summary:
      "Gives each institution an external public microsite for online admission inquiries, QR gate visitor check-ins, and verified alumni directories.",
    canDo: [
      "Submit admission inquiry forms straight into the Office Admission queue",
      "Request QR campus visitor passes verified at security reception",
      "Browse public notices and institution announcements",
    ],
    blockedFrom: [
      "Inspecting internal student rosters, attendance logs, or financial metrics",
    ],
    connectedFlow: "External admission inquiries route directly into the Admission Clerk workbench.",
  },
];

export function PortalBoundaryShowcase() {
  const [selectedId, setSelectedId] = useState<string>(PORTALS[0].id);
  const active = PORTALS.find((p) => p.id === selectedId) ?? PORTALS[0];

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white">
      {/* Mobile / Tablet compact horizontal selector */}
      <div className="flex overflow-x-auto no-scrollbar gap-1.5 border-b border-[var(--border)] bg-[#FBFBF9] p-3 lg:hidden">
        {PORTALS.map((portal) => {
          const isActive = portal.id === active.id;
          return (
            <button
              key={portal.id}
              type="button"
              onClick={() => setSelectedId(portal.id)}
              className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-[var(--primary)] text-white"
                  : "border border-[var(--border)] bg-white text-[var(--foreground)] hover:bg-[var(--muted)]"
              }`}
            >
              {portal.name}
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12">
        {/* Desktop left rail selector */}
        <div className="hidden divide-y divide-[var(--border)] border-r border-[var(--border)] bg-[#FBFBF9] lg:col-span-5 lg:block">
          {PORTALS.map((portal) => {
            const isActive = portal.id === active.id;
            return (
              <button
                key={portal.id}
                type="button"
                onClick={() => setSelectedId(portal.id)}
                className={`flex w-full items-center justify-between px-5 py-3.5 text-left transition-colors ${
                  isActive
                    ? "bg-white text-[var(--primary)] font-semibold"
                    : "text-[var(--foreground)] hover:bg-[var(--muted)]/70"
                }`}
              >
                <div>
                  <div className="text-sm">{portal.name}</div>
                  <div className="text-xs font-normal text-[var(--muted-foreground)]">{portal.audience}</div>
                </div>
                <ArrowRight
                  className={`h-4 w-4 shrink-0 transition-opacity ${
                    isActive ? "opacity-100 text-[var(--primary)]" : "opacity-0"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Right detail view */}
        <div className="flex flex-col justify-between p-5 sm:p-8 lg:col-span-7">
          <div>
            <div className="text-xs font-medium text-[var(--muted-foreground)]">{active.audience}</div>
            <h3 className="font-display mt-1 text-2xl font-semibold text-[var(--foreground)] sm:text-3xl">
              {active.name}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted-foreground)] sm:text-[15px]">
              {active.summary}
            </p>

            <div className="mt-6 grid gap-6 border-t border-[var(--border)] pt-6 sm:grid-cols-2">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#14532D]">
                  Authorized Operations
                </div>
                <ul className="mt-3 space-y-2.5 text-sm text-[var(--foreground)]">
                  {active.canDo.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                      <span className="leading-snug">{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#7F1D1D]">
                  Explicitly Blocked
                </div>
                <ul className="mt-3 space-y-2.5 text-sm text-[var(--muted-foreground)]">
                  {active.blockedFrom.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <Lock className="mt-1 h-3.5 w-3.5 shrink-0 text-[#B91C1C]" />
                      <span className="leading-snug">{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-4">
            <p className="max-w-lg text-xs leading-relaxed text-[var(--muted-foreground)]">
              <span className="font-semibold text-[var(--foreground)]">Connected pipeline:</span> {active.connectedFlow}
            </p>
            <Link
              href="/demo"
              className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline"
            >
              Test in Live Sandbox <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
