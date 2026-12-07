import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { ErpPortalFrame } from "@/components/erp/ErpPortalFrame";
import { getErpContext } from "@/lib/auth-helpers";

const FACULTY_NAV = [
  { href: "/app/faculty", label: "Faculty Dashboard & Classes" },
  { href: "/app/hr", label: "My Payslips & Staff Leave" },
  { href: "/app/automation", label: "PTM Automation Rules" },
];

async function FacultyLayoutLoader({ children }: { children: React.ReactNode }) {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (ctx.membership.portal_role !== "TEACHER") redirect("/app");

  return (
    <ErpPortalFrame
      ctx={ctx}
      portalTitle="Portal 02 — Faculty & Teacher"
      portalSubtitle="Assigned Classes • Attendance • Syllabus • Marks • PTMs"
      navItems={FACULTY_NAV}
      searchItems={FACULTY_NAV.map((n) => ({ id: n.href, title: n.label, subtitle: "Faculty Portal", href: n.href }))}
    >
      {children}
    </ErpPortalFrame>
  );
}

export default function FacultyLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Faculty Portal...</div>}>
      <FacultyLayoutLoader>{children}</FacultyLayoutLoader>
    </Suspense>
  );
}
