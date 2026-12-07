"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { StatusBadge } from "@/components/ui/primitives";
import { calculateInstitutionalRoi } from "@/lib/pricing/roi";
import type { PricingPlanRow } from "@/lib/cms/queries";

const COMPARISON_ROWS = [
  ["Role-Separated 8 Portals", "None", "Core 3 Portals", "All 8 Portals", "All 8 + Custom Roles"],
  ["School & College Dual Mode", "Manual sheets", "Included", "Included", "Multi-Campus"],
  ["No-Code Setup & Admin Studio", "N/A", "Included", "Included", "Included + Custom"],
  ["Attendance & Hardware Sync", "Paper / Register", "Manual", "Manual + RFID/Face", "Full + Alerts"],
  ["Examinations & Result Lock", "Spreadsheets", "Basic", "Full + Report/CGPA", "Full + Analytics"],
  ["Automation & Dedup Engine", "Manual calls", "Email", "Email + SMS + Rules", "WhatsApp + Custom"],
  ["Deployment Option", "Local files", "Cloud", "Cloud", "Cloud / Self-Hosted / Hybrid"],
];

export function PricingRoiClient({ plans }: { plans: PricingPlanRow[] }) {
  const [billing, setBilling] = useState<"CLOUD" | "SELF_HOSTED">("CLOUD");
  const [students, setStudents] = useState(1400);
  const [staff, setStaff] = useState(110);
  const [clericalHours, setClericalHours] = useState(220);

  const roi = calculateInstitutionalRoi({
    students,
    staff,
    monthlyClericalHours: clericalHours,
  });

  return (
    <div className="space-y-16">
      {/* Plans Matrix */}
      <div>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="max-w-2xl text-sm text-[var(--muted-foreground)] sm:text-base">
            Illustrative licensing tiers tailored to student volume and deployment infrastructure. Multi-campus trusts receive custom agreements.
          </p>
          <div className="inline-flex w-full rounded-lg border border-[var(--border-strong)] bg-[var(--muted)] p-1 text-xs font-semibold sm:w-auto">
            <button
              type="button"
              onClick={() => setBilling("CLOUD")}
              className={`min-h-[38px] flex-1 rounded-md px-3.5 transition-colors sm:flex-initial ${
                billing === "CLOUD" ? "bg-white text-[var(--foreground)]" : "text-[var(--muted-foreground)]"
              }`}
            >
              Cloud Annual
            </button>
            <button
              type="button"
              onClick={() => setBilling("SELF_HOSTED")}
              className={`min-h-[38px] flex-1 rounded-md px-3.5 transition-colors sm:flex-initial ${
                billing === "SELF_HOSTED" ? "bg-white text-[var(--foreground)]" : "text-[var(--muted-foreground)]"
              }`}
            >
              Self-Hosted License
            </button>
          </div>
        </div>

        <div className="mt-8 grid overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white md:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-[var(--border)]">
          {plans.map((plan) => {
            const features = JSON.parse(plan.features_json || "[]") as string[];
            const price = billing === "CLOUD" ? plan.annual_price : plan.self_hosted_price;
            const isCustom = plan.slug === "custom" || price === 0;
            const highlighted = plan.is_featured === 1;
            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between border-b border-[var(--border)] p-6 lg:border-b-0 ${
                  highlighted ? "bg-[#F4F8F9] ring-inset ring-1 ring-[var(--primary)]/20" : "bg-white"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold">{plan.name}</h3>
                    {highlighted && <StatusBadge tone="primary">Recommended</StatusBadge>}
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">{plan.target_customer}</p>
                  <div className="mt-5 border-b border-[var(--border)] pb-5">
                    {isCustom ? (
                      <div className="font-display text-2xl font-semibold">Custom Quote</div>
                    ) : (
                      <div className="flex items-baseline gap-1">
                        <span className="font-mono text-2xl font-semibold tabular-nums sm:text-3xl">
                          ₹{price.toLocaleString("en-IN")}
                        </span>
                        <span className="text-xs text-[var(--muted-foreground)]">/year</span>
                      </div>
                    )}
                    <div className="mt-1.5 text-xs text-[var(--muted-foreground)] tabular-nums">
                      Up to {plan.student_limit.toLocaleString()} students · {plan.storage_gb} GB vault
                    </div>
                  </div>

                  <ul className="mt-5 space-y-2.5 text-xs text-[var(--foreground)]">
                    {features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/request-demo?plan=${plan.slug}&deployment=${billing}`}
                  className={`mt-6 inline-flex min-h-[42px] w-full items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                    highlighted
                      ? "bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]"
                      : "border border-[var(--border-strong)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--muted)]"
                  }`}
                >
                  Request {plan.name} Quote
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      {/* Institutional ROI Calculator */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white p-5 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              Institutional ROI Calculator
            </h2>
            <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
              Adjust student strength, staff size, and clerical effort to estimate administrative hours reclaimed across attendance follow-ups, receipts, and certificates.
            </p>

            <div className="space-y-5 pt-2">
              <div>
                <div className="flex justify-between text-xs font-medium">
                  <span>Student Strength</span>
                  <span className="font-mono font-semibold tabular-nums">{students.toLocaleString()} students</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={10000}
                  step={50}
                  value={students}
                  onChange={(e) => setStudents(Number(e.target.value))}
                  className="mt-2 h-6 w-full accent-[var(--primary)]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium">
                  <span>Teaching &amp; Office Staff</span>
                  <span className="font-mono font-semibold tabular-nums">{staff.toLocaleString()} staff</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={1000}
                  step={5}
                  value={staff}
                  onChange={(e) => setStaff(Number(e.target.value))}
                  className="mt-2 h-6 w-full accent-[var(--primary)]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium">
                  <span>Current Monthly Manual Clerical Hours</span>
                  <span className="font-mono font-semibold tabular-nums">{clericalHours.toLocaleString()} hrs/month</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={1500}
                  step={10}
                  value={clericalHours}
                  onChange={(e) => setClericalHours(Number(e.target.value))}
                  className="mt-2 h-6 w-full accent-[var(--primary)]"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--background)] p-5 sm:p-6 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Estimated Annual Impact
                </span>
                <StatusBadge tone="accent">Illustrative Estimate</StatusBadge>
              </div>
              <div className="mt-5 grid divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-white sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <div className="p-4">
                  <div className="text-xs text-[var(--muted-foreground)]">Monthly Hours Reclaimed</div>
                  <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                    ~{roi.estimatedHoursSavedMonthly} hrs
                  </div>
                </div>
                <div className="p-4">
                  <div className="text-xs text-[var(--muted-foreground)]">Annual Staff Cost Equivalent</div>
                  <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#15803D]">
                    ₹{roi.estimatedAnnualCostSavingsInr.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-[var(--muted-foreground)]">{roi.disclaimer}</p>
            </div>

            <div className="mt-6 flex flex-col items-start justify-between gap-3 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center">
              <div className="text-xs">
                Suggested Fit:{" "}
                <span className="font-mono font-semibold uppercase text-[var(--primary)]">
                  {roi.recommendedPlanSlug}
                </span>
              </div>
              <Link
                href={`/request-demo?plan=${roi.recommendedPlanSlug}`}
                className="inline-flex min-h-[42px] w-full items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] sm:w-auto"
              >
                Request Custom Quotation
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Responsive Feature Comparison Matrix */}
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Manual Administration vs CampusFlow Packages
        </h2>

        {/* Tablet/Desktop Table */}
        <div className="mt-5 hidden overflow-x-auto rounded-xl border border-[var(--border-strong)] bg-white md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--muted)] text-xs text-[var(--muted-foreground)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Capability</th>
                <th className="px-4 py-3 font-semibold">Manual / Excel</th>
                <th className="px-4 py-3 font-semibold">Starter</th>
                <th className="px-4 py-3 font-semibold">Professional</th>
                <th className="px-4 py-3 font-semibold">Enterprise</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {COMPARISON_ROWS.map(([cap, manual, st, pro, ent]) => (
                <tr key={cap}>
                  <td className="px-4 py-3.5 font-medium">{cap}</td>
                  <td className="px-4 py-3.5 text-[var(--muted-foreground)]">{manual}</td>
                  <td className="px-4 py-3.5">{st}</td>
                  <td className="px-4 py-3.5 font-medium text-[var(--primary)]">{pro}</td>
                  <td className="px-4 py-3.5">{ent}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Rows (readable at 375px without tiny table clipping) */}
        <div className="mt-5 divide-y divide-[var(--border)] rounded-xl border border-[var(--border-strong)] bg-white md:hidden">
          {COMPARISON_ROWS.map(([cap, manual, st, pro, ent]) => (
            <div key={cap} className="space-y-2 p-4 text-xs">
              <div className="text-sm font-semibold text-[var(--foreground)]">{cap}</div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="block text-[11px] text-[var(--muted-foreground)]">Manual / Excel</span>
                  <span>{manual}</span>
                </div>
                <div>
                  <span className="block text-[11px] text-[var(--muted-foreground)]">Starter</span>
                  <span>{st}</span>
                </div>
                <div>
                  <span className="block text-[11px] text-[var(--primary)]">Professional</span>
                  <span className="font-semibold text-[var(--primary)]">{pro}</span>
                </div>
                <div>
                  <span className="block text-[11px] text-[var(--muted-foreground)]">Enterprise</span>
                  <span>{ent}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
