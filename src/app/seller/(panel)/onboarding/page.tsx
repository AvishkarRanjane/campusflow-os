import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { SellerQuickMutationButton } from "@/components/seller/SellerInteractiveWidgets";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerOnboardingPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Customer Onboarding &amp; Go-Live Checklists</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Verify institutional academic setup, CSV data migration, and principal sign-off per customer tenant.
        </p>
      </div>

      <div className="space-y-3">
        {data.onboarding.map((step) => (
          <PanelCard key={step.id} className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[var(--primary)]">{step.institution_name}</div>
              <div className="text-sm font-semibold">{step.title}</div>
              <div className="text-xs text-[var(--muted-foreground)]">{step.notes || "Awaiting verification"}</div>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge tone={step.completed === 1 ? "success" : "warning"}>
                {step.completed === 1 ? "Verified" : "Pending"}
              </StatusBadge>
              <SellerQuickMutationButton
                label={step.completed === 1 ? "Reopen" : "Verify Done"}
                payload={{
                  action: "TOGGLE_ONBOARDING_STEP",
                  stepId: step.id,
                  institutionId: step.institution_id,
                  completed: step.completed !== 1,
                }}
              />
            </div>
          </PanelCard>
        ))}
      </div>
    </div>
  );
}
