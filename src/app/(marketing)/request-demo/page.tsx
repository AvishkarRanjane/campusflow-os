import React, { Suspense } from "react";
import { CheckCircle2 } from "lucide-react";
import { RequestDemoForm } from "@/components/marketing/RequestDemoForm";

async function RequestDemoBody({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; deployment?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <RequestDemoForm initialPlan={sp.plan || "professional"} initialDeployment={sp.deployment || "CLOUD"} />
      </div>
      <div className="lg:col-span-4">
        <div className="rounded-xl border border-[var(--border-strong)] bg-white p-6">
          <h2 className="font-display text-lg font-semibold">Evaluation Process</h2>
          <ul className="mt-4 divide-y divide-[var(--border)] text-xs leading-relaxed text-[var(--muted-foreground)]">
            {[
              "Instant Request ID (CF-REQ-2026-XXX) generated for live status tracking",
              "Seller evaluation verifies institution type, student count & deployment fit",
              "Itemized module quotation delivered inside your Customer Account Portal",
              "Agreement & payment unlock your Cloud URL or SHA-256 Self-Hosted installer",
              "Five-minute Setup Wizard & CSV migration prepare all 8 portals",
            ].map((step) => (
              <li key={step} className="flex items-start gap-2.5 py-3 first:pt-0 last:pb-0">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function RequestDemoPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; deployment?: string }>;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-3xl pb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Request Access &amp; Custom Quotation
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
          Submit your school or college profile to start controlled evaluation, walkthrough demos, and deployment provisioning.
        </p>
      </div>
      <Suspense fallback={<div className="py-10 text-sm text-[var(--muted-foreground)]">Loading form...</div>}>
        <RequestDemoBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
