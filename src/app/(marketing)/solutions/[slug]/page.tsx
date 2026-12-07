import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { SOLUTION_CATALOG } from "@/lib/cms/catalog-data";
import { StatusBadge } from "@/components/ui/primitives";

export function generateStaticParams() {
  return SOLUTION_CATALOG.map((s) => ({ slug: s.slug }));
}

export default async function SolutionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const solution = SOLUTION_CATALOG.find((s) => s.slug === slug);
  if (!solution) notFound();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <Link href="/solutions" className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Solutions
      </Link>

      <div className="mt-5 space-y-4">
        <StatusBadge tone={solution.mode === "SCHOOL" ? "primary" : "accent"}>
          {solution.mode === "SCHOOL" ? "School Mode Architecture" : "College Mode Architecture"}
        </StatusBadge>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">{solution.title}</h1>
        <p className="max-w-2xl text-base leading-relaxed text-[var(--muted-foreground)]">{solution.summary}</p>
      </div>

      <div className="mt-8 rounded-xl border border-[var(--border-strong)] bg-white p-6">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          Dynamic Academic Hierarchy
        </div>
        <div className="mt-2 font-mono text-sm text-[var(--foreground)]">{solution.hierarchy}</div>
      </div>

      <div className="mt-6 rounded-xl border border-[var(--border-strong)] bg-white p-6">
        <h2 className="font-display text-xl font-semibold">Core Institutional Workflows</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {solution.workflows.map((w) => (
            <li key={w} className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
              <span>{w}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/demo" className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[var(--primary)] px-4 text-xs font-semibold text-white">
            Explore {solution.mode === "SCHOOL" ? "School" : "College"} Mode in Live Demo
          </Link>
          <Link href="/request-demo" className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-white">
            Request Quotation
          </Link>
        </div>
      </div>
    </div>
  );
}
