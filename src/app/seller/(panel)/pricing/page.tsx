import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { SellerQuickMutationButton } from "@/components/seller/SellerInteractiveWidgets";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerPricingPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Plans &amp; Pricing Management</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Prices and limits stored here render live on the public /pricing page and ROI recommendations.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {data.plans.map((p) => (
          <PanelCard key={p.id} className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">{p.name}</h3>
                <p className="text-xs text-[var(--muted-foreground)]">{p.target_customer}</p>
              </div>
              <StatusBadge tone="primary">{p.slug}</StatusBadge>
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-xs tabular-nums">
              <div><span className="block text-[var(--muted-foreground)]">Cloud/yr</span><span className="font-semibold">₹{p.annual_price.toLocaleString("en-IN")}</span></div>
              <div><span className="block text-[var(--muted-foreground)]">Self-Hosted</span><span className="font-semibold">₹{p.self_hosted_price.toLocaleString("en-IN")}</span></div>
              <div><span className="block text-[var(--muted-foreground)]">Student Cap</span><span className="font-semibold">{p.student_limit}</span></div>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--muted-foreground)]">SLA: {p.support_sla}</span>
              {p.annual_price > 0 && (
                <SellerQuickMutationButton
                  label="+500 Student Cap"
                  payload={{
                    action: "UPDATE_PLAN",
                    planId: p.id,
                    annualPrice: p.annual_price,
                    selfHostedPrice: p.self_hosted_price,
                    studentLimit: p.student_limit + 500,
                    supportSla: p.support_sla,
                  }}
                />
              )}
            </div>
          </PanelCard>
        ))}
      </div>
    </div>
  );
}
