import React from "react";
import Link from "next/link";
import { DeploymentFitClient } from "@/components/marketing/DeploymentFitClient";

const ONBOARDING_STAGES = [
  ["01", "Request Approval", "Seller verifies institution profile, student capacity, and module scope."],
  ["02", "Plan & Quotation", "Itemized annual cloud subscription or self-hosted installer proposal."],
  ["03", "Agreement & Payment", "Digital agreement acceptance and verified invoice confirmation."],
  ["04", "Environment Provisioning", "Dedicated Cloud subdomain or time-limited SHA-256 Self-Hosted bundle."],
  ["05", "5-Minute Admin Setup", "Select School/College Mode, branding, hierarchy & grading via Admin Studio."],
  ["06", "CSV Data Migration", "Dry-run validated import of student, guardian, staff, and opening fee balances."],
  ["07", "Verification & Go-Live", "Verify RBAC portal boundaries, notifications, and backups prior to launch."],
];

export default function DeploymentPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Deployment Models &amp; Guided Onboarding
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
          Deploy on managed Cloud hosting, run inside your campus infrastructure via signed Docker installers, or connect a Hybrid setup.
        </p>
      </div>

      <DeploymentFitClient />

      <div className="grid gap-5 rounded-xl border border-[var(--border-strong)] bg-white p-6 sm:grid-cols-2">
        <div>
          <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            Desktop &amp; Clean-Slate Software
          </div>
          <h2 className="mt-1 font-display text-xl font-semibold">Openable Desktop App for Management &amp; Office</h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)] sm:text-sm">
            Ships with the Electron desktop wrapper (`desktop/`) and installable PWA. Provision a clean zero-data
            institution (`CAMPUSFLOW_CLEAN_INSTALL=true`) and configure identity, classes, staff, students, and fees
            from Admin Studio without developer intervention.
          </p>
          <Link
            href="/downloads"
            className="mt-3 inline-flex items-center rounded-lg border border-[var(--border-strong)] bg-[var(--muted)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:bg-white"
          >
            Download Windows Desktop (.exe) -&gt;
          </Link>
        </div>
        <div>
          <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Live-Synced Mobile Companion
          </div>
          <h2 className="mt-1 font-display text-xl font-semibold">Mobile App for Teachers, Students, Parents &amp; Principal</h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)] sm:text-sm">
            Dedicated mobile view (`/mobile`) and Capacitor Android wrapper (`mobile/`) synced every few seconds to Admin
            Studio edits — showing updated branding, School/College mode, rosters, attendance, fees, and notices live.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href="/downloads"
              className="inline-flex items-center rounded-lg border border-[var(--border-strong)] bg-[var(--muted)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:bg-white"
            >
              Download Android App (.apk) -&gt;
            </Link>
            <Link
              href="/mobile/login"
              className="inline-flex items-center rounded-lg border border-[var(--border-strong)] bg-[var(--muted)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:bg-white"
            >
              Open Live Mobile Sign-In -&gt;
            </Link>
          </div>
        </div>
      </div>

      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Seven-Stage Onboarding Sequence
        </h2>
        <div className="mt-6 divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white">
          {ONBOARDING_STAGES.map(([num, title, desc]) => (
            <div key={title} className="grid gap-2 px-5 py-4 sm:grid-cols-12 sm:items-center sm:px-6">
              <div className="font-mono text-xs font-semibold text-[var(--accent)] sm:col-span-1">{num}</div>
              <div className="text-sm font-semibold text-[var(--foreground)] sm:col-span-4">{title}</div>
              <div className="text-xs leading-relaxed text-[var(--muted-foreground)] sm:col-span-7 sm:text-sm">
                {desc}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
