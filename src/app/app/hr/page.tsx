import React from "react";
import { redirect } from "next/navigation";
import { getDb, queryAll } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import { InlineCallout, KpiTile, PanelCard, StatusBadge } from "@/components/ui/primitives";
import { ErpActionButton } from "@/components/erp/PortalActionWidgets";
import { HrPayrollProcessForm, StaffLeaveApplyForm } from "@/components/erp/HrClientPanels";

export default async function HrAndEmployeePortalPage() {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");
  if (ctx.membership.portal_role === "STUDENT" || ctx.membership.portal_role === "PARENT") redirect("/app");

  const db = getDb();
  const instId = ctx.institution.id;
  const isHrAdmin = ctx.membership.portal_role === "HR_MANAGER";

  const myPayslips = queryAll<{ id: string; month_label: string; basic_salary: number; allowances: number; deductions: number; net_pay: number; status: string; bank_last4: string }>(
    db, `SELECT * FROM hr_payroll WHERE institution_id = ? AND user_id = ?`, [instId, ctx.userId],
  );
  const myLeaves = queryAll<{ id: string; leave_type: string; from_date: string; to_date: string; reason: string; status: string }>(
    db, `SELECT id, leave_type, from_date, to_date, reason, status FROM leave_requests WHERE institution_id = ? AND applicant_user_id = ?`, [instId, ctx.userId],
  );

  // HR Admin Workspace data (NOT queried/exposed to regular staff!)
  const staffRoster = isHrAdmin
    ? queryAll<{ user_id: string; name: string; email: string; portal_role: string; department_name: string; designation: string; employee_code: string }>(
        db,
        `SELECT m.user_id, u.name, u.email, m.portal_role, m.department_name, m.designation, m.employee_code
         FROM institution_memberships m JOIN "user" u ON u.id = m.user_id
         WHERE m.institution_id = ? AND m.portal_role NOT IN ('STUDENT','PARENT')`,
        [instId],
      )
    : [];

  const allStaffLeaves = isHrAdmin
    ? queryAll<{ id: string; applicant_name: string; leave_type: string; from_date: string; to_date: string; reason: string; status: string }>(
        db,
        `SELECT l.id, u.name AS applicant_name, l.leave_type, l.from_date, l.to_date, l.reason, l.status
         FROM leave_requests l JOIN "user" u ON u.id = l.applicant_user_id
         WHERE l.institution_id = ? AND l.applicant_type = 'STAFF'`,
        [instId],
      )
    : [];

  const allPayroll = isHrAdmin
    ? queryAll<{ id: string; emp_name: string; month_label: string; net_pay: number; status: string }>(
        db,
        `SELECT p.id, u.name AS emp_name, p.month_label, p.net_pay, p.status
         FROM hr_payroll p JOIN "user" u ON u.id = p.user_id
         WHERE p.institution_id = ?`,
        [instId],
      )
    : [];

  return (
    <div className="space-y-8">
      {/* Section B: Employee Self-Service (Visible to all staff including Teachers without exposing HR admin data) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Employee Self-Service</h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              Personal profile, leave applications, and downloadable monthly payslips.
            </p>
          </div>
          <StatusBadge tone="primary">{ctx.membership.employee_code || ctx.membership.portal_role}</StatusBadge>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <KpiTile label="Employee Code" value={ctx.membership.employee_code || "STAFF"} hint={ctx.membership.department_name} />
          <KpiTile label="My Payslips" value={myPayslips.length} hint="Processed salary slips" tone="success" />
          <KpiTile label="My Leave Requests" value={myLeaves.length} hint="Casual / Medical / Earned" />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <StaffLeaveApplyForm />
          <PanelCard className="space-y-3">
            <h3 className="text-sm font-semibold">My Payslips &amp; Leave Status</h3>
            <div className="divide-y divide-[var(--border)] text-xs">
              {myPayslips.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-semibold">{p.month_label}</div>
                    <div className="text-[var(--muted-foreground)]">
                      Basic ₹{p.basic_salary.toLocaleString()} + Allow ₹{p.allowances.toLocaleString()} - Ded ₹{p.deductions.toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold tabular-nums">₹{p.net_pay.toLocaleString("en-IN")}</div>
                    <StatusBadge tone="success">{p.status}</StatusBadge>
                  </div>
                </div>
              ))}
              {myLeaves.map((lv) => (
                <div key={lv.id} className="flex items-center justify-between py-2">
                  <span>{lv.leave_type}: {lv.from_date} ({lv.reason})</span>
                  <StatusBadge tone={lv.status === "APPROVED" ? "success" : "warning"}>{lv.status}</StatusBadge>
                </div>
              ))}
            </div>
          </PanelCard>
        </div>
      </div>

      {/* Section A: HR Manager Workspace */}
      {isHrAdmin ? (
        <div className="space-y-4 border-t border-[var(--border)] pt-6">
          <h2 className="text-xl font-semibold">HR Manager Administration Workspace</h2>
          <HrPayrollProcessForm staffList={staffRoster} />

          <div className="grid gap-6 lg:grid-cols-2">
            <PanelCard className="space-y-3">
              <h3 className="text-sm font-semibold">Staff Leave Approval Queue</h3>
              <div className="divide-y divide-[var(--border)] text-xs">
                {allStaffLeaves.map((lv) => (
                  <div key={lv.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div>
                      <div className="font-semibold">{lv.applicant_name} — {lv.leave_type}</div>
                      <div className="text-[var(--muted-foreground)]">{lv.from_date} to {lv.to_date} • {lv.reason}</div>
                    </div>
                    {lv.status === "PENDING" ? (
                      <ErpActionButton label="Approve" payload={{ op: "DECIDE_LEAVE", leaveId: lv.id, decision: "APPROVED" }} />
                    ) : (
                      <StatusBadge tone="success">{lv.status}</StatusBadge>
                    )}
                  </div>
                ))}
              </div>
            </PanelCard>

            <PanelCard className="space-y-3">
              <h3 className="text-sm font-semibold">Institutional Payroll Ledger &amp; Staff Directory</h3>
              <div className="divide-y divide-[var(--border)] text-xs">
                {allPayroll.map((pay) => (
                  <div key={pay.id} className="flex justify-between py-2">
                    <span>{pay.emp_name} ({pay.month_label})</span>
                    <span className="font-semibold tabular-nums">₹{pay.net_pay.toLocaleString("en-IN")} • {pay.status}</span>
                  </div>
                ))}
              </div>
            </PanelCard>
          </div>
        </div>
      ) : (
        <InlineCallout
          tone="info"
          title="HR Administration Scoped"
          message="You have access to Employee Self-Service without exposing institutional HR payroll tables or other employees' salary structures."
        />
      )}
    </div>
  );
}
