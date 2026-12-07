import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { PortalShell } from "@/components/shell/PortalShell";
import { getCustomerPortalData } from "@/lib/commercial/customer-queries";

const NAV_ITEMS = [
  { href: "/account/dashboard", label: "Account Dashboard" },
  { href: "/account/institution", label: "My Institution" },
  { href: "/account/requests", label: "My Requests" },
  { href: "/account/proposals", label: "Proposals & Quotations" },
  { href: "/account/agreements", label: "Agreements, Billing & License" },
  { href: "/account/support", label: "Support & Roadmap" },
];

async function AccountShellLoader({ children }: { children: React.ReactNode }) {
  const data = await getCustomerPortalData();
  if (!data) redirect("/account/login");

  const latestReq = data.requests[0];
  return (
    <PortalShell
      portalTitle="Customer Account Portal"
      portalSubtitle={latestReq ? `${latestReq.institution_name} • ${latestReq.request_code}` : "Track Requests, Quotations & Deployment"}
      userName={data.user.name}
      userRoleLabel="Customer Applicant"
      navItems={NAV_ITEMS}
      loginRedirect="/account/login"
      licenseStatusLabel={data.license ? `License ${data.license.status}` : "Pre-Deployment Account"}
      searchItems={NAV_ITEMS.map((n) => ({ id: n.href, title: n.label, subtitle: "Customer Portal", href: n.href }))}
      notifications={
        data.proposals.length > 0
          ? [{ id: "n1", title: `${data.proposals[0].proposal_code} available for review`, time: "Latest update" }]
          : []
      }
    >
      {children}
    </PortalShell>
  );
}

export default function CustomerPortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--muted-foreground)]">Loading customer account...</div>}>
      <AccountShellLoader>{children}</AccountShellLoader>
    </Suspense>
  );
}
