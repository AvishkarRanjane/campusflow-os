import React, { Suspense } from "react";
import { connection } from "next/server";
import { getDb, queryOne } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";
import { isDemoQuickLoginEnabled } from "@/lib/demo-auth";
import { PortalLoginForm, type DemoAccountPreset } from "@/components/auth/PortalLoginForm";

const MOBILE_PRESETS: DemoAccountPreset[] = [
  { label: "Faculty / Teacher (Ananya)", roleTag: "Mobile Attendance & Homework", email: "teacher.ananya@greenwood.edu.in" },
  { label: "Student (Aarav Mehta)", roleTag: "Mobile Timetable, Fees & HW", email: "student.aarav@greenwood.edu.in" },
  { label: "Verified Parent (Meera)", roleTag: "Child Switcher, Fees & PTM", email: "parent.meera@greenwood.edu.in" },
  { label: "Principal (Dr. Kavita Iyer)", roleTag: "Mobile Approvals & Exam Lock", email: "principal@greenwood.edu.in" },
  { label: "Office Accountant (Mahesh)", roleTag: "Mobile Counter Fee Desk", email: "accountant@greenwood.edu.in" },
  { label: "Institution Admin (Greenwood)", roleTag: "Setup Status & Campus", email: "admin@greenwood.edu.in" },
];

async function MobileLoginContent() {
  await connection();
  await ensureSeeded();

  const db = getDb();
  const hasDemoSchool =
    process.env.CAMPUSFLOW_CLEAN_INSTALL !== "true" &&
    isDemoQuickLoginEnabled() &&
    (queryOne<{ cnt: number }>(db, `SELECT COUNT(*) AS cnt FROM institutions WHERE id = 'inst_greenwood'`)?.cnt ?? 0) > 0;

  return (
    <PortalLoginForm
      title="CampusFlow Mobile Sign-In"
      subtitle="Enter your 10-digit Login ID and 12-character Password — your school or college branding loads automatically."
      redirectTo="/mobile"
      useCentralAuth
      channel="MOBILE"
      presets={hasDemoSchool ? MOBILE_PRESETS : []}
    />
  );
}

export default function MobileLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAFAF7] p-6 text-sm text-[var(--muted-foreground)]">
          Preparing Mobile Sign-In...
        </div>
      }
    >
      <MobileLoginContent />
    </Suspense>
  );
}
