import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { ErpPortalFrame } from "@/components/erp/ErpPortalFrame";
import { getErpContext } from "@/lib/auth-helpers";

async function OfficeLayoutLoader({ children }: { children: React.ReactNode }) {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (ctx.membership.portal_role !== "OFFICE") redirect("/app");

  const wsLabel = ctx.membership.office_workspace.replaceAll("_", " ");
  const nav = [
    { href: "/app/office", label: `${wsLabel} Desk` },
    { href: "/app/hr", label: "Employee Self-Service" },
  ];

  return (
    <ErpPortalFrame
      ctx={ctx}
      portalTitle={`Portal 04 — Office (${wsLabel})`}
      portalSubtitle="Department-Isolated Clerical Operations & Audit Trail"
      navItems={nav}
      searchItems={nav.map((n) => ({ id: n.href, title: n.label, subtitle: "Office Workspace", href: n.href }))}
    >
      {children}
    </ErpPortalFrame>
  );
}

export default function OfficeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Office Workspace...</div>}>
      <OfficeLayoutLoader>{children}</OfficeLayoutLoader>
    </Suspense>
  );
}
