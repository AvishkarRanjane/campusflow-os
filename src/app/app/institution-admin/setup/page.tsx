import React from "react";
import { redirect } from "next/navigation";
import { getDb, queryAll } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import { AdminStudioClient } from "@/components/erp/AdminStudioClient";

async function loadStudioData() {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");

  const db = getDb();
  const instId = ctx.institution.id;
  const units = queryAll<{ id: string; name: string; kind: string; department_name: string }>(
    db, `SELECT id, name, kind, department_name FROM academic_units WHERE institution_id = ? ORDER BY sort_order ASC`, [instId],
  );
  const sections = queryAll<{ id: string; academic_unit_id: string; name: string; semester_label: string }>(
    db, `SELECT id, academic_unit_id, name, semester_label FROM section_batches WHERE institution_id = ?`, [instId],
  );
  const subjects = queryAll<{ id: string; academic_unit_id: string; code: string; name: string; max_marks: number; pass_marks: number; credits: number }>(
    db, `SELECT id, academic_unit_id, code, name, max_marks, pass_marks, credits FROM subjects WHERE institution_id = ?`, [instId],
  );
  const feeStructures = queryAll<{ id: string; title: string; category: string; amount: number; installment_label: string }>(
    db, `SELECT id, title, category, amount, installment_label FROM fee_structures WHERE institution_id = ?`, [instId],
  );
  const memberships = queryAll<{ id: string; name: string; email: string; portal_role: string; office_workspace: string; department_name: string; designation: string }>(
    db,
    `SELECT m.id, u.name, u.email, m.portal_role, m.office_workspace, m.department_name, m.designation
     FROM institution_memberships m JOIN "user" u ON u.id = m.user_id WHERE m.institution_id = ?`,
    [instId],
  );
  const customRoles = queryAll<{ id: string; name: string; description: string; permissions_json: string }>(
    db, `SELECT id, name, description, permissions_json FROM custom_roles WHERE institution_id = ?`, [instId],
  );

  return { ctx, units, sections, subjects, feeStructures, memberships, customRoles };
}

export default async function AdminSetupWizardPage() {
  const d = await loadStudioData();
  return (
    <AdminStudioClient
      initialTab="wizard"
      institution={d.ctx.institution}
      config={d.ctx.config}
      enabledModules={d.ctx.enabledModules}
      units={d.units}
      sections={d.sections}
      subjects={d.subjects}
      feeStructures={d.feeStructures}
      memberships={d.memberships}
      customRoles={d.customRoles}
    />
  );
}
