import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PanelCard } from "@/components/ui/primitives";

const DOCS: Record<string, { title: string; sections: Array<{ h: string; p: string }> }> = {
  terms: {
    title: "Terms of Service",
    sections: [
      { h: "1. Authorized Institutional Access", p: "CampusFlow OS ERP environments are provisioned only after request evaluation, agreement acceptance, and license issuance. Visitors may use /demo solely with fictional sandbox data." },
      { h: "2. Account Security", p: "Institutions are responsible for managing role assignments via Admin Studio and enabling MFA for Principal, Accountant, and Admin accounts." },
    ],
  },
  privacy: {
    title: "Privacy Policy & Children's Data Protection",
    sections: [
      { h: "1. Tenant Ownership", p: "Each school or college retains sole ownership of its student, guardian, faculty, and financial records. CampusFlow processes institutional records exclusively to deliver authorized ERP workflows." },
      { h: "2. Guardian & Sensitive Record Safeguards", p: "Parent access requires verified guardian linkage. Sensitive medical notes and masked IDs are hidden from Platform Super Admins unless an explicit time-limited Scoped Support Grant is approved and logged." },
    ],
  },
  cookies: {
    title: "Cookie Policy",
    sections: [
      { h: "1. Essential Authentication Cookies", p: "CampusFlow uses HTTP-only, SameSite-protected session cookies via Better Auth to keep Customer, Seller, and ERP sessions secure, plus minimal context cookies for selected active institution/role." },
    ],
  },
  license: {
    title: "Software License Agreement & Data Processing Addendum (DPA)",
    sections: [
      { h: "1. Cloud, Self-Hosted & Hybrid Entitlements", p: "Each license binds an institution ID, deployment type, student cap, enabled modules, and validity window using HMAC-SHA256 signatures. Self-hosted installer links expire automatically and are download-bounded." },
      { h: "2. Expiry Grace Period & Data Export Guarantee", p: "License expiration never silently deletes student records. Institutions enter a contractual grace period followed by read-only data preservation and CSV/JSON export access." },
    ],
  },
  "refund-policy": {
    title: "Refund, Cancellation & Acceptable Use Policy",
    sections: [
      { h: "1. Subscriptions & Setup Services", p: "Annual cloud subscriptions may be cancelled prior to renewal. One-time onboarding, custom data migration, and hardware configuration charges follow signed quotation milestones." },
      { h: "2. Acceptable Use", p: "Users may not bypass RBAC boundaries, share Seller credentials, or upload unlawful content." },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(DOCS).map((slug) => ({ slug }));
}

export default async function LegalDocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = DOCS[slug];
  if (!doc) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <Link href="/legal" className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
        <ArrowLeft className="h-3.5 w-3.5" /> All Legal Policies
      </Link>
      <h1 className="font-display text-4xl tracking-tight">{doc.title}</h1>
      <PanelCard className="space-y-6 p-6 sm:p-8">
        {doc.sections.map((s) => (
          <div key={s.h}>
            <h2 className="text-base font-semibold">{s.h}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted-foreground)]">{s.p}</p>
          </div>
        ))}
      </PanelCard>
    </div>
  );
}
