import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { ErpPortalFrame } from "@/components/erp/ErpPortalFrame";
import { getErpContext } from "@/lib/auth-helpers";

const STUDENT_NAV = [
  { href: "/app/student", label: "Student Overview & Academics" },
  { href: "/external/greenwood-school", label: "Public Campus Microsite" },
];

async function StudentLayoutLoader({ children }: { children: React.ReactNode }) {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (ctx.membership.portal_role !== "STUDENT") redirect("/app");

  return (
    <ErpPortalFrame
      ctx={ctx}
      portalTitle="Portal 01 — Student Interface"
      portalSubtitle="Timetable • Homework • Attendance • Exams & Results • Fees • Certificates"
      navItems={STUDENT_NAV}
      searchItems={STUDENT_NAV.map((n) => ({ id: n.href, title: n.label, subtitle: "Student Portal", href: n.href }))}
    >
      {children}
    </ErpPortalFrame>
  );
}

export default function StudentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Student Portal...</div>}>
      <StudentLayoutLoader>{children}</StudentLayoutLoader>
    </Suspense>
  );
}
