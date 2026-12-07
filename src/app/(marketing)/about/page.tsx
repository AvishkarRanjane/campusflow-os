import React from "react";
import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          About CampusFlow OS
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-[var(--muted-foreground)]">
          CampusFlow OS exists because schools and colleges operate strict organizational boundaries—faculty, clerical desks, leadership, finance, parents, and students—rather than a single flat admin checklist.
        </p>
      </div>

      <div className="grid border-l border-t border-[var(--border)] bg-white md:grid-cols-2">
        <div className="border-b border-r border-[var(--border)] p-6 sm:p-8">
          <h2 className="font-display text-xl font-semibold">Single Core, Scoped Portals</h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted-foreground)]">
            One unified ledger powers eight role-isolated workspaces: students and verified parents view live academic progress, teachers mark assigned classes, clerks stay confined to their desks, principals govern approvals, trustees monitor executive ratios, and admins configure academic policy in minutes.
          </p>
        </div>
        <div className="border-b border-r border-[var(--border)] p-6 sm:p-8">
          <h2 className="font-display text-xl font-semibold">Controlled Commercial Delivery</h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted-foreground)]">
            Every institution progresses through sandbox evaluation, scoped module quotations, digital agreement acceptance, HMAC-signed license generation, and dry-run validated CSV migration before go-live.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/demo"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--primary-hover)]"
        >
          Explore Interactive Demo
        </Link>
        <Link
          href="/request-demo"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
        >
          Request Access
        </Link>
      </div>
    </div>
  );
}
