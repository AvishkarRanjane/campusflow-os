import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { DeployInstitutionForm, SellerQuickMutationButton } from "@/components/seller/SellerInteractiveWidgets";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerDeploymentsPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Software Deployment Centre</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Provision Cloud tenants or generate expiring, download-bounded Self-Hosted / Hybrid Docker bundles tied to signed institutional licenses.
        </p>
      </div>

      <DeployInstitutionForm requests={data.requests} />

      <div className="space-y-3">
        <h3 className="text-base font-semibold">Active Deployment Environments</h3>
        {data.deployments.map((dep) => {
          const logs = JSON.parse(dep.logs_json || "[]") as string[];
          return (
            <PanelCard key={dep.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold">{dep.institution_name}</div>
                  <div className="font-mono text-xs text-[var(--muted-foreground)]">
                    {dep.deployment_type} • {dep.target_url} • v{dep.release_version}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone="success">{dep.status}</StatusBadge>
                  <SellerQuickMutationButton
                    label="Mint 24h Installer Token"
                    payload={{
                      action: "CREATE_DOWNLOAD_LINK",
                      institutionId: dep.institution_id,
                      releaseVersion: dep.release_version,
                      ttlHours: 24,
                    }}
                  />
                </div>
              </div>
              <div className="text-xs text-[var(--muted-foreground)]">Logs: {logs.join(" → ")}</div>
            </PanelCard>
          );
        })}
      </div>

      {data.downloadTokens.length > 0 && (
        <PanelCard>
          <h3 className="text-sm font-semibold">Time-Limited Self-Hosted Installer Tokens</h3>
          <div className="mt-3 divide-y divide-[var(--border)] text-xs">
            {data.downloadTokens.map((t) => (
              <div key={t.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="font-mono font-semibold">{t.token}</span>
                <span className="text-[var(--muted-foreground)]">
                  v{t.release_version} • Uses {t.used_count}/{t.max_uses} • Expires {t.expires_at.slice(0, 16)}
                </span>
              </div>
            ))}
          </div>
        </PanelCard>
      )}
    </div>
  );
}
