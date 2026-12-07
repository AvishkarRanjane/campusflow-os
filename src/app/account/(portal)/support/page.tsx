import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { CustomerTicketForm, RoadmapVoteButton } from "@/components/account/CustomerInteractivePanels";
import { getCustomerPortalData } from "@/lib/commercial/customer-queries";

export default async function CustomerSupportPage() {
  const data = await getCustomerPortalData();
  if (!data) redirect("/account/login");

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold">Customer Support &amp; Feature Roadmap</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Submit onboarding or technical tickets and vote on upcoming CampusFlow releases.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <CustomerTicketForm />
        </div>
        <div className="space-y-3 lg:col-span-7">
          <h3 className="text-base font-semibold">My Support Tickets</h3>
          {data.tickets.length === 0 ? (
            <PanelCard className="text-xs text-[var(--muted-foreground)]">No tickets opened yet.</PanelCard>
          ) : (
            data.tickets.map((t) => (
              <PanelCard key={t.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[var(--primary)]">{t.ticket_code}</span>
                  <StatusBadge tone={t.status === "RESOLVED" ? "success" : "warning"}>{t.status}</StatusBadge>
                </div>
                <div className="font-semibold text-sm">{t.subject}</div>
                <p className="text-xs text-[var(--muted-foreground)]">{t.description}</p>
              </PanelCard>
            ))
          )}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-semibold">Product Roadmap Voting</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {data.roadmap.map((r) => (
            <PanelCard key={r.id} className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[var(--primary)]">{r.category}</div>
                <div className="text-sm font-semibold">{r.title}</div>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">{r.description}</p>
              </div>
              <RoadmapVoteButton itemId={r.id} votes={r.votes_count} status={r.status} />
            </PanelCard>
          ))}
        </div>
      </div>
    </div>
  );
}
