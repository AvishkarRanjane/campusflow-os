import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { PortalShell } from "@/components/shell/PortalShell";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

const SELLER_NAV = [
  { href: "/seller/dashboard", label: "01. Main Dashboard" },
  { href: "/seller/institutions", label: "02. Institutions" },
  { href: "/seller/requests", label: "03. Incoming Requests" },
  { href: "/seller/demos", label: "04. Demo Management" },
  { href: "/seller/pricing", label: "05. Plans & Pricing" },
  { href: "/seller/proposals", label: "06. Proposals & Agreements" },
  { href: "/seller/subscriptions", label: "07. Subscriptions" },
  { href: "/seller/licenses", label: "07b. License Generator" },
  { href: "/seller/deployments", label: "08. Deployment Centre" },
  { href: "/seller/releases", label: "09. Software Releases" },
  { href: "/seller/billing", label: "10. Billing & Payments" },
  { href: "/seller/onboarding", label: "11. Customer Onboarding" },
  { href: "/seller/support", label: "12. Support Centre" },
  { href: "/seller/sales", label: "13. Marketing & Leads" },
  { href: "/seller/website-cms", label: "14. Website CMS" },
  { href: "/seller/analytics", label: "15. Platform Analytics" },
  { href: "/seller/security", label: "16. Security & Audit" },
  { href: "/seller/settings", label: "17. Seller Settings" },
];

async function SellerShellLoader({ children }: { children: React.ReactNode }) {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  const pendingCount = data.requests.filter((r) => r.status === "NEW" || r.status === "PENDING_REVIEW").length;
  const navWithBadges = SELLER_NAV.map((n) =>
    n.href === "/seller/requests" && pendingCount > 0 ? { ...n, badge: String(pendingCount) } : n,
  );

  return (
    <PortalShell
      portalTitle="Seller Control Panel"
      portalSubtitle="Commercial Requests • Licensing • Deployments • Website CMS"
      userName={data.seller.name}
      userRoleLabel={data.seller.platformRole}
      navItems={navWithBadges}
      loginRedirect="/seller/login"
      licenseStatusLabel="Platform Owner Workspace"
      searchItems={SELLER_NAV.map((n) => ({ id: n.href, title: n.label, subtitle: "Seller Console", href: n.href }))}
      notifications={data.requests.slice(0, 3).map((r) => ({
        id: r.id,
        title: `${r.request_code}: ${r.institution_name} (${r.status})`,
        time: r.created_at.slice(0, 10),
      }))}
    >
      {children}
    </PortalShell>
  );
}

export default function SellerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--muted-foreground)]">Loading Seller Control Panel...</div>}>
      <SellerShellLoader>{children}</SellerShellLoader>
    </Suspense>
  );
}
