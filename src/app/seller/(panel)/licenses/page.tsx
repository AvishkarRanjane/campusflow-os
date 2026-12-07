import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { SellerQuickMutationButton } from "@/components/seller/SellerInteractiveWidgets";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerLicensesPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">License Entitlements &amp; HMAC Signatures</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Every Cloud, Self-Hosted, or Hybrid deployment receives a signed license with contractual grace-period protection (expired licenses enter read-only export mode rather than deleting student records).
        </p>
      </div>

      <div className="space-y-3">
        {data.licenses.map((lic) => (
          <PanelCard key={lic.id} className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold">{lic.license_key}</span>
                <StatusBadge tone={lic.status === "ACTIVE" ? "success" : "danger"}>{lic.status}</StatusBadge>
              </div>
              <div className="mt-1 text-xs text-[var(--muted-foreground)]">
                {lic.institution_name} • {lic.deployment_type} • Cap {lic.student_limit} students • Expires {lic.expires_at.slice(0, 10)} (Grace: {lic.grace_ends_at.slice(0, 10)})
              </div>
            </div>
            <div className="flex gap-2">
              <SellerQuickMutationButton
                label="Renew +1 Year"
                variant="primary"
                payload={{ action: "MANAGE_LICENSE", licenseId: lic.id, op: "RENEW_YEAR" }}
              />
              {lic.status === "ACTIVE" && (
                <SellerQuickMutationButton
                  label="Revoke"
                  variant="danger"
                  payload={{ action: "MANAGE_LICENSE", licenseId: lic.id, op: "REVOKE" }}
                />
              )}
            </div>
          </PanelCard>
        ))}
      </div>
    </div>
  );
}
