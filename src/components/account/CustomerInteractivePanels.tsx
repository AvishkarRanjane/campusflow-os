"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Download, Loader2, ThumbsUp } from "lucide-react";
import { Button, InlineCallout, PanelCard, StatusBadge } from "@/components/ui/primitives";

async function callAccountApi(payload: Record<string, unknown>) {
  const res = await fetch("/api/account/actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Operation failed");
  return data;
}

export function LinkRequestForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErr("");
    setMsg("");
    try {
      await callAccountApi({ action: "LINK_REQUEST", requestCode: code });
      setMsg(`Linked ${code.toUpperCase()} to your account.`);
      setCode("");
      router.refresh();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <input
        required
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Link Request ID (e.g. CF-REQ-2026-002)"
        className="h-9 rounded-lg border border-[var(--border)] bg-white px-3 text-xs font-mono"
      />
      <Button type="submit" size="sm" variant="outline" disabled={loading}>
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Link Request
      </Button>
      {msg && <span className="text-xs text-[#15803D]">{msg}</span>}
      {err && <span className="text-xs text-[#B91C1C]">{err}</span>}
    </form>
  );
}

export function ReplyInfoBox({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await callAccountApi({ action: "REPLY_INFO", requestId, reply });
      setReply("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 flex gap-2">
      <input
        required
        value={reply}
        onChange={(e) => setReply(e.target.value)}
        placeholder="Provide requested details to resume seller evaluation..."
        className="flex-1 rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs"
      />
      <Button type="submit" size="sm" variant="primary" disabled={busy}>
        Send Reply
      </Button>
    </form>
  );
}

export function ProposalDecisionBar({ proposalId, status }: { proposalId: string; status: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (status === "APPROVED") {
    return (
      <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#15803D]">
        <CheckCircle2 className="h-4 w-4" /> Proposal Approved — Agreement &amp; Invoice generated in Agreements &amp; Payments.
      </div>
    );
  }

  const decide = async (decision: "APPROVED" | "REVISION_REQUESTED") => {
    setBusy(true);
    setErr("");
    try {
      await callAccountApi({ action: "DECIDE_PROPOSAL", proposalId, decision, note });
      router.refresh();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-3">
      {err && <InlineCallout tone="danger" title="Error" message={err} />}
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional note or module adjustment request..."
        className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs"
      />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="primary" disabled={busy} onClick={() => void decide("APPROVED")}>
          Approve Proposal &amp; Generate Agreement
        </Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => void decide("REVISION_REQUESTED")}>
          Request Revision
        </Button>
        <Button size="sm" variant="ghost" onClick={() => window.print()}>
          Print Quotation
        </Button>
      </div>
    </div>
  );
}

export function AcceptAgreementBox({ agreementId }: { agreementId: string }) {
  const router = useRouter();
  const [signerName, setSignerName] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await callAccountApi({ action: "ACCEPT_AGREEMENT", agreementId, signerName });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 flex flex-wrap gap-2">
      <input
        required
        value={signerName}
        onChange={(e) => setSignerName(e.target.value)}
        placeholder="Authorized Signatory Full Name"
        className="flex-1 rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs"
      />
      <Button type="submit" size="sm" variant="primary" disabled={busy}>
        Accept &amp; Sign Agreement
      </Button>
    </form>
  );
}

export function PayInvoiceButton({ invoiceId }: { invoiceId: string }) {
  const router = useRouter();
  const [method, setMethod] = useState("UPI / Gateway (Sandbox)");
  const [busy, setBusy] = useState(false);

  const pay = async () => {
    setBusy(true);
    try {
      await callAccountApi({ action: "PAY_INVOICE", invoiceId, paymentMethod: method });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <select
        value={method}
        onChange={(e) => setMethod(e.target.value)}
        className="h-8 rounded-lg border border-[var(--border)] bg-white px-2.5 text-xs"
      >
        <option>UPI / Gateway (Sandbox)</option>
        <option>NEFT / RTGS Transfer</option>
        <option>Corporate Card (Sandbox)</option>
      </select>
      <Button size="sm" variant="accent" disabled={busy} onClick={() => void pay()}>
        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Pay Invoice Now
      </Button>
    </div>
  );
}

export function InstallerDownloadButton({ token }: { token: string }) {
  const router = useRouter();
  const [result, setResult] = useState<string>("");
  const [err, setErr] = useState<string>("");

  const download = async () => {
    setErr("");
    try {
      const res = await callAccountApi({ action: "CONSUME_DOWNLOAD", token });
      setResult(
        `Verified package: ${res.manifest.package} (License ${res.manifest.licenseKey}). Remaining uses: ${res.manifest.remainingUses}. Run: ${res.manifest.dockerComposeCommand}`,
      );
      router.refresh();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Download failed");
    }
  };

  return (
    <div className="space-y-2">
      <Button size="sm" variant="primary" onClick={() => void download()}>
        <Download className="h-3.5 w-3.5" /> Download Verified Installer Bundle
      </Button>
      {result && <InlineCallout tone="success" title="Package Verified" message={result} />}
      {err && <InlineCallout tone="danger" title="Token Rejected" message={err} />}
    </div>
  );
}

export function CustomerTicketForm() {
  const router = useRouter();
  const [category, setCategory] = useState("ONBOARDING");
  const [priority, setPriority] = useState("MEDIUM");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await callAccountApi({ action: "CREATE_TICKET", category, priority, subject, description });
      setSubject("");
      setDescription("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <PanelCard>
      <h3 className="text-base font-semibold">Create Support Ticket</h3>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
            <option value="ONBOARDING">Onboarding &amp; Migration</option>
            <option value="BILLING">Billing &amp; Proposals</option>
            <option value="TECHNICAL">Technical Support</option>
            <option value="FEATURE">Feature Request</option>
          </select>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
            <option value="LOW">Low Priority</option>
            <option value="MEDIUM">Medium Priority</option>
            <option value="HIGH">High Priority</option>
          </select>
        </div>
        <input
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Ticket subject"
          className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
        />
        <textarea
          required
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe your question or blocker..."
          className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
        />
        <Button type="submit" size="sm" variant="primary" disabled={busy}>
          Submit Ticket
        </Button>
      </form>
    </PanelCard>
  );
}

export function RoadmapVoteButton({ itemId, votes, status }: { itemId: string; votes: number; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const vote = async () => {
    setBusy(true);
    try {
      await callAccountApi({ action: "VOTE_ROADMAP", roadmapItemId: itemId });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <StatusBadge tone={status === "RELEASED" ? "success" : "primary"}>{status.replace("_", " ")}</StatusBadge>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => void vote()}>
        <ThumbsUp className="h-3.5 w-3.5" /> {votes}
      </Button>
    </div>
  );
}
