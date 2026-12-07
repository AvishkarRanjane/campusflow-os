import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { CreateProposalForm } from "@/components/seller/SellerInteractiveWidgets";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerProposalsPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Proposal &amp; Agreement Management</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Generate custom quotations for incoming requests and deliver directly to Customer Account Portals.
        </p>
      </div>

      <CreateProposalForm requests={data.requests} />

      <div className="space-y-3">
        {data.proposals.map((p) => (
          <PanelCard key={p.id} className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono text-xs font-semibold text-[var(--primary)]">{p.proposal_code}</span>
              <div className="text-sm font-semibold">{p.institution_name} — {p.plan_slug.toUpperCase()} ({p.deployment_type})</div>
              <div className="text-xs text-[var(--muted-foreground)]">Valid until {p.valid_until}</div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-semibold tabular-nums">₹{p.total_amount.toLocaleString("en-IN")}</span>
              <StatusBadge tone={p.status === "APPROVED" ? "success" : "primary"}>{p.status}</StatusBadge>
            </div>
          </PanelCard>
        ))}
      </div>
    </div>
  );
}
