"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button, InlineCallout, PanelCard } from "@/components/ui/primitives";

export function LeadFormClient({
  sourceType,
  inquiryOptions,
  submitLabel,
}: {
  sourceType: "CONTACT" | "PARTNER";
  inquiryOptions: string[];
  submitLabel: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [organization, setOrganization] = useState("");
  const [inquiryType, setInquiryType] = useState(inquiryOptions[0] ?? "General");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/commercial/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceType, name, email, phone, organization, inquiryType, message }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(j.error || "Unable to send inquiry.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error while sending inquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <PanelCard className="p-6">
        <div className="flex items-center gap-3 text-[#15803D]">
          <CheckCircle2 className="h-6 w-6" />
          <h3 className="text-lg font-semibold text-[var(--foreground)]">Inquiry Recorded</h3>
        </div>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">
          Your message has been routed directly to the CampusFlow Seller Pipeline. Our team will respond via official email.
        </p>
      </PanelCard>
    );
  }

  return (
    <PanelCard className="p-5 sm:p-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <InlineCallout tone="danger" title="Error" message={error} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium">Full Name *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-base sm:text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium">Email *</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-base sm:text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-base sm:text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium">Institution / Company</label>
            <input value={organization} onChange={(e) => setOrganization(e.target.value)} className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-base sm:text-sm" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium">Inquiry Track</label>
          <select value={inquiryType} onChange={(e) => setInquiryType(e.target.value)} className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-base sm:text-sm">
            {inquiryOptions.map((opt) => (
              <option key={opt}>{opt}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium">Message *</label>
          <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 text-base sm:text-sm" />
        </div>
        <Button type="submit" variant="primary" size="lg" className="w-full sm:w-auto" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitLabel}
        </Button>
      </form>
    </PanelCard>
  );
}
