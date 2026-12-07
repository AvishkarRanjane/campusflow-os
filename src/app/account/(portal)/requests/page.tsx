import React from "react";
import { redirect } from "next/navigation";
import { InlineCallout, PanelCard, StatusBadge } from "@/components/ui/primitives";
import { LinkRequestForm, ReplyInfoBox } from "@/components/account/CustomerInteractivePanels";
import { getCustomerPortalData } from "@/lib/commercial/customer-queries";

export default async function CustomerRequestsPage() {
  const data = await getCustomerPortalData();
  if (!data) redirect("/account/login");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">My Requests &amp; Evaluation History</h2>
          <p className="text-xs text-[var(--muted-foreground)]">
            Respond promptly when the Seller Ops team requests additional institutional details.
          </p>
        </div>
        <LinkRequestForm />
      </div>

      <div className="space-y-4">
        {data.requests.map((r) => (
          <PanelCard key={r.id} className="space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-xs font-semibold text-[var(--primary)]">{r.request_code}</span>
                <h3 className="text-base font-semibold">{r.institution_name}</h3>
              </div>
              <StatusBadge tone={r.status === "APPROVED" ? "success" : r.status === "REJECTED" ? "danger" : "warning"}>
                {r.status.replaceAll("_", " ")}
              </StatusBadge>
            </div>
            <div className="text-xs text-[var(--muted-foreground)]">
              Preference: {r.deployment_preference} • Students: {r.student_range} • Assigned Manager: {r.assigned_manager}
            </div>
            {r.info_prompt && (
              <InlineCallout
                tone="warning"
                title="Additional Information Requested by Seller"
                message={r.info_prompt}
              />
            )}
            {r.status === "MORE_INFO_REQUIRED" && <ReplyInfoBox requestId={r.id} />}
            {r.applicant_reply && (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-xs">
                <span className="font-semibold">Your latest reply:</span> {r.applicant_reply}
              </div>
            )}
          </PanelCard>
        ))}
      </div>
    </div>
  );
}
