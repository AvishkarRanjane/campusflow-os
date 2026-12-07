import React, { Suspense } from "react";
import { PricingRoiClient } from "@/components/marketing/PricingRoiClient";
import { getMarketingCatalog } from "@/lib/cms/queries";

async function PricingContent() {
  const { plans } = await getMarketingCatalog();
  return <PricingRoiClient plans={plans} />;
}

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-3xl pb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Institutional Plans &amp; ROI Estimator
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
          Start with a packaged core subscription for Cloud or Self-Hosted deployment, then tailor modules and data migration in your quotation.
        </p>
      </div>
      <Suspense fallback={<div className="py-10 text-sm text-[var(--muted-foreground)]">Loading pricing plans...</div>}>
        <PricingContent />
      </Suspense>
    </div>
  );
}
