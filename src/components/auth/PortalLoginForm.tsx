"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button, InlineCallout, PanelCard } from "@/components/ui/primitives";

export interface DemoAccountPreset {
  label: string;
  roleTag: string;
  email: string;
}

export interface InstitutionLoginBranding {
  slug: string;
  name: string;
  logo_text: string;
  logo_data_url: string;
  primary_color: string;
  accent_color: string;
  academic_mode: string;
  institution_code: string;
  academic_year: string;
  principal_name: string;
  city: string;
  state: string;
  address: string;
}

export function PortalLoginForm({
  title,
  subtitle,
  redirectTo,
  presets = [],
  registerHref,
  setupHref,
  backHref = "/",
  useCentralAuth = false,
  channel = "WEB",
  institutionBranding = null,
}: {
  title: string;
  subtitle: string;
  redirectTo: string;
  presets?: DemoAccountPreset[];
  registerHref?: string;
  setupHref?: string;
  backHref?: string;
  useCentralAuth?: boolean;
  channel?: "DESKTOP" | "MOBILE" | "WEB";
  institutionBranding?: InstitutionLoginBranding | null;
}) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState(presets[0]?.email ?? "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [boundBrand, setBoundBrand] = useState<InstitutionLoginBranding | null>(institutionBranding);

  // If Desktop app / local browser saved a bound institution and server didn't receive ?inst=, hydrate public branding asynchronously
  useEffect(() => {
    if (institutionBranding || channel === "MOBILE" || !useCentralAuth) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const raw = localStorage.getItem("campusflow_bound_institution");
        if (!raw) return;
        const parsed = JSON.parse(raw) as { slug?: string };
        if (!parsed.slug) return;
        const res = await fetch(`/api/institution/branding?slug=${encodeURIComponent(parsed.slug)}`);
        if (!res.ok) return;
        const json = (await res.json()) as { institution?: InstitutionLoginBranding | null };
        if (active && json.institution) {
          setBoundBrand(json.institution);
        }
      } catch {
        // Non-blocking fallback to platform login
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [channel, institutionBranding, useCentralAuth]);

  const activeBrand = institutionBranding || boundBrand;

  const doSignIn = async (targetIdentifier: string, targetPass: string) => {
    setError("");
    setLoading(true);
    try {
      if (useCentralAuth) {
        const res = await fetch("/api/auth/central-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identifier: targetIdentifier,
            password: targetPass,
            channel,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(json.error || "Invalid Login ID / Email or Password.");
          return;
        }
        router.push(json.redirectTo || redirectTo);
        router.refresh();
        return;
      }

      const res = await authClient.signIn.email({
        email: targetIdentifier,
        password: targetPass,
      });
      if (res.error) {
        setError(res.error.message || "Invalid email or password.");
        return;
      }
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const doDemoQuickSignIn = async (targetEmail: string) => {
    setError("");
    setLoading(true);
    setIdentifier(targetEmail);
    try {
      const res = await fetch("/api/auth/demo-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error || "Demo sign-in unavailable.");
        return;
      }
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Demo authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await doSignIn(identifier, password);
  };

  const headingText = activeBrand ? activeBrand.name : title;
  const subText = activeBrand
    ? `${activeBrand.academic_mode === "SCHOOL" ? "School Portal" : "College Portal"} • AY ${activeBrand.academic_year || "2026-27"}${activeBrand.institution_code ? ` • Code ${activeBrand.institution_code}` : ""}`
    : subtitle;

  return (
    <div className="min-h-screen bg-[var(--background)] px-4 py-10 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <Link href={backHref} className="text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
            ← Back to CampusFlow
          </Link>
          <span className="font-mono text-xs text-[var(--muted-foreground)]">
            {useCentralAuth ? "Central Auth • Institution Auto-Detection" : "Better Auth • Role Scoped"}
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <PanelCard className={presets.length > 0 ? "p-6 sm:p-8 lg:col-span-6" : "mx-auto w-full max-w-md p-6 sm:p-8 lg:col-span-12"}>
            {activeBrand && (
              <div
                className="mb-5 flex items-center gap-3 rounded-xl p-3 text-white"
                style={{ backgroundColor: activeBrand.primary_color || "#0F4C5C" }}
              >
                {activeBrand.logo_data_url ? (
                  <Image
                    unoptimized
                    src={activeBrand.logo_data_url}
                    alt={activeBrand.name}
                    width={44}
                    height={44}
                    className="h-11 w-11 shrink-0 rounded-lg bg-white object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/20 text-sm font-bold text-white">
                    {activeBrand.logo_text || "CF"}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate font-display text-sm font-bold">{activeBrand.name}</div>
                  <div className="truncate text-[11px] text-white/85">
                    {activeBrand.city}{activeBrand.state ? `, ${activeBrand.state}` : ""}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--primary)]">
              <Lock className="h-4 w-4" /> SECURE SIGN IN
            </div>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl tracking-tight">{headingText}</h1>
            <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">{subText}</p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && <InlineCallout tone="danger" title="Sign-In Failed" message={error} />}
              <div>
                <label className="block text-xs font-medium">
                  {useCentralAuth ? "10-Digit Login ID or Email Address" : "Email Address"}
                </label>
                <input
                  required
                  type={useCentralAuth ? "text" : "email"}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={useCentralAuth ? "10-digit Login ID (e.g. 2026100016) or email" : "email@institution.edu.in"}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-base sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium">Password</label>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={presets.length > 0 ? "Enter 12-char password or pick a role" : "Enter your password"}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-base sm:text-sm"
                />
              </div>
              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign In to Workspace
              </Button>
            </form>

            {setupHref && (
              <p className="mt-4 text-xs text-[var(--muted-foreground)]">
                New school or college installation?{" "}
                <Link href={setupHref} className="font-semibold text-[var(--primary)] hover:underline">
                  Run First-Time Institution Setup Wizard
                </Link>
              </p>
            )}

            {registerHref && (
              <p className="mt-4 text-xs text-[var(--muted-foreground)]">
                New applicant?{" "}
                <Link href={registerHref} className="font-semibold text-[var(--primary)] hover:underline">
                  Create Customer Tracking Account
                </Link>
              </p>
            )}
          </PanelCard>

          {presets.length > 0 && (
            <PanelCard className="p-6 lg:col-span-6">
              <h2 className="text-sm font-semibold">Interactive Demo Role Switcher</h2>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Launch a role-scoped evaluation session directly without exposing static credentials in the browser.
              </p>
              <div className="mt-4 grid max-h-[380px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {presets.map((p) => (
                  <button
                    key={p.email}
                    type="button"
                    disabled={loading}
                    onClick={() => void doDemoQuickSignIn(p.email)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-2.5 text-left hover:border-[var(--primary)] hover:bg-white"
                  >
                    <div className="text-xs font-semibold text-[var(--foreground)]">{p.label}</div>
                    <div className="text-[11px] font-medium text-[var(--primary)]">{p.roleTag}</div>
                    <div className="mt-0.5 truncate font-mono text-[10px] text-[var(--muted-foreground)]">{p.email}</div>
                  </button>
                ))}
              </div>
            </PanelCard>
          )}
        </div>
      </div>
    </div>
  );
}
