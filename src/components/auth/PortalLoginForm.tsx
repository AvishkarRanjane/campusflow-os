"use client";

import React, { useState } from "react";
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

export function PortalLoginForm({
  title,
  subtitle,
  redirectTo,
  presets = [],
  registerHref,
  backHref = "/",
}: {
  title: string;
  subtitle: string;
  redirectTo: string;
  presets?: DemoAccountPreset[];
  registerHref?: string;
  backHref?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState(presets[0]?.email ?? "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const doSignIn = async (targetEmail: string, targetPass: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await authClient.signIn.email({
        email: targetEmail,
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
    setEmail(targetEmail);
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
    await doSignIn(email, password);
  };

  return (
    <div className="min-h-screen bg-[var(--background)] px-4 py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <Link href={backHref} className="text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
            ← Back to CampusFlow
          </Link>
          <span className="font-mono text-xs text-[var(--muted-foreground)]">Better Auth • Role Scoped</span>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <PanelCard className="p-6 sm:p-8 lg:col-span-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--primary)]">
              <Lock className="h-4 w-4" /> SECURE SIGN IN
            </div>
            <h1 className="mt-2 font-display text-3xl tracking-tight">{title}</h1>
            <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">{subtitle}</p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && <InlineCallout tone="danger" title="Sign-In Failed" message={error} />}
              <div>
                <label className="block text-xs font-medium">Email Address</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                  placeholder="Enter password or pick a role on the right"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-white px-3 text-base sm:text-sm"
                />
              </div>
              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign In to Workspace
              </Button>
            </form>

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
