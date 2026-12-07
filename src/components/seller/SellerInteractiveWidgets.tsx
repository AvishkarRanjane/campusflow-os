"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button, InlineCallout, PanelCard } from "@/components/ui/primitives";

async function postSellerAction(payload: Record<string, unknown>) {
  const res = await fetch("/api/seller/actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Seller action failed");
  return data;
}

export function RequestReviewControls({
  requestId,
  currentStatus,
  currentNotes,
  currentPrompt,
}: {
  requestId: string;
  currentStatus: string;
  currentNotes: string;
  currentPrompt: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [notes, setNotes] = useState(currentNotes);
  const [prompt, setPrompt] = useState(currentPrompt);
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);

  const save = async (nextStatus?: string) => {
    setBusy(true);
    setOk(false);
    try {
      const target = nextStatus || status;
      await postSellerAction({
        action: "REVIEW_REQUEST",
        requestId,
        status: target,
        internalNotes: notes,
        infoPrompt: prompt,
      });
      setStatus(target);
      setOk(true);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 space-y-2 border-t border-[var(--border)] pt-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Internal evaluation notes..."
          className="rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs"
        />
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Prompt for customer (if More Info Required)..."
          className="rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="primary" disabled={busy} onClick={() => void save("APPROVED")}>
          Approve Request
        </Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => void save("UNDER_EVALUATION")}>
          Mark Under Evaluation
        </Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => void save("MORE_INFO_REQUIRED")}>
          Request More Info
        </Button>
        <Button size="sm" variant="danger" disabled={busy} onClick={() => void save("REJECTED")}>
          Reject
        </Button>
        {ok && <span className="text-xs font-medium text-[#15803D]">Updated</span>}
      </div>
    </div>
  );
}

