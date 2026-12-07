"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, InlineCallout, PanelCard } from "@/components/ui/primitives";
import { runErpOp } from "./PortalActionWidgets";

export function AccountantQuickPaymentForm({
  ledgers,
}: {
  ledgers: Array<{ id: string; student_id: string; student_name: string; title: string; amount_due: number; concession_amount: number; amount_paid: number }>;
}) {
  const router = useRouter();
  const pending = ledgers.filter((l) => l.amount_paid < l.amount_due - l.concession_amount);
  const [ledgerId, setLedgerId] = useState(pending[0]?.id || "");
  const [amount, setAmount] = useState(5000);
  const [mode, setMode] = useState<"CASH" | "CHEQUE" | "UPI" | "ONLINE">("CASH");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (pending.length === 0) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = pending.find((p) => p.id === ledgerId);
    if (!target) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await runErpOp({
        op: "PAY_FEE",
        ledgerId: target.id,
        studentId: target.student_id,
        amount: Number(amount),
        mode,
      });
      setMsg(`Receipt issued: ${res.receiptNo}`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <PanelCard className="space-y-3">
      <h3 className="text-sm font-semibold">Record Cash / Cheque / UPI Counter Entry</h3>
      {msg && <InlineCallout tone="success" title="Payment Recorded" message={msg} />}
      <form onSubmit={submit} className="grid gap-2 sm:grid-cols-4">
        <select value={ledgerId} onChange={(e) => setLedgerId(e.target.value)} className="sm:col-span-2 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
          {pending.map((l) => (
            <option key={l.id} value={l.id}>
              {l.student_name} — {l.title} (Bal: ₹{(l.amount_due - l.concession_amount - l.amount_paid).toLocaleString()})
            </option>
          ))}
        </select>
        <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
          <option value="CASH">Cash</option>
          <option value="CHEQUE">Cheque</option>
          <option value="UPI">UPI</option>
          <option value="ONLINE">Online</option>
        </select>
        <Button type="submit" size="sm" variant="primary" disabled={busy}>
          Generate Receipt
        </Button>
      </form>
    </PanelCard>
  );
}

export function InventoryAddAssetForm() {
  const router = useRouter();
  const [assetCode, setAssetCode] = useState("");
  const [name, setName] = useState("");
  const [category] = useState("Science Lab");
  const [location, setLocation] = useState("Lab Block 1");
  const [quantity, setQuantity] = useState(5);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await runErpOp({ op: "ADD_ASSET", assetCode, name, category, location, quantity });
      setAssetCode("");
      setName("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <PanelCard className="space-y-3">
      <h3 className="text-sm font-semibold">Register Laboratory / Campus Asset</h3>
      <form onSubmit={submit} className="grid gap-2 sm:grid-cols-5">
        <input required value={assetCode} onChange={(e) => setAssetCode(e.target.value)} placeholder="Code (LAB-022)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Equipment Name" className="sm:col-span-2 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input type="number" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <Button type="submit" size="sm" variant="primary" disabled={busy}>+ Add Asset</Button>
      </form>
    </PanelCard>
  );
}

export function SuperintendentNoticeForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<"NOTICE" | "CIRCULAR" | "HOLIDAY" | "EVENT">("NOTICE");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await runErpOp({ op: "CREATE_NOTICE", title, body, category, audience: "ALL" });
      setTitle("");
      setBody("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <PanelCard className="space-y-3">
      <h3 className="text-sm font-semibold">Communication Centre Broadcast</h3>
      <form onSubmit={submit} className="space-y-2">
        <div className="grid gap-2 sm:grid-cols-3">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Notice headline" className="sm:col-span-2 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
          <select value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
            <option value="NOTICE">Notice</option>
            <option value="CIRCULAR">Circular</option>
            <option value="HOLIDAY">Holiday Broadcast</option>
            <option value="EVENT">Event</option>
          </select>
        </div>
        <textarea required rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message body..." className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <Button type="submit" size="sm" variant="primary" disabled={busy}>Publish Notice</Button>
      </form>
    </PanelCard>
  );
}
