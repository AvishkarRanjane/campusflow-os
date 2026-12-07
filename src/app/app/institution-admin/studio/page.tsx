import React from "react";
import { AdminStudioClient } from "@/components/erp/AdminStudioClient";
import { loadAdminStudioData } from "@/lib/erp/studio-loader";

export default async function AdminEditEverythingStudioPage() {
  const d = await loadAdminStudioData();
  return (
    <AdminStudioClient
      initialTab="identity"
      institution={d.ctx.institution}
      config={d.ctx.config}
      enabledModules={d.ctx.enabledModules}
      units={d.units}
      sections={d.sections}
      subjects={d.subjects}
      feeStructures={d.feeStructures}
      memberships={d.memberships}
      teacherAssignments={d.teacherAssignments}
      students={d.students}
      examinations={d.examinations}
      customRoles={d.customRoles}
    />
  );
}
