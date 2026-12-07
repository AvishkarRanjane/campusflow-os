import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { ErpPortalFrame } from "@/components/erp/ErpPortalFrame";
import { getErpContext } from "@/lib/auth-helpers";

async function ManagementLayoutLoader({ children }: { children: React.ReactNode }) {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (ctx.membership.portal_role !== "MANAGEMENT") redirect("/app");

  const nav = [
    { href: "/app/management", label: "Executive & Trustee Intelligence" },
  ];

  return (
    <ErpPortalFrame
      ctx={ctx}
      portalTitle="Portal 05 — Management & Trustee"
      portalSubtitle="Strategic Financial, Academic, HR & Risk Intelligence (Read-Only Oversight)"
      navItems={nav}
      searchItems={nav.map((n) => ({ id: n.href, title: n.label, subtitle: "Management Portal", href: n.href }))}
    >
      {children}
    </ErpPortalFrame>
  );
}

export default function ManagementLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Management Portal...</div>}>
      <ManagementLayoutLoader>{children}</ManagementLayoutLoader>
    </Suspense>
  );
}
