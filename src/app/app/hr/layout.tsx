import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { ErpPortalFrame } from "@/components/erp/ErpPortalFrame";
import { getErpContext } from "@/lib/auth-helpers";
import { resolvePortalHomePath } from "@/lib/rbac";

async function HrLayoutLoader({ children }: { children: React.ReactNode }) {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (ctx.membership.portal_role === "STUDENT" || ctx.membership.portal_role === "PARENT") {
    redirect("/app");
  }

  const isHrAdmin = ctx.membership.portal_role === "HR_MANAGER";
  const backHome = resolvePortalHomePath(ctx.membership.portal_role);
  const nav = isHrAdmin
    ? [
        { href: "/app/hr", label: "HR Workspace & Self-Service" },
        { href: "/app/automation", label: "Leave Automation Rules" },
      ]
    : [
        { href: backHome, label: "← Back to My Portal" },
        { href: "/app/hr", label: "Employee Self-Service" },
      ];

  return (
    <ErpPortalFrame
      ctx={ctx}
      portalTitle={isHrAdmin ? "Portal 07 — HR Manager & Payroll" : "Portal 07 — Employee Self-Service"}
      portalSubtitle={
        isHrAdmin
          ? "Employee Directory • Staff Leaves • Payroll Processing • Appraisals"
          : "My Profile • Apply Leave • Download Payslip (HR Admin Isolated)"
      }
      navItems={nav}
      searchItems={nav.map((n) => ({ id: n.href, title: n.label, subtitle: "HR & Staff", href: n.href }))}
    >
      {children}
    </ErpPortalFrame>
  );
}

export default function HrLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading HR &amp; Employee Portal...</div>}>
      <HrLayoutLoader>{children}</HrLayoutLoader>
    </Suspense>
  );
}
