import React from "react";
import { Lock } from "lucide-react";
import { StatusBadge } from "@/components/ui/primitives";

const SECURITY_CONTROLS = [
  {
    title: "Tenant Isolation (institution_id Enforcement)",
    status: "Implemented",
    desc: "Every institutional record—students, attendance, fees, exams, payroll, and logs—is strictly scoped to the verified institution membership.",
  },
  {
    title: "Role & Departmental Workspace RBAC",
    status: "Implemented",
    desc: "Separate portals for Student, Parent, Faculty, Leadership, Office (split across 8 clerical desks), Management, Admin, and HR.",
  },
  {
    title: "Super Admin Scoped Support Boundary",
    status: "Implemented",
    desc: "System Admins cannot browse student medical notes or government/Aadhaar IDs unless a time-bounded, audited Scoped Support Grant is active.",
  },
  {
    title: "Verified Guardian Access Gate",
    status: "Implemented",
    desc: "Parents view and switch only between children whose guardian relationship is marked verified in the institutional registry.",
  },
  {
    title: "Append-Only Operational Audit Trail",
    status: "Implemented",
    desc: "Attendance corrections, result publications, fee settlements, license minting, and Admin Studio edits record immutable audit entries.",
  },
  {
    title: "Signed Licenses & Time-Limited Downloads",
    status: "Implemented",
    desc: "Self-hosted bundles use HMAC-SHA256 signatures and expiring download tokens; expired licenses preserve read-only data export rights.",
  },
  {
    title: "Security Headers & Session Hygiene",
    status: "Implemented",
    desc: "Strict Content-Security-Policy, X-Frame-Options: DENY, nosniff headers, and HTTP-only session cookies validated at proxy and server layers.",
  },
  {
    title: "Two-Factor Authentication (TOTP MFA)",
    status: "Configurable",
    desc: "Built-in TOTP MFA support ready for Seller Operators, Institution Admins, Accountants, and Leadership accounts.",
  },
];

export default function SecurityPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-3xl space-y-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Institutional Security &amp; Permission Architecture
        </h1>
        <p className="text-base leading-relaxed text-[var(--muted-foreground)]">
          We document only controls actively implemented in CampusFlow OS—protecting student records, children&apos;s privacy, financial ledgers, and clerical boundaries.
        </p>
      </div>

      <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white">
        {SECURITY_CONTROLS.map((c) => (
          <div key={c.title} className="grid gap-3 p-5 sm:p-6 md:grid-cols-12 md:items-start">
            <div className="flex items-start gap-2.5 md:col-span-4">
              <Lock className="mt-1 h-4 w-4 shrink-0 text-[var(--primary)]" />
              <span className="text-sm font-semibold text-[var(--foreground)]">{c.title}</span>
            </div>
            <p className="text-sm leading-relaxed text-[var(--muted-foreground)] md:col-span-6">{c.desc}</p>
            <div className="md:col-span-2 md:text-right">
              <StatusBadge tone={c.status === "Implemented" ? "success" : "primary"}>{c.status}</StatusBadge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
