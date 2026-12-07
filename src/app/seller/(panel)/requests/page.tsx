import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { RequestReviewControls } from "@/components/seller/SellerInteractiveWidgets";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerRequestsPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Incoming Institutional Requests</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Evaluate each request, ask for additional institution proof, approve for quotation, or reject with internal notes.
        </p>
      </div>

      <div className="space-y-4">
        {data.requests.map((r) => {
          const mods = JSON.parse(r.required_modules_json || "[]") as string[];
          return (
            <PanelCard key={r.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--primary)]">{r.request_code}</span>
                    <StatusBadge tone={r.status === "APPROVED" ? "success" : r.status === "REJECTED" ? "danger" : "warning"}>
                      {r.status}
                    </StatusBadge>
                  </div>
                  <h3 className="mt-1 text-lg font-semibold">{r.institution_name}</h3>
                  <div className="text-xs text-[var(--muted-foreground)]">
                    {r.contact_person} ({r.official_email} • {r.contact_number}) — {r.city}, {r.state}
                  </div>
                </div>
                <div className="text-right text-xs">
                  <div className="font-medium">{r.student_range} students • {r.staff_range} staff</div>
                  <div className="text-[var(--muted-foreground)]">{r.deployment_preference} • Current: {r.current_system}</div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {mods.map((m) => <StatusBadge key={m}>{m}</StatusBadge>)}
              </div>
              {r.additional_requirements && (
                <p className="mt-2 text-xs text-[var(--muted-foreground)]">Requirement: {r.additional_requirements}</p>
              )}
              {r.applicant_reply && (
                <div className="mt-2 rounded border border-[var(--border)] bg-[var(--background)] p-2 text-xs">
                  <span className="font-semibold">Applicant Reply:</span> {r.applicant_reply}
                </div>
              )}

              <RequestReviewControls
                requestId={r.id}
                currentStatus={r.status}
                currentNotes={r.internal_notes}
                currentPrompt={r.info_prompt}
              />
            </PanelCard>
          );
        })}
      </div>
    </div>
  );
}
