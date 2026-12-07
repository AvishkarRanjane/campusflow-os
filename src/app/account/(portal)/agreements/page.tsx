import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import {
  AcceptAgreementBox,
  InstallerDownloadButton,
  PayInvoiceButton,
} from "@/components/account/CustomerInteractivePanels";
import { getCustomerPortalData } from "@/lib/commercial/customer-queries";

export default async function CustomerAgreementsAndLicensePage() {
  const data = await getCustomerPortalData();
  if (!data) redirect("/account/login");

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold">Agreements, Payments &amp; License Portal</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Sign your software license agreement, settle invoices, and access active cloud URLs or time-limited installer packages.
        </p>
      </div>

      {/* Agreements */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold">Software License Agreements</h3>
        {data.agreements.length === 0 ? (
          <PanelCard className="text-xs text-[var(--muted-foreground)]">
            Agreements appear automatically once you approve a quotation in Proposals.
          </PanelCard>
        ) : (
          data.agreements.map((agr) => (
            <PanelCard key={agr.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold">{agr.agreement_code}</span>
                <StatusBadge tone={agr.status === "ACCEPTED" ? "success" : "warning"}>{agr.status}</StatusBadge>
              </div>
              <p className="text-sm">{agr.terms_summary}</p>
              {agr.status === "PENDING" ? (
                <AcceptAgreementBox agreementId={agr.id} />
              ) : (
                <div className="text-xs text-[#15803D]">
                  Signed by {agr.accepted_by_name} on {agr.accepted_at?.slice(0, 10)}
                </div>
              )}
            </PanelCard>
          ))
        )}
      </div>

      {/* Invoices & Payments */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold">Invoices &amp; Payment History</h3>
        {data.invoices.length === 0 ? (
          <PanelCard className="text-xs text-[var(--muted-foreground)]">No invoices generated yet.</PanelCard>
        ) : (
          data.invoices.map((inv) => (
            <PanelCard key={inv.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-semibold text-[var(--primary)]">{inv.invoice_code}</span>
                  <div className="text-base font-semibold tabular-nums">₹{inv.total_amount.toLocaleString("en-IN")}</div>
                  <div className="text-xs text-[var(--muted-foreground)]">
                    Subtotal ₹{inv.subtotal.toLocaleString("en-IN")} + GST ₹{inv.gst_amount.toLocaleString("en-IN")}
                  </div>
                </div>
                <StatusBadge tone={inv.status === "PAID" ? "success" : "warning"}>{inv.status}</StatusBadge>
              </div>
              {inv.status === "PENDING" ? (
                <PayInvoiceButton invoiceId={inv.id} />
              ) : (
                <div className="text-xs text-[#15803D]">
                  Paid via {inv.payment_method} • Ref: <span className="font-mono">{inv.transaction_ref}</span>
                </div>
              )}
            </PanelCard>
          ))
        )}
      </div>

      {/* License & Download Portal */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold">Active Software License &amp; Deployment Access</h3>
        {!data.license ? (
          <PanelCard className="text-xs text-[var(--muted-foreground)]">
            Once Seller Deployment Centre provisions your environment, your bound license key, Cloud domain, or time-limited Self-Hosted download link will appear here.
          </PanelCard>
        ) : (
          <PanelCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-sm font-semibold">{data.license.license_key}</div>
                <div className="text-xs text-[var(--muted-foreground)]">
                  Deployment: {data.license.deployment_type} • Valid until {data.license.expires_at.slice(0, 10)} • Cap: {data.license.student_limit} students
                </div>
              </div>
              <StatusBadge tone="success">{data.license.status}</StatusBadge>
            </div>
            {data.downloadTokens.map((dl) => (
              <div key={dl.token} className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-4 space-y-2">
                <div className="text-xs">
                  Time-Limited Release Package: <span className="font-mono font-semibold">v{dl.release_version}</span> • Uses: {dl.used_count}/{dl.max_uses} • Expires {dl.expires_at.slice(0, 16)}
                </div>
                <InstallerDownloadButton token={dl.token} />
              </div>
            ))}
          </PanelCard>
        )}
      </div>
    </div>
  );
}
