import React, { Suspense } from "react";
import { InlineCallout, StatusBadge } from "@/components/ui/primitives";
import { getMarketingCatalog } from "@/lib/cms/queries";

async function CustomersContent() {
  const { caseStudies } = await getMarketingCatalog();
  return (
    <div className="space-y-8">
      <InlineCallout
        tone="warning"
        title="Illustrative Case Studies"
        message="Until live customer deployments authorize publication, the scenarios below are labeled illustrative benchmarks showing before-and-after CampusFlow workflows."
      />
      <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white">
        {caseStudies.map((cs) => {
          const before = JSON.parse(cs.before_json || "[]") as string[];
          const after = JSON.parse(cs.after_json || "[]") as string[];
          return (
            <div key={cs.id} className="grid gap-6 p-6 lg:grid-cols-12 lg:p-8">
              <div className="space-y-2 lg:col-span-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-[var(--muted-foreground)]">{cs.institution_type}</span>
                  {cs.is_illustrative === 1 && <StatusBadge tone="accent">Illustrative Sample</StatusBadge>}
                </div>
                <h2 className="font-display text-xl font-semibold">{cs.institution_name}</h2>
                <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">{cs.summary}</p>
                <div className="pt-1 text-xs font-semibold text-[#14532D]">{cs.time_saved_label}</div>
              </div>

              <div className="grid gap-6 border-t border-[var(--border)] pt-5 text-xs sm:grid-cols-2 lg:col-span-8 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                <div>
                  <div className="font-semibold uppercase tracking-wider text-[#991B1B]">Before Consolidation</div>
                  <ul className="mt-3 space-y-2 text-sm text-[var(--muted-foreground)]">
                    {before.map((b) => <li key={b}>— {b}</li>)}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold uppercase tracking-wider text-[#14532D]">With CampusFlow OS</div>
                  <ul className="mt-3 space-y-2 text-sm text-[var(--foreground)]">
                    {after.map((a) => <li key={a}>✓ {a}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function CustomersPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Operational Scenarios &amp; Outcomes
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
          Illustrative benchmarks comparing manual spreadsheet operations against unified CampusFlow workflows across schools and colleges.
        </p>
      </div>
      <Suspense fallback={<div className="py-10 text-sm text-[var(--muted-foreground)]">Loading stories...</div>}>
        <CustomersContent />
      </Suspense>
    </div>
  );
}
