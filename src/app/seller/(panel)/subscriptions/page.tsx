import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerSubscriptionsPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Active &amp; Pending Subscriptions</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {data.subscriptions.map((s) => (
          <PanelCard key={s.id}>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">{s.institution_name}</h3>
              <StatusBadge tone={s.status === "ACTIVE" ? "success" : "warning"}>{s.status}</StatusBadge>
            </div>
            <div className="mt-2 text-xs text-[var(--muted-foreground)]">
              Plan: <span className="uppercase font-medium text-[var(--foreground)]">{s.plan_slug}</span> • {s.billing_cycle} • Renewal: {s.renewal_date}
            </div>
            <div className="mt-1 text-xs text-[var(--muted-foreground)] tabular-nums">
              Limits: {s.student_limit} students • {s.staff_limit} staff
            </div>
          </PanelCard>
        ))}
      </div>
    </div>
  );
}
