import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { ProposalDecisionBar } from "@/components/account/CustomerInteractivePanels";
import { getCustomerPortalData } from "@/lib/commercial/customer-queries";

export default async function CustomerProposalsPage() {
  const data = await getCustomerPortalData();
  if (!data) redirect("/account/login");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Proposals &amp; Quotations</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Approve your tailored quotation to trigger agreement generation and billing invoice creation.
        </p>
      </div>

      {data.proposals.length === 0 ? (
        <PanelCard>No proposals issued yet. Once Seller Ops approves your request, your custom quotation appears here.</PanelCard>
      ) : (
        <div className="space-y-4">
          {data.proposals.map((p) => {
            const mods = JSON.parse(p.selected_modules_json || "[]") as string[];
            return (
              <PanelCard key={p.id} className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <div>
                    <span className="font-mono text-xs font-semibold text-[var(--primary)]">{p.proposal_code}</span>
                    <h3 className="text-lg font-semibold uppercase">{p.plan_slug} Plan • {p.deployment_type}</h3>
                  </div>
                  <StatusBadge tone={p.status === "APPROVED" ? "success" : "primary"}>{p.status}</StatusBadge>
                </div>

                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-5">
                  <div><span className="block text-xs text-[var(--muted-foreground)]">Base Plan</span><span className="font-medium tabular-nums">₹{p.base_amount.toLocaleString("en-IN")}</span></div>
                  <div><span className="block text-xs text-[var(--muted-foreground)]">Modules Add-On</span><span className="font-medium tabular-nums">₹{p.modules_amount.toLocaleString("en-IN")}</span></div>
                  <div><span className="block text-xs text-[var(--muted-foreground)]">Setup &amp; Migration</span><span className="font-medium tabular-nums">₹{p.setup_fee.toLocaleString("en-IN")}</span></div>
                  <div><span className="block text-xs text-[var(--muted-foreground)]">Discount</span><span className="font-medium tabular-nums text-[#15803D]">-₹{p.discount_amount.toLocaleString("en-IN")}</span></div>
                  <div><span className="block text-xs text-[var(--muted-foreground)]">Total (incl. {p.gst_rate}% GST)</span><span className="text-lg font-semibold tabular-nums">₹{p.total_amount.toLocaleString("en-IN")}</span></div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {mods.map((m) => <StatusBadge key={m}>{m}</StatusBadge>)}
                </div>
                {p.notes && <p className="mt-3 text-xs text-[var(--muted-foreground)]">Notes: {p.notes}</p>}

                <ProposalDecisionBar proposalId={p.id} status={p.status} />
              </PanelCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
