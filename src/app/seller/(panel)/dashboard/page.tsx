import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { KpiTile, PanelCard, StatusBadge } from "@/components/ui/primitives";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerDashboardPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  const activeInstitutions = data.institutions.filter((i) => i.status === "ACTIVE").length;
  const pendingRequests = data.requests.filter((r) => ["NEW", "PENDING_REVIEW", "UNDER_EVALUATION", "MORE_INFO_REQUIRED"].includes(r.status)).length;
  const approvedRequests = data.requests.filter((r) => r.status === "APPROVED").length;
  const rejectedRequests = data.requests.filter((r) => r.status === "REJECTED").length;
  const paidRevenue = data.invoices.filter((i) => i.status === "PAID").reduce((a, b) => a + b.total_amount, 0);
  const estMrr = data.subscriptions.filter((s) => s.status === "ACTIVE").length * 15999 + Math.round(paidRevenue / 12);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Total Institutions" value={data.institutions.length} hint={`${activeInstitutions} active deployments`} tone="primary" />
        <KpiTile label="Incoming Requests" value={data.requests.length} hint={`${pendingRequests} pending • ${approvedRequests} approved • ${rejectedRequests} rejected`} />
        <KpiTile label="Est. MRR / Revenue" value={`₹${estMrr.toLocaleString("en-IN")}`} hint={`Paid invoices: ₹${paidRevenue.toLocaleString("en-IN")}`} tone="success" />
        <KpiTile label="Active Licenses & Tickets" value={`${data.licenses.filter((l) => l.status === "ACTIVE").length} / ${data.tickets.filter((t) => t.status !== "RESOLVED").length}`} hint="Active licenses / open support" />
      </div>

      {/* 6 Quick Actions */}
      <PanelCard>
        <h2 className="text-sm font-semibold">Quick Seller Operations</h2>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          {[
            { href: "/seller/deployments", label: "Add Institution", desc: "Provision tenant" },
            { href: "/seller/requests", label: "Review Requests", desc: `${pendingRequests} waiting` },
            { href: "/seller/proposals", label: "Create Proposal", desc: "Send quotation" },
            { href: "/seller/deployments", label: "Deploy Software", desc: "Cloud / Self-Hosted" },
            { href: "/seller/licenses", label: "Manage Licenses", desc: "Renew or revoke" },
            { href: "/seller/support", label: "Support Centre", desc: `${data.tickets.length} tickets` },
          ].map((qa) => (
            <Link key={qa.label} href={qa.href} className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 hover:border-[var(--primary)] hover:bg-white">
              <div className="text-xs font-semibold text-[var(--foreground)]">{qa.label}</div>
              <div className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">{qa.desc}</div>
            </Link>
          ))}
        </div>
      </PanelCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <PanelCard>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Latest Requests</h2>
            <Link href="/seller/requests" className="text-xs font-semibold text-[var(--primary)] hover:underline">Manage All →</Link>
          </div>
          <div className="mt-3 divide-y divide-[var(--border)] text-xs">
            {data.requests.slice(0, 5).map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2.5">
                <div>
                  <div className="font-semibold">{r.institution_name}</div>
                  <div className="font-mono text-[var(--muted-foreground)]">{r.request_code} • {r.deployment_preference}</div>
                </div>
                <StatusBadge tone={r.status === "APPROVED" ? "success" : r.status === "REJECTED" ? "danger" : "warning"}>
                  {r.status}
                </StatusBadge>
              </div>
            ))}
          </div>
        </PanelCard>

        <PanelCard>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent Platform Audit Trail</h2>
            <Link href="/seller/security" className="text-xs font-semibold text-[var(--primary)] hover:underline">Security Centre →</Link>
          </div>
          <div className="mt-3 divide-y divide-[var(--border)] text-xs">
            {data.auditLogs.slice(0, 5).map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2.5">
                <div>
                  <div className="font-mono font-semibold">{a.action}</div>
                  <div className="text-[var(--muted-foreground)]">{a.target_type} • {a.target_id}</div>
                </div>
                <span className="font-mono text-[11px] text-[var(--muted-foreground)]">{a.created_at.slice(0, 10)}</span>
              </div>
            ))}
          </div>
        </PanelCard>
      </div>
    </div>
  );
}
