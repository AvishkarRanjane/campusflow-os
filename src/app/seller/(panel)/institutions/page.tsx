import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StatusBadge } from "@/components/ui/primitives";
import { SellerQuickMutationButton } from "@/components/seller/SellerInteractiveWidgets";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerInstitutionsPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Customer &amp; Institution Directory</h2>
          <p className="text-xs text-[var(--muted-foreground)]">
            Manage registered Schools and Colleges, verify account managers, or suspend/reactivate tenant access.
          </p>
        </div>
        <Link href="/seller/deployments" className="rounded-lg bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white">
          + Provision New Institution
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--muted)] text-xs text-[var(--muted-foreground)]">
            <tr>
              <th className="px-4 py-3">Institution</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Deployment</th>
              <th className="px-4 py-3">Domain</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {data.institutions.map((inst) => (
              <tr key={inst.id}>
                <td className="px-4 py-3">
                  <div className="font-semibold">{inst.name}</div>
                  <div className="text-xs text-[var(--muted-foreground)]">{inst.city}, {inst.state} • {inst.short_code}</div>
                </td>
                <td className="px-4 py-3"><StatusBadge tone="primary">{inst.academic_mode}</StatusBadge></td>
                <td className="px-4 py-3 text-xs">{inst.deployment_type}</td>
                <td className="px-4 py-3 font-mono text-xs">{inst.custom_domain}</td>
                <td className="px-4 py-3">
                  <StatusBadge tone={inst.status === "ACTIVE" ? "success" : "danger"}>{inst.status}</StatusBadge>
                </td>
                <td className="px-4 py-3">
                  <SellerQuickMutationButton
                    label={inst.status === "ACTIVE" ? "Suspend" : "Reactivate"}
                    variant={inst.status === "ACTIVE" ? "danger" : "primary"}
                    payload={{
                      action: "TOGGLE_INSTITUTION_STATUS",
                      institutionId: inst.id,
                      status: inst.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
