import React from "react";
import { redirect } from "next/navigation";
import { KpiTile, PanelCard, StatusBadge } from "@/components/ui/primitives";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerBillingPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  const paid = data.invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.total_amount, 0);
  const pending = data.invoices.filter((i) => i.status === "PENDING").reduce((s, i) => s + i.total_amount, 0);

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Billing, Invoices &amp; GST Collections</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiTile label="Collected Revenue" value={`₹${paid.toLocaleString("en-IN")}`} tone="success" />
        <KpiTile label="Pending Invoices" value={`₹${pending.toLocaleString("en-IN")}`} tone="warning" />
        <KpiTile label="Total Invoices Issued" value={data.invoices.length} />
      </div>

      <div className="space-y-3">
        {data.invoices.length === 0 ? (
          <PanelCard className="text-xs text-[var(--muted-foreground)]">Invoices appear here when customers approve quotations.</PanelCard>
        ) : (
          data.invoices.map((inv) => (
            <PanelCard key={inv.id} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono text-xs font-semibold text-[var(--primary)]">{inv.invoice_code}</span>
                <div className="text-sm font-semibold">{inv.customer_name}</div>
                <div className="text-xs text-[var(--muted-foreground)]">
                  Subtotal ₹{inv.subtotal.toLocaleString("en-IN")} + GST ₹{inv.gst_amount.toLocaleString("en-IN")}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold tabular-nums">₹{inv.total_amount.toLocaleString("en-IN")}</span>
                <StatusBadge tone={inv.status === "PAID" ? "success" : "warning"}>{inv.status}</StatusBadge>
              </div>
            </PanelCard>
          ))
        )}
      </div>
    </div>
  );
}
