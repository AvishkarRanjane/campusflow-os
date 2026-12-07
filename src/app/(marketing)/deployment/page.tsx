import React from "react";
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
