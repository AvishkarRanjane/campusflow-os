import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerSettingsPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Seller Business &amp; Invoice Settings</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <PanelCard className="space-y-2 text-sm">
          <h3 className="font-semibold">Company &amp; Tax Configuration</h3>
          <div className="text-xs text-[var(--muted-foreground)]">Brand: CampusFlow Institutional Systems Pvt. Ltd.</div>
          <div className="text-xs text-[var(--muted-foreground)]">Default GST Rate: 18% SAC 998314</div>
          <div className="text-xs text-[var(--muted-foreground)]">Invoice Prefix: CF-INV-2026</div>
        </PanelCard>
        <PanelCard className="space-y-2 text-sm">
          <h3 className="font-semibold">Payment &amp; Messaging Adapter Status</h3>
          <div className="flex items-center justify-between text-xs">
            <span>Payment Adapter</span>
            <StatusBadge tone="primary">{process.env.PAYMENT_PROVIDER || "sandbox"}</StatusBadge>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span>Messaging Adapter</span>
            <StatusBadge tone="primary">{process.env.MESSAGING_PROVIDER || "sandbox"}</StatusBadge>
          </div>
        </PanelCard>
      </div>
    </div>
  );
}
