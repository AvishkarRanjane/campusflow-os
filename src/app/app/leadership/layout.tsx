import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { ErpPortalFrame } from "@/components/erp/ErpPortalFrame";
import { getErpContext } from "@/lib/auth-helpers";

const LEADERSHIP_ROLES = new Set(["SUPERVISOR", "HOD", "COORDINATOR", "VICE_PRINCIPAL", "PRINCIPAL"]);

async function LeadershipLayoutLoader({ children }: { children: React.ReactNode }) {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (!LEADERSHIP_ROLES.has(ctx.membership.portal_role)) redirect("/app");

  const nav = [
    { href: "/app/leadership", label: "Leadership Overview & Approvals" },
    ...(ctx.membership.portal_role === "PRINCIPAL"
      ? [{ href: "/app/institution-admin/studio", label: "Manage Staff, Classes & Branding" }]
      : []),
    { href: "/app/automation", label: "Automation Control" },
    { href: "/app/hr", label: "Employee Self-Service" },
  ];

  return (
    <ErpPortalFrame
      ctx={ctx}
      portalTitle={`Portal 03 — Academic Leadership (${ctx.membership.portal_role.replaceAll("_", " ")})`}
      portalSubtitle="Academic Supervision • Attendance Approvals • Result Publication Lock • Notices"
      navItems={nav}
      searchItems={nav.map((n) => ({ id: n.href, title: n.label, subtitle: "Leadership Portal", href: n.href }))}
    >
      {children}
    </ErpPortalFrame>
  );
}

export default function LeadershipLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Leadership Portal...</div>}>
      <LeadershipLayoutLoader>{children}</LeadershipLayoutLoader>
    </Suspense>
  );
}
