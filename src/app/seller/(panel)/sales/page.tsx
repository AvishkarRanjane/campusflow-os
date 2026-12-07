import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { SellerQuickMutationButton } from "@/components/seller/SellerInteractiveWidgets";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerSalesLeadsPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Marketing &amp; Website Sales Pipeline</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Leads submitted on /contact and /partners appear here in real time.
        </p>
      </div>

      {data.leads.length === 0 ? (
        <PanelCard className="text-xs text-[var(--muted-foreground)]">
          No contact or partner leads submitted yet. Test submitting on /contact or /partners.
        </PanelCard>
      ) : (
        <div className="space-y-3">
          {data.leads.map((l) => (
            <PanelCard key={l.id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone="primary">{l.source_type}</StatusBadge>
                  <span className="text-xs font-medium text-[var(--muted-foreground)]">{l.inquiry_type}</span>
                </div>
                <div className="mt-1 font-semibold">{l.name} ({l.email})</div>
                <div className="text-xs text-[var(--muted-foreground)]">{l.organization} • {l.message}</div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge tone={l.status === "QUALIFIED" ? "success" : "warning"}>{l.status}</StatusBadge>
                {l.status === "NEW" && (
                  <SellerQuickMutationButton
                    label="Qualify Lead"
                    variant="primary"
                    payload={{ action: "UPDATE_LEAD_STATUS", leadId: l.id, status: "QUALIFIED", notes: "Verified fit" }}
                  />
                )}
              </div>
            </PanelCard>
          ))}
        </div>
      )}
    </div>
  );
}
