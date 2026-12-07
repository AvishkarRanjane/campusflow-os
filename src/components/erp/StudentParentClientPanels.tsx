"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, InlineCallout, PanelCard } from "@/components/ui/primitives";
import { runErpOp } from "./PortalActionWidgets";

export function HomeworkSubmitBox({ homeworkId, studentId }: { homeworkId: string; studentId: string }) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [done, setDone] = useState(false);

  if (done) return <span className="text-xs font-semibold text-[#15803D]">Submitted</span>;

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        await runErpOp({ op: "SUBMIT_HOMEWORK", homeworkId, studentId, content });
        setDone(true);
        router.refresh();
      }}
      className="mt-2 flex gap-2"
    >
      <input
        required
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Paste assignment answer or link..."
        className="flex-1 rounded-lg border border-[var(--border)] bg-white px-2.5 py-1 text-xs"
      />
      <Button type="submit" size="sm" variant="primary">Submit</Button>
    </form>
  );
}

export function LeaveAndCertQuickForms({ studentId }: { studentId: string }) {
  const router = useRouter();
  const [leaveReason, setLeaveReason] = useState("");
  const [fromDate, setFromDate] = useState("2026-12-12");
  const [toDate, setToDate] = useState("2026-12-13");
  const [certType, setCertType] = useState<"BONAFIDE" | "LEAVING" | "TRANSFER" | "CHARACTER">("BONAFIDE");
  const [certPurpose, setCertPurpose] = useState("");
  const [msg, setMsg] = useState("");

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <PanelCard className="space-y-3">
        <h3 className="text-sm font-semibold">Apply for Medical / General Leave</h3>
        {msg && <InlineCallout tone="success" title="Submitted" message={msg} />}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await runErpOp({
              op: "APPLY_LEAVE",
              leaveType: "MEDICAL",
              fromDate,
              toDate,
              reason: leaveReason,
              attachmentName: "medical_certificate.pdf",
              studentId,
            });
            setLeaveReason("");
            setMsg("Medical leave application submitted.");
            router.refresh();
          }}
          className="space-y-2"
        >
          <div className="grid grid-cols-2 gap-2">
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-1.5 text-xs" />
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-1.5 text-xs" />
          </div>
          <input required value={leaveReason} onChange={(e) => setLeaveReason(e.target.value)} placeholder="Medical reason & doctor note..." className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
          <Button type="submit" size="sm" variant="primary">Submit Leave Request</Button>
        </form>
      </PanelCard>

      <PanelCard className="space-y-3">
        <h3 className="text-sm font-semibold">Request Official Certificate</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await runErpOp({ op: "REQUEST_CERTIFICATE", studentId, certType, purpose: certPurpose });
            setCertPurpose("");
            setMsg(`${certType} certificate request sent to Registrar Desk.`);
            router.refresh();
          }}
          className="space-y-2"
        >
          <select value={certType} onChange={(e) => setCertType(e.target.value as typeof certType)} className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs">
            <option value="BONAFIDE">Bonafide Certificate</option>
            <option value="TRANSFER">Transfer Certificate (TC)</option>
            <option value="LEAVING">Leaving Certificate</option>
            <option value="CHARACTER">Character Certificate</option>
          </select>
          <input required value={certPurpose} onChange={(e) => setCertPurpose(e.target.value)} placeholder="Purpose (e.g. Scholarship, Bank KYC)" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs" />
          <Button type="submit" size="sm" variant="outline">Send to Registrar Desk</Button>
        </form>
      </PanelCard>
    </div>
  );
}
