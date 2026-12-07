import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const LEGAL_DOCS = [
  { slug: "terms", title: "Terms of Service", summary: "Governing usage of the CampusFlow commercial website, customer portal, and hosted ERP." },
  { slug: "privacy", title: "Privacy Policy", summary: "How student, guardian, faculty, and institutional contact records are protected and isolated." },
  { slug: "cookies", title: "Cookie Policy", summary: "Essential HTTP-only session cookies and preference storage across CampusFlow portals." },
  { slug: "license", title: "Software License Agreement & DPA", summary: "Cloud, Self-Hosted, and Hybrid license terms, grace periods, data export rights, and Data Processing Addendum." },
  { slug: "refund-policy", title: "Refund, Cancellation & Acceptable Use Policy", summary: "Subscription cancellation windows, setup fee rules, and institutional acceptable use guidelines." },
];

export default function LegalHubPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Legal &amp; Institutional Policies
        </h1>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">Effective Date: December 2026</p>
      </div>
      <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white">
        {LEGAL_DOCS.map((doc) => (
          <div key={doc.slug} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <h2 className="font-display text-lg font-semibold">{doc.title}</h2>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">{doc.summary}</p>
            </div>
            <Link
              href={`/legal/${doc.slug}`}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline"
            >
              Read Policy <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
