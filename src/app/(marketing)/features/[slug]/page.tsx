import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { FEATURE_CATALOG } from "@/lib/cms/catalog-data";
import { StatusBadge } from "@/components/ui/primitives";

export function generateStaticParams() {
  return FEATURE_CATALOG.map((f) => ({ slug: f.slug }));
}

export default async function FeatureDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const feature = FEATURE_CATALOG.find((f) => f.slug === slug);
  if (!feature) notFound();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <Link href="/features" className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Feature Catalogue
      </Link>

      <div className="mt-5 space-y-4">
        <StatusBadge tone="primary">{feature.owner}</StatusBadge>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">{feature.title}</h1>
        <p className="max-w-2xl text-base leading-relaxed text-[var(--muted-foreground)]">{feature.summary}</p>
      </div>

      <div className="mt-10 grid overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white md:grid-cols-2 md:divide-x md:divide-[var(--border)]">
        <div className="border-b border-[var(--border)] p-6 sm:p-8 md:border-b-0">
          <h2 className="font-display text-xl font-semibold">Operational Capabilities</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {feature.highlights.map((h) => (
              <li key={h} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col justify-between bg-[var(--background)] p-6 sm:p-8">
          <div>
            <h2 className="font-display text-xl font-semibold">Configure Without Code</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted-foreground)]">
              Once provisioned, this module can be enabled, labeled for School or College Mode, and tuned directly from Admin Studio.
            </p>
          </div>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Link href="/demo" className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[var(--primary)] px-4 text-xs font-semibold text-white">
              Test in Sandbox
            </Link>
            <Link href="/request-demo" className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-white">
              Request Access
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