export function CreateProposalForm({
  requests,
}: {
  requests: Array<{ id: string; request_code: string; institution_name: string }>;
}) {
  const router = useRouter();
  const [requestId, setRequestId] = useState(requests[0]?.id ?? "");
  const [planSlug, setPlanSlug] = useState("professional");
  const [deploymentType, setDeploymentType] = useState("CLOUD");
  const [baseAmount, setBaseAmount] = useState(159990);
  const [modulesAmount, setModulesAmount] = useState(24000);
  const [setupFee, setSetupFee] = useState(25000);
  const [discountAmount, setDiscountAmount] = useState(10000);
  const [notes, setNotes] = useState("Includes CSV data import, Admin Studio setup, and staff training.");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestId) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await postSellerAction({
        action: "CREATE_PROPOSAL",
        requestId,
        planSlug,
        billingCycle: "ANNUAL",
        deploymentType,
        selectedModules: ["student", "academics", "attendance", "exams", "fees", "automation"],
        baseAmount: Number(baseAmount),
        modulesAmount: Number(modulesAmount),
        setupFee: Number(setupFee),
        discountAmount: Number(discountAmount),
        notes,
      });
      setMsg(`Created & sent ${res.proposalCode}`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <PanelCard>
      <h3 className="text-base font-semibold">Create &amp; Send Customer Quotation</h3>
      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-3">
        <select value={requestId} onChange={(e) => setRequestId(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
          {requests.map((r) => (
            <option key={r.id} value={r.id}>
              {r.request_code} — {r.institution_name}
            </option>
          ))}
        </select>
        <select value={planSlug} onChange={(e) => setPlanSlug(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
          <option value="starter">Starter</option>
          <option value="professional">Professional</option>
          <option value="enterprise">Enterprise</option>
          <option value="custom">Custom</option>
        </select>
        <select value={deploymentType} onChange={(e) => setDeploymentType(e.target.value)} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
          <option value="CLOUD">Cloud Hosted</option>
          <option value="SELF_HOSTED">Self-Hosted Installer</option>
          <option value="HYBRID">Hybrid Deployment</option>
        </select>
        <input type="number" value={baseAmount} onChange={(e) => setBaseAmount(Number(e.target.value))} placeholder="Base ₹" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input type="number" value={modulesAmount} onChange={(e) => setModulesAmount(Number(e.target.value))} placeholder="Modules ₹" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input type="number" value={setupFee} onChange={(e) => setSetupFee(Number(e.target.value))} placeholder="Setup ₹" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input type="number" value={discountAmount} onChange={(e) => setDiscountAmount(Number(e.target.value))} placeholder="Discount ₹" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input value={notes} onChange={(e) => setNotes(e.target.value)} className="sm:col-span-2 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <Button type="submit" size="sm" variant="primary" disabled={busy || !requestId}>
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Generate &amp; Send Proposal
        </Button>
        {msg && <span className="self-center text-xs font-semibold text-[#15803D]">{msg}</span>}
      </form>
    </PanelCard>
  );
}

export function DeployInstitutionForm({
  requests,
}: {
  requests: Array<{ id: string; request_code: string; institution_name: string; official_email: string; contact_person: string; institution_type: string }>;
}) {
  const router = useRouter();
  const [institutionName, setInstitutionName] = useState("");
  const [shortCode, setShortCode] = useState("CAMP");
  const [institutionType, setInstitutionType] = useState("SCHOOL");
  const [academicMode, setAcademicMode] = useState<"SCHOOL" | "COLLEGE">("SCHOOL");
  const [deploymentType, setDeploymentType] = useState<"CLOUD" | "SELF_HOSTED" | "HYBRID">("CLOUD");
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [sourceRequestId, setSourceRequestId] = useState(requests[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  const prefillFromRequest = (reqId: string) => {
    setSourceRequestId(reqId);
    const match = requests.find((r) => r.id === reqId);
    if (match) {
      setInstitutionName(match.institution_name);
      setAdminName(match.contact_person);
      setAdminEmail(match.official_email);
      setInstitutionType(match.institution_type);
      setAcademicMode(match.institution_type === "SCHOOL" ? "SCHOOL" : "COLLEGE");
      setShortCode(
        match.institution_name
          .split(/\s+/)
          .map((w) => w[0])
          .join("")
          .slice(0, 4)
          .toUpperCase() || "CAMP",
      );
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setResult("");
    setError("");
    try {
      const res = await postSellerAction({
        action: "DEPLOY_INSTITUTION",
        institutionName,
        shortCode,
        institutionType,
        academicMode,
        deploymentType,
        adminName,
        adminEmail,
        planSlug: "professional",
        modules: ["student", "academics", "attendance", "exams", "fees", "documents", "automation"],
        studentLimit: 2000,
        sourceRequestId: sourceRequestId || undefined,
      });
      setResult(
        `Provisioned ${res.slug} • License ${res.licenseKey}${
          res.downloadToken ? ` • Time-Limited Installer Token: ${res.downloadToken}` : ""
        }${res.tempPassword ? ` • One-Time Admin Password: ${res.tempPassword}` : ""}`,
      );
      router.refresh();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : "Failed to provision.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PanelCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Initialize &amp; Deploy Approved Institution</h3>
          <p className="text-xs text-[var(--muted-foreground)]">
            Creates tenant isolation, mints an HMAC-signed license, initializes Admin account, and generates Cloud URL or time-limited Self-Hosted package token.
          </p>
        </div>
        {requests.length > 0 && (
          <select
            value={sourceRequestId}
            onChange={(e) => prefillFromRequest(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs"
          >
            <option value="">Prefill from Request...</option>
            {requests.map((r) => (
              <option key={r.id} value={r.id}>
                {r.request_code} — {r.institution_name}
              </option>
            ))}
          </select>
        )}
      </div>

      {result && <InlineCallout tone="success" title="Institution Provisioned" message={result} />}
      {error && <InlineCallout tone="danger" title="Provisioning Error" message={error} />}

      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
        <input required value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} placeholder="Institution Full Name *" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input required value={shortCode} onChange={(e) => setShortCode(e.target.value)} placeholder="Short Code (e.g. NAL)" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs uppercase" />
        <select value={academicMode} onChange={(e) => setAcademicMode(e.target.value as "SCHOOL" | "COLLEGE")} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
          <option value="SCHOOL">School Mode</option>
          <option value="COLLEGE">College Mode</option>
        </select>
        <select value={deploymentType} onChange={(e) => setDeploymentType(e.target.value as "CLOUD" | "SELF_HOSTED" | "HYBRID")} className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs">
          <option value="CLOUD">Cloud Hosted</option>
          <option value="SELF_HOSTED">Self-Hosted Installer</option>
          <option value="HYBRID">Hybrid Deployment</option>
        </select>
        <input required value={adminName} onChange={(e) => setAdminName(e.target.value)} placeholder="Initial Admin Name *" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <input required type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="Initial Admin Email *" className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs" />
        <Button type="submit" variant="accent" size="sm" disabled={busy}>
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Provision Tenant &amp; Mint License
        </Button>
      </form>
    </PanelCard>
  );
}

export function CmsHeroEditor({
  initialTitle,
  initialSubtitle,
  initialAnnouncement,
}: {
  initialTitle: string;
  initialSubtitle: string;
  initialAnnouncement: string;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [subtitle, setSubtitle] = useState(initialSubtitle);
  const [announcement, setAnnouncement] = useState(initialAnnouncement);
  const [saved, setSaved] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    await postSellerAction({ action: "UPDATE_CMS_HERO", title, subtitle, announcement });
    setSaved(true);
    router.refresh();
  };

  return (
    <PanelCard>
      <h3 className="text-base font-semibold">Homepage Hero CMS Block (Live on /)</h3>
      <form onSubmit={save} className="mt-4 space-y-3">
        <div>
          <label className="block text-xs font-medium">Announcement Pill</label>
          <input value={announcement} onChange={(e) => setAnnouncement(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium">Hero Headline</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium">Hero Subtitle</label>
          <textarea rows={2} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
        </div>
        <div className="flex items-center gap-3">
          <Button type="submit" size="sm" variant="primary">Publish to Website</Button>
          {saved && <span className="text-xs font-semibold text-[#15803D]">Published live to homepage!</span>}
        </div>
      </form>
    </PanelCard>
  );
}

export function SellerQuickMutationButton({
  label,
  payload,
  variant = "outline",
}: {
  label: string;
  payload: Record<string, unknown>;
  variant?: "primary" | "outline" | "danger" | "accent";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      await postSellerAction(payload);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button size="sm" variant={variant} disabled={busy} onClick={() => void run()}>
      {label}
    </Button>
  );
}
