import React, { Suspense } from "react";
import { connection } from "next/server";
import { getDb, queryOne } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";
import { isDemoQuickLoginEnabled } from "@/lib/demo-auth";
import { PortalLoginForm, type DemoAccountPreset } from "@/components/auth/PortalLoginForm";

const ERP_PRESETS: DemoAccountPreset[] = [
  { label: "Institution Super Admin", roleTag: "Portal 06 • Setup & Studio (School)", email: "admin@greenwood.edu.in" },
  { label: "Principal (Dr. Kavita Iyer)", roleTag: "Portal 03 • Leadership (School)", email: "principal@greenwood.edu.in" },
  { label: "Faculty (Ananya Deshpande)", roleTag: "Portal 02 • Teacher (10-A)", email: "teacher.ananya@greenwood.edu.in" },
  { label: "Student (Aarav Mehta)", roleTag: "Portal 01 • Student View", email: "student.aarav@greenwood.edu.in" },
  { label: "Parent (Meera Mehta)", roleTag: "Portal 01 • Verified Guardian", email: "parent.meera@greenwood.edu.in" },
  { label: "Accountant (Mahesh Gokhale)", roleTag: "Portal 04 • Office Accountant", email: "accountant@greenwood.edu.in" },
  { label: "Admission Clerk (Pooja)", roleTag: "Portal 04 • Office Admissions", email: "admission@greenwood.edu.in" },
  { label: "Registrar (Shraddha)", roleTag: "Portal 04 • Certificates & Docs", email: "registrar@greenwood.edu.in" },
  { label: "Exam Clerk (Nikhil)", roleTag: "Portal 04 • Office Exams", email: "examclerk@greenwood.edu.in" },
  { label: "Office Superintendent", roleTag: "Portal 04 • Office-Wide", email: "superintendent@greenwood.edu.in" },
  { label: "Managing Trustee (Arvind)", roleTag: "Portal 05 • Management", email: "trustee@greenwood.edu.in" },
  { label: "HR Manager (Sunita Rao)", roleTag: "Portal 07 • HR & Payroll", email: "hr@greenwood.edu.in" },
  { label: "College Mode Admin (Aurelia)", roleTag: "Portal 06 • Engineering College", email: "admin@aurelia.edu.in" },
  { label: "College Student (Rohan Hegde)", roleTag: "Portal 01 • B.Tech Sem 4", email: "student.rohan@aurelia.edu.in" },
];

async function ErpLoginContent() {
  await connection();
  await ensureSeeded();

  const db = getDb();
  const showPresets =
    process.env.CAMPUSFLOW_CLEAN_INSTALL !== "true" &&
    isDemoQuickLoginEnabled() &&
    (queryOne<{ cnt: number }>(db, `SELECT COUNT(*) AS cnt FROM institutions WHERE id = 'inst_greenwood'`)?.cnt ?? 0) > 0;

  return (
    <PortalLoginForm
      title="CampusFlow OS Institutional Login"
      subtitle="Common institutional login engine — automatically routes each user to their role-scoped dashboard and departmental workspace."
      redirectTo="/app"
      presets={showPresets ? ERP_PRESETS : []}
    />
  );
}

export default function ErpLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAFAF7] p-6 text-sm text-[var(--muted-foreground)]">
          Loading Institutional Login...
        </div>
      }
    >
      <ErpLoginContent />
    </Suspense>
  );
}
