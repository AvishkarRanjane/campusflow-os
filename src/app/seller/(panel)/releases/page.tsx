import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerReleasesPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Software Version &amp; Release Management</h2>
      <div className="space-y-3">
        {data.releases.map((rel) => (
          <PanelCard key={rel.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold">v{rel.version}</span>
                <span className="text-base font-semibold">{rel.title}</span>
              </div>
              <div className="flex gap-2">
                {rel.security_patch === 1 && <StatusBadge tone="warning">Security Patch</StatusBadge>}
                {rel.is_current === 1 && <StatusBadge tone="success">Current Release</StatusBadge>}
              </div>
            </div>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">{rel.release_notes}</p>
            <div className="mt-2 font-mono text-[11px] text-[var(--muted-foreground)]">
              Compatibility: {rel.compatibility_notes} • SHA-256: {rel.package_sha256.slice(0, 20)}...
            </div>
          </PanelCard>
        ))}
      </div>
    </div>
  );
}
