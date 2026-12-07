"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Cloud, Network, Server } from "lucide-react";
import { StatusBadge } from "@/components/ui/primitives";

export function DeploymentFitClient() {
  const [hasItTeam, setHasItTeam] = useState(false);
  const [dataResidency, setDataResidency] = useState("STANDARD");
  const [campusCount, setCampusCount] = useState("SINGLE");

  const recommendation =
    dataResidency === "STRICT_CAMPUS" && hasItTeam
      ? "SELF_HOSTED"
      : dataResidency === "STRICT_CAMPUS" || campusCount === "MULTI"
        ? "HYBRID"
        : "CLOUD";

  const models = [
    {
      id: "CLOUD",
      icon: Cloud,
      title: "Cloud Hosted",
      badge: "Managed Hosting",
      points: [
        "Dedicated campus subdomain (e.g., yourschool.campusflow.in)",
        "Zero server installation — instant provisioning on approval",
        "Automated encrypted backups and managed version upgrades",
        "Annual cloud subscription billing",
      ],
    },
    {
      id: "SELF_HOSTED",
      icon: Server,
      title: "Self-Hosted Installer",
      badge: "Campus Infrastructure",
      points: [
        "Time-limited, authenticated Docker deployment bundle",
        "SHA-256 package integrity and bound institutional license key",
        "Runs inside your campus server and PostgreSQL instance",
        "Grace-period and read-only export protection on expiry",
      ],
    },
    {
      id: "HYBRID",
      icon: Network,
      title: "Hybrid Topology",
      badge: "Multi-Campus Trusts",
      points: [
        "Primary student and ledger records remain on campus server",
        "Managed relay handles external alerts and fee gateway callbacks",
        "Only explicitly permitted operational metadata synced",
        "Suited to engineering colleges and distributed trusts",
      ],
    },
  ];

  return (
    <div className="space-y-12">
      <div className="grid overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white lg:grid-cols-3 lg:divide-x lg:divide-[var(--border)]">
        {models.map((opt) => {
          const Icon = opt.icon;
          const matched = recommendation === opt.id;
          return (
            <div
              key={opt.id}
              className={`border-b border-[var(--border)] p-6 lg:border-b-0 ${
                matched ? "bg-[#F4F8F9]" : "bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Icon className="h-5 w-5 text-[var(--primary)]" />
                <StatusBadge tone={matched ? "primary" : "neutral"}>{opt.badge}</StatusBadge>
              </div>
              <h3 className="font-display mt-3 text-xl font-semibold">{opt.title}</h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--muted-foreground)]">
                {opt.points.map((p) => (
                  <li key={p}>• {p}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-[var(--border-strong)] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-semibold">Deployment Fit Selector</h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              Answer three quick infrastructure questions to match your rollout model.
            </p>
          </div>
          <StatusBadge tone="accent">Suggested: {recommendation.replace("_", "-")}</StatusBadge>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <label className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3.5 text-xs">
            <span className="block font-semibold text-[var(--foreground)]">Dedicated IT / SysAdmin Team?</span>
            <select
              value={hasItTeam ? "YES" : "NO"}
              onChange={(e) => setHasItTeam(e.target.value === "YES")}
              className="mt-2 min-h-[42px] w-full rounded-md border border-[var(--border)] bg-white px-2.5 text-sm sm:text-xs"
            >
              <option value="NO">No — Managed Cloud preferred</option>
              <option value="YES">Yes — Can manage Linux / Docker</option>
            </select>
          </label>
          <label className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3.5 text-xs">
            <span className="block font-semibold text-[var(--foreground)]">Student Data Residency</span>
            <select
              value={dataResidency}
              onChange={(e) => setDataResidency(e.target.value)}
              className="mt-2 min-h-[42px] w-full rounded-md border border-[var(--border)] bg-white px-2.5 text-sm sm:text-xs"
            >
              <option value="STANDARD">Standard Encrypted Cloud</option>
              <option value="STRICT_CAMPUS">On-Campus Local Server Required</option>
            </select>
          </label>
          <label className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3.5 text-xs">
            <span className="block font-semibold text-[var(--foreground)]">Campus Footprint</span>
            <select
              value={campusCount}
              onChange={(e) => setCampusCount(e.target.value)}
              className="mt-2 min-h-[42px] w-full rounded-md border border-[var(--border)] bg-white px-2.5 text-sm sm:text-xs"
            >
              <option value="SINGLE">Single School / College Campus</option>
              <option value="MULTI">Multi-Campus Education Trust</option>
            </select>
          </label>
        </div>

        <div className="mt-5 flex justify-end">
          <Link
            href={`/request-demo?deployment=${recommendation}`}
            className="inline-flex min-h-[42px] w-full items-center justify-center rounded-lg bg-[var(--primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--primary-hover)] sm:w-auto"
          >
            Request {recommendation.replace("_", "-")} Deployment
          </Link>
        </div>
      </div>
    </div>
  );
}
