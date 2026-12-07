"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/primitives";

export async function runErpOp(payload: Record<string, unknown>) {
  const res = await fetch("/api/erp/operations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Operation failed");
  return json;
}

export function ErpActionButton({
  label,
  payload,
  variant = "primary",
  size = "sm",
}: {
  label: string;
  payload: Record<string, unknown>;
  variant?: "primary" | "accent" | "outline" | "danger";
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handle = async () => {
    setBusy(true);
    setErr("");
    try {
      await runErpOp(payload);
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <Button size={size} variant={variant} disabled={busy} onClick={() => void handle()}>
        {label}
      </Button>
      {err && <span className="text-[11px] text-[#B91C1C]">{err}</span>}
    </div>
  );
}
