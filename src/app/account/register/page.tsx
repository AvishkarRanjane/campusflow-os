"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button, InlineCallout, PanelCard } from "@/components/ui/primitives";

function RegisterFormBody() {
  const router = useRouter();
  const sp = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(sp.get("email") || "");
  const [password, setPassword] = useState("");
  const [requestCode, setRequestCode] = useState(sp.get("requestCode") || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await authClient.signUp.email({
        email,
        password,
        name,
      });
      if (res.error) {
        setError(res.error.message || "Unable to register.");
        return;
      }
      if (requestCode.trim()) {
        await fetch("/api/account/actions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "LINK_REQUEST", requestCode: requestCode.trim() }),
        });
      }
      router.push("/account/dashboard");
      router.refresh();
    } catch {
      setError("Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] px-4 py-12">
      <div className="mx-auto max-w-md">
        <Link href="/" className="text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
          ← Back to CampusFlow
        </Link>
        <PanelCard className="mt-4 p-6 sm:p-8">
          <h1 className="font-display text-3xl tracking-tight">Create Customer Account</h1>
          <p className="mt-1 text-xs text-[var(--muted-foreground)]">
            Track your Request ID, proposals, billing, and deployment progress.
          </p>
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && <InlineCallout tone="danger" title="Error" message={error} />}
            <div>
              <label className="block text-xs font-medium">Contact Person Full Name *</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium">Official Email *</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium">Password (8+ characters) *</label>
              <input required minLength={8} type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium">Existing Request ID (optional)</label>
              <input value={requestCode} onChange={(e) => setRequestCode(e.target.value)} placeholder="CF-REQ-2026-001" className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 font-mono text-sm" />
            </div>
            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Account &amp; Track Progress
            </Button>
          </form>
        </PanelCard>
      </div>
    </div>
  );
}

export default function CustomerRegisterPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading registration...</div>}>
      <RegisterFormBody />
    </Suspense>
  );
}
