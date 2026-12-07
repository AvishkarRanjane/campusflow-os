import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerDemosPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Demo Management &amp; Guided Walkthroughs</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Public visitors explore the unauthenticated sandbox at /demo; manage dedicated prospect demo sessions and conversion below.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {data.requests.map((r) => (
          <PanelCard key={r.id}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-[var(--primary)]">{r.request_code}</span>
              <StatusBadge tone="primary">{r.institution_type}</StatusBadge>
            </div>
            <h3 className="mt-1.5 font-semibold">{r.institution_name}</h3>
            <p className="text-xs text-[var(--muted-foreground)]">{r.official_email} • {r.deployment_preference}</p>
          </PanelCard>
        ))}
      </div>
    </div>
  );
}
