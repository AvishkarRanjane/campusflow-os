import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { ErpPortalFrame } from "@/components/erp/ErpPortalFrame";
import { getErpContext } from "@/lib/auth-helpers";
import { resolvePortalHomePath } from "@/lib/rbac";

async function AutomationLayoutLoader({ children }: { children: React.ReactNode }) {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");

  const home = resolvePortalHomePath(ctx.membership.portal_role);
  const nav = [
    { href: home, label: "← Back to My Portal" },
    { href: "/app/automation", label: "Automation & Notification Control" },
  ];

  return (
    <ErpPortalFrame
      ctx={ctx}
      portalTitle="Central Automation & Notification Control"
      portalSubtitle="Shared Event Engine • Role-Scoped Rule Ownership • Deduplicated Delivery Logs"
      navItems={nav}
      searchItems={nav.map((n) => ({ id: n.href, title: n.label, subtitle: "Automation", href: n.href }))}
    >
      {children}
    </ErpPortalFrame>
  );
}

export default function AutomationLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Automation Engine...</div>}>
      <AutomationLayoutLoader>{children}</AutomationLayoutLoader>
    </Suspense>
  );
}
