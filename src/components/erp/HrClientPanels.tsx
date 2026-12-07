"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, InlineCallout, PanelCard } from "@/components/ui/primitives";
import { runErpOp } from "./PortalActionWidgets";

export function StaffLeaveApplyForm() {
  const router = useRouter();
  const [leaveType, setLeaveType] = useState<"CASUAL" | "MEDICAL" | "EARNED">("CASUAL");
  const [fromDate, setFromDate] = useState("2026-12-16");
  const [toDate, setToDate] = useState("2026-12-16");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");

  return (
    <PanelCard className="space-y-3">
      <h3 className="text-sm font-semibold">Apply for Staff Leave</h3>
      {msg && <InlineCallout tone="success" title="Leave Applied" message={msg} />}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await runErpOp({ op: "APPLY_LEAVE", leaveType, fromDate, toDate, reason });
          setReason("");
          setMsg("Staff leave request sent to HR Manager / Principal.");
          router.refresh();
        }}
        className="space-y-2"
      >
        <div className="grid gap-2 sm:grid-cols-3">
          <select value={leaveType} onChange={(e) => setLeaveType(e.target.value as typeof leaveType)} className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-1.5 text-xs">
            <option value="CASUAL">Casual Leave</option>
            <option value="MEDICAL">Medical Leave</option>
            <option value="EARNED">Earned Leave</option>
          </select>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-1.5 text-xs" />
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-1.5 text-xs" />
        </div>
        <input required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Leave reason..." className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
        <Button type="submit" size="sm" variant="primary">Submit Leave Request</Button>
      </form>
    </PanelCard>
  );
}

export function HrPayrollProcessForm({
  staffList,
}: {
  staffList: Array<{ user_id: string; name: string; designation: string }>;
}) {
  const router = useRouter();
  const [userId, setUserId] = useState(staffList[0]?.user_id || "");
  const [monthLabel, setMonthLabel] = useState("December 2026");
  const [basicSalary, setBasicSalary] = useState(50000);
  const [allowances, setAllowances] = useState(12000);
  const [deductions, setDeductions] = useState(4000);
  const [msg, setMsg] = useState("");

  if (staffList.length === 0) return null;

  return (
    <PanelCard className="space-y-3">
      <h3 className="text-sm font-semibold">Generate Monthly Payroll &amp; Payslip</h3>
      {msg && <InlineCallout tone="success" title="Payslip Generated" message={msg} />}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await runErpOp({
            op: "PROCESS_PAYROLL",
            userId,
            monthLabel,
            basicSalary: Number(basicSalary),
            allowances: Number(allowances),
            deductions: Number(deductions),
          });
          setMsg(`Processed payslip for ${monthLabel} — Net Pay ₹${res.netPay.toLocaleString("en-IN")}.`);
          router.refresh();
        }}
        className="grid gap-2 sm:grid-cols-3"
      >
        <select value={userId} onChange={(e) => setUserId(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-2 text-xs">
          {staffList.map((s) => (
            <option key={s.user_id} value={s.user_id}>{s.name} ({s.designation})</option>
          ))}
        </select>
        <input value={monthLabel} onChange={(e) => setMonthLabel(e.target.value)} placeholder="Month" className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-2 text-xs" />
        <input type="number" value={basicSalary} onChange={(e) => setBasicSalary(Number(e.target.value))} placeholder="Basic ₹" className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-2 text-xs" />
        <input type="number" value={allowances} onChange={(e) => setAllowances(Number(e.target.value))} placeholder="Allowances ₹" className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-2 text-xs" />
        <input type="number" value={deductions} onChange={(e) => setDeductions(Number(e.target.value))} placeholder="Deductions ₹" className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-2 text-xs" />
        <Button type="submit" size="sm" variant="primary">Process &amp; Issue Payslip</Button>
      </form>
    </PanelCard>
  );
}
