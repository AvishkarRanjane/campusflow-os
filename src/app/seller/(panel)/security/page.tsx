import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerSecurityPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Seller Security &amp; Administrative Audit Trail</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Platform administrators manage tenant health and billing without unrestricted access to institution student medical or Aadhaar records.
        </p>
      </div>

      <PanelCard>
        <h3 className="text-sm font-semibold">Seller Staff Roster</h3>
        <div className="mt-3 divide-y divide-[var(--border)] text-xs">
          {data.sellerStaff.map((s) => (
            <div key={s.id} className="flex items-center justify-between py-2">
              <div>
                <span className="font-semibold">{s.name}</span> ({s.email})
              </div>
              <div className="flex gap-2">
                <StatusBadge tone="primary">{s.platformRole}</StatusBadge>
                <StatusBadge tone={s.twoFactorEnabled === 1 ? "success" : "warning"}>
                  {s.twoFactorEnabled === 1 ? "MFA Enabled" : "MFA Recommended"}
                </StatusBadge>
              </div>
            </div>
          ))}
        </div>
      </PanelCard>

      <PanelCard>
        <h3 className="text-sm font-semibold">Administrative &amp; Commercial Audit Log</h3>
        <div className="mt-3 divide-y divide-[var(--border)] text-xs">
          {data.auditLogs.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div>
                <span className="font-mono font-semibold">{a.action}</span> — {a.target_type} ({a.target_id})
              </div>
              <span className="font-mono text-[var(--muted-foreground)]">{a.created_at}</span>
            </div>
          ))}
        </div>
      </PanelCard>
    </div>
  );
}
