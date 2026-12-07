"use client";

import React, { useState } from "react";
import { StatusBadge } from "@/components/ui/primitives";

const INTEGRATIONS = [
  { name: "Excel / CSV Bulk Migration", category: "Data", status: "LIVE", desc: "Dry-run validated student, guardian, fee, and subject imports inside Admin Studio." },
  { name: "Sandbox & UPI / Gateway Adapter", category: "Payments", status: "LIVE", desc: "Adapter-ready online fee receipts & subscription checkout (Stripe/Razorpay env configurable)." },
  { name: "RFID Gate Attendance Stream", category: "Hardware", status: "LIVE", desc: "Batch/event log ingestion directly inside Faculty & Office Attendance queues." },
  { name: "Email & SMS Notification Connectors", category: "Messaging", status: "LIVE", desc: "Automated fee, result, and circular dispatch with deduplication." },
  { name: "WhatsApp Business Cloud API", category: "Messaging", status: "IN_DEVELOPMENT", desc: "Template-verified guardian absentee & fee alerts (sandbox adapter active today)." },
  { name: "Face Recognition Kiosk Bridge", category: "Hardware", status: "IN_DEVELOPMENT", desc: "Teacher/Office event verification queue built; live RTSP camera bridge in beta." },
  { name: "Tally / Zoho Accounting Sync", category: "Accounting", status: "PLANNED", desc: "Automated daily ledger voucher exports for institutional accountants." },
  { name: "External University LMS Sync", category: "Data", status: "PLANNED", desc: "Bi-directional semester marks and credit roster webhooks." },
] as const;

export function IntegrationsFilterClient() {
  const [cat, setCat] = useState("ALL");

  const filtered = cat === "ALL" ? INTEGRATIONS : INTEGRATIONS.filter((i) => i.category === cat);

  return (
    <div className="space-y-6">
      <div className="flex overflow-x-auto no-scrollbar gap-2 pb-1">
        {["ALL", "Data", "Payments", "Messaging", "Hardware", "Accounting"].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`min-h-[40px] shrink-0 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
              cat === c
                ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                : "border-[var(--border-strong)] bg-white text-[var(--foreground)] hover:bg-[var(--muted)]"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 border-l border-t border-[var(--border)] bg-white md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <div key={item.name} className="flex flex-col justify-between border-b border-r border-[var(--border)] p-5 sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--muted-foreground)]">{item.category}</span>
                <StatusBadge
                  tone={
                    item.status === "LIVE"
                      ? "success"
                      : item.status === "IN_DEVELOPMENT"
                        ? "warning"
                        : "neutral"
                  }
                >
                  {item.status === "LIVE"
                    ? "Live"
                    : item.status === "IN_DEVELOPMENT"
                      ? "In Development"
                      : "Planned"}
                </StatusBadge>
              </div>
              <h3 className="font-display mt-3 text-base font-semibold">{item.name}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
