import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { FEATURE_CATALOG } from "@/lib/cms/catalog-data";

export default function FeaturesHubPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-3xl pb-10">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Complete Institutional Module Catalogue
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
          Every workflow connects to a single permission engine, shared attendance and fee ledger, and central notification queue.
        </p>
      </div>

      <div className="grid border-l border-t border-[var(--border)] bg-white md:grid-cols-2">
        {FEATURE_CATALOG.map((feat) => (
          <div
            key={feat.slug}
            className="flex flex-col justify-between border-b border-r border-[var(--border)] p-6 sm:p-8"
          >
            <div>
              <div className="text-xs font-semibold text-[var(--primary)]">{feat.owner}</div>
              <h2 className="font-display mt-1.5 text-xl font-semibold sm:text-2xl">{feat.title}</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted-foreground)]">{feat.summary}</p>
              <ul className="mt-5 space-y-2 text-xs text-[var(--foreground)] sm:text-sm">
                {feat.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
              <Link
                href={`/features/${feat.slug}`}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline"
              >
                Explore {feat.title} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/demo" className="text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                Try in Demo
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
