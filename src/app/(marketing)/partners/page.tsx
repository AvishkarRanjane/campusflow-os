import React from "react";
import { LeadFormClient } from "@/components/marketing/LeadFormClient";

const PARTNER_TRACKS = [
  ["Implementation Partner", "Lead CSV data migration, staff training, and campus setup via Admin Studio."],
  ["Regional Sales Partner", "Represent CampusFlow across regional school clusters and trusts."],
  ["Referral Partner", "Introduce institutions and track request approvals transparently."],
  ["Hardware / API Partner", "Integrate RFID gates, biometric terminals, and accounting connectors."],
];

export default function PartnersPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Partner &amp; Reseller Program
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
          Collaborate with CampusFlow as an implementation consultant, regional reseller, referral partner, or RFID hardware integrator.
        </p>
      </div>

      <div className="grid grid-cols-1 border-l border-t border-[var(--border)] bg-white sm:grid-cols-2 lg:grid-cols-4">
        {PARTNER_TRACKS.map(([t, d]) => (
          <div key={t} className="border-b border-r border-[var(--border)] p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">{t}</h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]">{d}</p>
          </div>
        ))}
      </div>

      <div className="max-w-3xl">
        <LeadFormClient
          sourceType="PARTNER"
          inquiryOptions={["Implementation Partner", "Regional Sales Partner", "Referral Partner", "Integration Partner"]}
          submitLabel="Submit Partner Application"
        />
      </div>
    </div>
  );
}
