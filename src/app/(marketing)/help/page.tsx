import React, { Suspense } from "react";
import Link from "next/link";
import { HelpSearchClient } from "@/components/marketing/HelpSearchClient";
import { getMarketingCatalog } from "@/lib/cms/queries";

async function HelpContent() {
  const { helpArticles } = await getMarketingCatalog();
  return <HelpSearchClient articles={helpArticles} />;
}

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
            Documentation &amp; Guides
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
            Step-by-step guides for the five-minute Setup Wizard, CSV imports, teacher workflows, and verified parent onboarding.
          </p>
        </div>
        <Link
          href="/account/support"
          className="inline-flex min-h-[42px] items-center rounded-lg border border-[var(--border-strong)] bg-white px-4 text-xs font-semibold hover:bg-[var(--muted)]"
        >
          Open Customer Support Ticket
        </Link>
      </div>
      <Suspense fallback={<div className="py-10 text-sm text-[var(--muted-foreground)]">Loading help guides...</div>}>
        <HelpContent />
      </Suspense>
    </div>
  );
}
