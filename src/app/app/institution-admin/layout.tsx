import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { ErpPortalFrame } from "@/components/erp/ErpPortalFrame";
import { getErpContext } from "@/lib/auth-helpers";

const ADMIN_NAV = [
  { href: "/app/institution-admin", label: "Platform & Infra Overview" },
  { href: "/app/institution-admin/setup", label: "5-Minute Setup Wizard" },
  { href: "/app/institution-admin/studio", label: "Edit Everything Studio" },
  { href: "/app/automation", label: "Automation Control" },
  { href: "/app/hr", label: "Employee Self-Service" },
];

async function AdminLayoutLoader({ children }: { children: React.ReactNode }) {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (ctx.membership.portal_role !== "INSTITUTION_ADMIN" && ctx.membership.portal_role !== "PRINCIPAL") {
    redirect("/app");
  }

  return (
    <ErpPortalFrame
      ctx={ctx}
      portalTitle="Portal 06 — Super Admin & System Control"
      portalSubtitle="Setup Wizard • No-Code Studio • RBAC • Security & Backups"
      navItems={ADMIN_NAV}
      searchItems={ADMIN_NAV.map((n) => ({ id: n.href, title: n.label, subtitle: "Admin Portal", href: n.href }))}
    >
      {children}
    </ErpPortalFrame>
  );
}

export default function InstitutionAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Admin Control...</div>}>
      <AdminLayoutLoader>{children}</AdminLayoutLoader>
    </Suspense>
  );
}
