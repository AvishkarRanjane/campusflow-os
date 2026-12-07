import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SOLUTION_CATALOG } from "@/lib/cms/catalog-data";
import { StatusBadge } from "@/components/ui/primitives";

export default function SolutionsHubPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-3xl pb-10">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Built for K-12 Schools, Junior Colleges, and Higher Education
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
          CampusFlow switches academic trees, attendance policies, grading schemas, and promotion rules dynamically between School Mode and College Mode.
        </p>
      </div>

      <div className="grid border-l border-t border-[var(--border)] bg-white md:grid-cols-2">
        {SOLUTION_CATALOG.map((sol) => (
          <div
            key={sol.slug}
            className="flex flex-col justify-between border-b border-r border-[var(--border)] p-6 sm:p-8"
          >
            <div>
              <StatusBadge tone={sol.mode === "SCHOOL" ? "primary" : "accent"}>
                {sol.mode === "SCHOOL" ? "School Mode" : "College Mode"}
              </StatusBadge>
              <h2 className="font-display mt-3 text-xl font-semibold sm:text-2xl">{sol.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">{sol.summary}</p>
              <div className="mt-4 border-l-2 border-[var(--primary)] bg-[var(--background)] px-3.5 py-2.5 font-mono text-xs text-[var(--foreground)]">
                {sol.hierarchy}
              </div>
            </div>
            <Link
              href={`/solutions/${sol.slug}`}
              className="mt-6 inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline"
            >
              View {sol.title} Workflows <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
