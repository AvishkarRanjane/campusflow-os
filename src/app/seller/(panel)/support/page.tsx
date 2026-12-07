import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { SellerQuickMutationButton } from "@/components/seller/SellerInteractiveWidgets";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerSupportPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Customer Support Centre</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Triage tickets across onboarding, billing, and hardware integrations. Sensitive institution PII requires explicit customer-granted support access.
        </p>
      </div>

      <div className="space-y-3">
        {data.tickets.map((t) => (
          <PanelCard key={t.id} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-xs font-semibold text-[var(--primary)]">{t.ticket_code}</span>
                <h3 className="text-base font-semibold">{t.subject}</h3>
                <div className="text-xs text-[var(--muted-foreground)]">
                  From: {t.requester_email} • {t.category} • Priority: {t.priority}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge tone={t.status === "RESOLVED" ? "success" : "warning"}>{t.status}</StatusBadge>
                {t.status !== "RESOLVED" && (
                  <SellerQuickMutationButton
                    label="Mark Resolved"
                    variant="primary"
                    payload={{
                      action: "UPDATE_TICKET",
                      ticketId: t.id,
                      status: "RESOLVED",
                      reply: "Resolved by CampusFlow Seller Support Desk.",
                    }}
                  />
                )}
              </div>
            </div>
            <p className="text-xs text-[var(--foreground)]">{t.description}</p>
          </PanelCard>
        ))}
      </div>
    </div>
  );
}
