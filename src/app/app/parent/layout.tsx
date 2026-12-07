import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { ErpPortalFrame } from "@/components/erp/ErpPortalFrame";
import { getErpContext } from "@/lib/auth-helpers";

const PARENT_NAV = [
  { href: "/app/parent", label: "Verified Guardian Overview" },
];

async function ParentLayoutLoader({ children }: { children: React.ReactNode }) {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (ctx.membership.portal_role !== "PARENT") redirect("/app");

  return (
    <ErpPortalFrame
      ctx={ctx}
      portalTitle="Portal 01 — Parent & Guardian Interface"
      portalSubtitle="Verified Guardian Access Only • Child Switcher • PTM Booking • Fee Checkout"
      navItems={PARENT_NAV}
      searchItems={PARENT_NAV.map((n) => ({ id: n.href, title: n.label, subtitle: "Parent Portal", href: n.href }))}
    >
      {children}
    </ErpPortalFrame>
  );
}

export default function ParentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Parent Portal...</div>}>
      <ParentLayoutLoader>{children}</ParentLayoutLoader>
    </Suspense>
  );
}
