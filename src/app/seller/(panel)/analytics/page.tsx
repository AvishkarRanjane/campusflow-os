import React from "react";
import { redirect } from "next/navigation";
import { KpiTile, PanelCard } from "@/components/ui/primitives";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerAnalyticsPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  const schoolCount = data.institutions.filter((i) => i.academic_mode === "SCHOOL").length;
  const collegeCount = data.institutions.filter((i) => i.academic_mode === "COLLEGE").length;
  const approvedCount = data.requests.filter((r) => r.status === "APPROVED").length;
  const convRate = data.requests.length ? Math.round((approvedCount / data.requests.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Platform Commercial Analytics</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="School Mode Tenants" value={schoolCount} />
        <KpiTile label="College Mode Tenants" value={collegeCount} />
        <KpiTile label="Request Approval Rate" value={`${convRate}%`} tone="primary" />
        <KpiTile label="Total Support Tickets" value={data.tickets.length} />
      </div>
      <PanelCard>
        <h3 className="text-base font-semibold">Module Adoption &amp; Deployment Mix</h3>
        <p className="mt-1 text-xs text-[var(--muted-foreground)]">
          Cloud Hosted remains default for K-12 schools, while Engineering and Degree campuses adopt Hybrid or Self-Hosted deployments.
        </p>
      </PanelCard>
    </div>
  );
}
