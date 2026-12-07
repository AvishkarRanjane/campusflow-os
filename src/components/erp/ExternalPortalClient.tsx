"use client";

import React, { useState } from "react";
import { Button, InlineCallout, PanelCard } from "@/components/ui/primitives";

export function ExternalAdmissionAndVisitorClient({
  institutionId,
  units,
}: {
  institutionId: string;
  units: string[];
}) {
  const [applicantName, setApplicantName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [targetUnitName, setTargetUnitName] = useState(units[0] || "Standard 9");
  const [previousSchool, setPreviousSchool] = useState("");
  const [meritScore, setMeritScore] = useState(85);
  const [admResult, setAdmResult] = useState("");

  const [visitorName, setVisitorName] = useState("");
  const [vPhone, setVPhone] = useState("");
  const [purpose, setPurpose] = useState("Campus Admission Inquiry");
  const [hostName, setHostName] = useState("Admission Desk");
  const [visitDate, setVisitDate] = useState("2026-12-08");
  const [passResult, setPassResult] = useState("");

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <PanelCard className="space-y-4">
        <h2 className="text-lg font-semibold">Admission Applicant Portal</h2>
        {admResult && <InlineCallout tone="success" title="Application Submitted" message={`Application ID: ${admResult} — routed directly to Office Admission Clerk.`} />}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch("/api/external/actions", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "APPLY_ADMISSION",
                institutionId,
                applicantName,
                email,
                phone,
                targetUnitName,
                previousSchool,
                meritScore: Number(meritScore),
              }),
            });
            const json = await res.json();
            if (res.ok) {
              setAdmResult(json.code);
              setApplicantName("");
            }
          }}
          className="space-y-2.5"
        >
          <input required value={applicantName} onChange={(e) => setApplicantName(e.target.value)} placeholder="Applicant Full Name *" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
          <div className="grid grid-cols-2 gap-2">
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email *" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
            <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone *" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={targetUnitName} onChange={(e) => setTargetUnitName(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
              {units.map((u) => <option key={u}>{u}</option>)}
            </select>
            <input type="number" value={meritScore} onChange={(e) => setMeritScore(Number(e.target.value))} placeholder="Previous % Score" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
          </div>
          <input required value={previousSchool} onChange={(e) => setPreviousSchool(e.target.value)} placeholder="Previous School / College *" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
          <Button type="submit" size="sm" variant="primary">Submit Online Application</Button>
        </form>
      </PanelCard>

      <PanelCard className="space-y-4">
        <h2 className="text-lg font-semibold">Visitor Portal &amp; QR Pass</h2>
        {passResult && <InlineCallout tone="success" title="Visitor Pass Ready" message={`Pass Code: ${passResult} — present at Campus Security Gate.`} />}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch("/api/external/actions", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "REQUEST_VISITOR_PASS",
                institutionId,
                visitorName,
                phone: vPhone,
                purpose,
                hostName,
                visitDate,
              }),
            });
            const json = await res.json();
            if (res.ok) {
              setPassResult(json.passCode);
              setVisitorName("");
            }
          }}
          className="space-y-2.5"
        >
          <input required value={visitorName} onChange={(e) => setVisitorName(e.target.value)} placeholder="Visitor Full Name *" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
          <div className="grid grid-cols-2 gap-2">
            <input required value={vPhone} onChange={(e) => setVPhone(e.target.value)} placeholder="Phone *" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
            <input type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
          </div>
          <input required value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="Visit Purpose" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
          <input required value={hostName} onChange={(e) => setHostName(e.target.value)} placeholder="Meeting With (Staff / Dept)" className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
          <Button type="submit" size="sm" variant="accent">Generate QR Visitor Pass</Button>
        </form>
      </PanelCard>
    </div>
  );
}
