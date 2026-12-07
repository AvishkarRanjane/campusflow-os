"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, ImagePlus, Loader2, ShieldCheck } from "lucide-react";
import { Button, InlineCallout, PanelCard, StatusBadge } from "@/components/ui/primitives";

type SetupResult = {
  institution: {
    id: string;
    slug: string;
    name: string;
    shortCode: string;
    institutionCode: string;
    academicMode: string;
    academicYear: string;
    principalName: string;
    logoText: string;
    logoDataUrl: string;
    primaryColor: string;
    accentColor: string;
  };
  admin: {
    userId: string;
    name: string;
    email: string;
    loginId: string;
    initialPassword: string | null;
  };
  redirectTo: string;
};

declare global {
  interface Window {
    campusflowDesktop?: {
      getConfig?: () => Promise<Record<string, unknown>>;
      connect?: (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string }>;
      bindInstitution?: (payload: { slug: string; name: string; id: string }) => Promise<{ ok: boolean }>;
    };
  }
}

export function FirstTimeSetupWizard() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [completed, setCompleted] = useState<SetupResult | null>(null);

  // Step 1 fields
  const [name, setName] = useState("");
  const [shortCode, setShortCode] = useState("");
  const [institutionType, setInstitutionType] = useState<
    "SCHOOL" | "JUNIOR_COLLEGE" | "DEGREE_COLLEGE" | "ENGINEERING_COLLEGE"
  >("SCHOOL");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [principalName, setPrincipalName] = useState("");
  const [academicYear, setAcademicYear] = useState("2026-27");
  const [logoText, setLogoText] = useState("");
  const [logoDataUrl, setLogoDataUrl] = useState("");

  // Admin account fields
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  // Step 2 branding fields
  const [primaryColor, setPrimaryColor] = useState("#0F4C5C");
  const [accentColor, setAccentColor] = useState("#C85A17");
  const [tagline, setTagline] = useState("");

  const computedInitials =
    logoText.trim().toUpperCase() ||
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") ||
    "CF";

  const computedShortCode =
    shortCode.trim().toUpperCase() ||
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 3)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") ||
    "INST";

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 400 * 1024) {
      setErr("Logo file must be under 400 KB (PNG, JPG, WebP, or SVG).");
      return;
    }
    setErr("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const canProceedStep1 =
    name.trim().length >= 2 &&
    address.trim().length >= 4 &&
    city.trim().length >= 2 &&
    state.trim().length >= 2 &&
    contactPhone.trim().length >= 6 &&
    contactEmail.includes("@") &&
    principalName.trim().length >= 2 &&
    academicYear.trim().length >= 4 &&
    (adminName.trim() || principalName.trim()).length >= 2 &&
    (adminEmail.trim() || contactEmail.trim()).includes("@");

  const confirmAndInstall = async () => {
    setBusy(true);
    setErr("");
    try {
      const payload = {
        name: name.trim(),
        shortCode: computedShortCode,
        institutionType,
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail.trim(),
        website: website.trim(),
        principalName: principalName.trim(),
        academicYear: academicYear.trim(),
        logoText: computedInitials,
        logoDataUrl,
        primaryColor,
        accentColor,
        tagline: tagline.trim(),
        adminName: (adminName.trim() || principalName.trim()),
        adminEmail: (adminEmail.trim() || contactEmail.trim()),
        adminPassword: adminPassword.trim(),
      };

      const res = await fetch("/api/institution/onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Unable to complete institution setup.");
        return;
      }
      const result = json as SetupResult;
      try {
        localStorage.setItem(
          "campusflow_bound_institution",
          JSON.stringify({ slug: result.institution.slug, name: result.institution.name, id: result.institution.id }),
        );
        if (window.campusflowDesktop?.bindInstitution) {
          await window.campusflowDesktop.bindInstitution({
            slug: result.institution.slug,
            name: result.institution.name,
            id: result.institution.id,
          });
        }
      } catch {
        // Non-blocking storage hint
      }
      setCompleted(result);
    } catch {
      setErr("Network error while creating institution environment.");
    } finally {
      setBusy(false);
    }
  };

  if (completed) {
    return (
      <div className="min-h-screen bg-[var(--background)] px-4 py-10">
        <div className="mx-auto max-w-3xl space-y-6">
          <PanelCard className="p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-3">
              {completed.institution.logoDataUrl ? (
                <Image
                  unoptimized
                  src={completed.institution.logoDataUrl}
                  alt={completed.institution.name}
                  width={56}
                  height={56}
                  className="h-14 w-14 rounded-xl border border-[var(--border)] bg-white object-cover"
                />
              ) : (
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-xl text-base font-bold text-white"
                  style={{ backgroundColor: completed.institution.primaryColor }}
                >
                  {completed.institution.logoText}
                </div>
              )}
              <div>
                <StatusBadge tone="success">Environment Active</StatusBadge>
                <h1 className="mt-1 font-display text-2xl font-bold">{completed.institution.name}</h1>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Institution ID: <span className="font-mono">{completed.institution.id}</span> • Code:{" "}
                  <span className="font-mono font-semibold">{completed.institution.institutionCode}</span>
                </p>
              </div>
            </div>

            <InlineCallout
              tone="success"
              title="Institution Desktop & Mobile Environment Initialized"
              message="Your isolated tenant, branding, academic year, administrator credentials, and centralized Mobile App routing are ready."
            />

            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-2 text-xs">
              <div className="font-semibold text-sm">Save Principal / Main Administrator Login Credentials</div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <span className="text-[var(--muted-foreground)]">10-Digit Login ID: </span>
                  <strong className="font-mono text-sm">{completed.admin.loginId}</strong>
                </div>
                <div>
                  <span className="text-[var(--muted-foreground)]">Email: </span>
                  <strong className="font-mono">{completed.admin.email}</strong>
                </div>
                <div>
                  <span className="text-[var(--muted-foreground)]">Password: </span>
                  <strong className="font-mono">
                    {completed.admin.initialPassword || "(Your chosen password)"}
                  </strong>
                </div>
                <div>
                  <span className="text-[var(--muted-foreground)]">Academic Mode: </span>
                  <strong>{completed.institution.academicMode}</strong>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/app/institution-admin"
                className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white"
                style={{ backgroundColor: completed.institution.primaryColor }}
              >
                Open Institution Dashboard -&gt;
              </Link>
              <Link
                href="/app/institution-admin/studio"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white px-5 text-sm font-semibold"
              >
                Add Staff, Classes &amp; Students
              </Link>
              <Link
                href={`/app/login?inst=${encodeURIComponent(completed.institution.slug)}`}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-4 text-xs font-medium text-[var(--muted-foreground)]"
              >
                View Branded Login Screen
              </Link>
            </div>
          </PanelCard>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--background)] px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--primary)]">
              <Building2 className="h-4 w-4" /> CampusFlow OS • First-Time Institution Installation
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              Initialize Your School or College Environment
            </h1>
          </div>
          <Link
            href="/app/login"
            className="rounded-lg border border-[var(--border)] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[var(--muted)]"
          >
            Already Installed? Sign In
          </Link>
        </div>

        {/* 3-Step Indicator */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { num: 1 as const, label: "1. Institution Information" },
            { num: 2 as const, label: "2. Custom Branding" },
            { num: 3 as const, label: "3. Review & Confirm" },
          ].map((item) => (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num === 1 || canProceedStep1) setStep(item.num);
              }}
              className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                step === item.num
                  ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                  : step > item.num
                    ? "border-[#15803D] bg-[#F0FDF4] text-[#15803D]"
                    : "border-[var(--border)] bg-white text-[var(--muted-foreground)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {err && <InlineCallout tone="danger" title="Setup Validation" message={err} />}

        {/* Step 1: Institution Information */}
        {step === 1 && (
          <PanelCard className="p-6 space-y-5">
            <h2 className="text-base font-semibold">Step 1: Institution &amp; Principal Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold">School / College Name *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. ABC Public School or XYZ Junior College"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Institution Type *</label>
                <select
                  value={institutionType}
                  onChange={(e) => setInstitutionType(e.target.value as typeof institutionType)}
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm"
                >
                  <option value="SCHOOL">School (Standards &amp; Divisions)</option>
                  <option value="JUNIOR_COLLEGE">Junior College (Courses &amp; Semesters)</option>
                  <option value="DEGREE_COLLEGE">Degree College (Departments &amp; Credits)</option>
                  <option value="ENGINEERING_COLLEGE">Engineering / Technical College</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold">Academic Year *</label>
                <input
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  placeholder="2026-27"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Principal / Director Name *</label>
                <input
                  value={principalName}
                  onChange={(e) => setPrincipalName(e.target.value)}
                  placeholder="Dr. Anita Kulkarni"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Short Code &amp; Badge Letters</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <input
                    value={shortCode}
                    onChange={(e) => setShortCode(e.target.value)}
                    placeholder={`Auto (${computedShortCode})`}
                    maxLength={12}
                    className="min-h-[42px] rounded-lg border border-[var(--border)] bg-white px-3 text-sm uppercase"
                  />
                  <input
                    value={logoText}
                    onChange={(e) => setLogoText(e.target.value)}
                    placeholder={`Initials (${computedInitials})`}
                    maxLength={4}
                    className="min-h-[42px] rounded-lg border border-[var(--border)] bg-white px-3 text-sm uppercase"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold">Complete Campus Address *</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street address, area, pin code"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">City *</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Pune"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">State *</label>
                <input
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="Maharashtra"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Official Contact Number *</label>
                <input
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+91 98220 00000"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Official Email Address *</label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="principal@school.edu.in"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Institution Website (Optional)</label>
                <input
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://www.yourschool.edu.in"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Upload Institution Logo (PNG/JPG/SVG)</label>
                <label className="mt-1 flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--background)] px-3 text-xs font-medium hover:bg-white">
                  <ImagePlus className="h-4 w-4 text-[var(--primary)]" />
                  <span>{logoDataUrl ? "Logo uploaded — click to replace" : "Choose logo image (max 400 KB)"}</span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="border-t border-[var(--border)] pt-4 space-y-3">
              <h3 className="text-sm font-semibold">Main Administrator / Principal Login Setup</h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder={`Admin Name (default: ${principalName || "Principal"})`}
                  className="min-h-[42px] rounded-lg border border-[var(--border)] bg-white px-3 text-xs"
                />
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder={`Admin Email (default: ${contactEmail || "official email"})`}
                  className="min-h-[42px] rounded-lg border border-[var(--border)] bg-white px-3 text-xs"
                />
                <input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Password (leave empty to auto-generate)"
                  className="min-h-[42px] rounded-lg border border-[var(--border)] bg-white px-3 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                variant="primary"
                disabled={!canProceedStep1}
                onClick={() => setStep(2)}
              >
                Continue to Branding Preview <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </PanelCard>
        )}

        {/* Step 2: Branding Preview */}
        {step === 2 && (
          <PanelCard className="p-6 space-y-5">
            <h2 className="text-base font-semibold">Step 2: Customize Desktop &amp; Mobile Branding</h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              CampusFlow OS applies your logo, school/college name, and brand palette across desktop login, sidebar, printable reports, and the centralized mobile app.
            </p>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold">Primary Color</label>
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-white p-1"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Accent Color</label>
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-white p-1"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Campus Tagline</label>
                <input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Excellence in Education"
                  className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-white px-3 text-xs"
                />
              </div>
            </div>

            {/* Live Branded Preview Card */}
            <div className="rounded-2xl border border-[var(--border-strong)] overflow-hidden bg-white">
              <div className="flex items-center justify-between px-5 py-4 text-white" style={{ backgroundColor: primaryColor }}>
                <div className="flex items-center gap-3">
                  {logoDataUrl ? (
                    <Image unoptimized src={logoDataUrl} alt="Logo Preview" width={40} height={40} className="h-10 w-10 rounded-lg bg-white object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/20 font-bold text-white">
                      {computedInitials}
                    </div>
                  )}
                  <div>
                    <div className="font-display text-base font-bold">{name || "Your Institution"}</div>
                    <div className="text-[11px] text-white/80">
                      {city}, {state} • AY {academicYear} • {institutionType === "SCHOOL" ? "School Mode" : "College Mode"}
                    </div>
                  </div>
                </div>
                <span className="rounded-full px-2.5 py-1 text-[10px] font-semibold text-white" style={{ backgroundColor: accentColor }}>
                  Desktop &amp; Mobile Preview
                </span>
              </div>
              <div className="px-5 py-4 text-xs text-[var(--muted-foreground)] flex flex-wrap justify-between gap-2">
                <span>Principal / Director: <strong>{principalName}</strong></span>
                <span>Powered by CampusFlow OS (White-Label Runtime)</span>
              </div>
            </div>

            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4" /> Edit Details
              </Button>
              <Button type="button" variant="primary" onClick={() => setStep(3)}>
                Review &amp; Confirm <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </PanelCard>
        )}

        {/* Step 3: Review & Confirmation */}
        {step === 3 && (
          <PanelCard className="p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--primary)]">
              <ShieldCheck className="h-4 w-4" /> Step 3: Review Institution Installation Summary
            </div>
            <div className="grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 text-xs sm:grid-cols-2">
              <div><span className="text-[var(--muted-foreground)]">Institution Name:</span> <strong>{name}</strong></div>
              <div><span className="text-[var(--muted-foreground)]">Institution Type:</span> <strong>{institutionType}</strong></div>
              <div><span className="text-[var(--muted-foreground)]">Principal / Director:</span> <strong>{principalName}</strong></div>
              <div><span className="text-[var(--muted-foreground)]">Academic Year:</span> <strong>{academicYear}</strong></div>
              <div className="sm:col-span-2"><span className="text-[var(--muted-foreground)]">Address:</span> <strong>{address}, {city}, {state}</strong></div>
              <div><span className="text-[var(--muted-foreground)]">Contact Phone:</span> <strong>{contactPhone}</strong></div>
              <div><span className="text-[var(--muted-foreground)]">Official Email:</span> <strong>{contactEmail}</strong></div>
              <div><span className="text-[var(--muted-foreground)]">Administrator Login Email:</span> <strong>{adminEmail.trim() || contactEmail.trim()}</strong></div>
              <div><span className="text-[var(--muted-foreground)]">Institution Code:</span> <strong>Auto-Generated on Confirm</strong></div>
            </div>

            <div className="flex flex-wrap justify-between gap-3">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4" /> Edit Information
              </Button>
              <Button type="button" variant="primary" disabled={busy} onClick={() => void confirmAndInstall()}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Confirm &amp; Initialize Institution Environment
              </Button>
            </div>
          </PanelCard>
        )}
      </div>
    </div>
  );
}
