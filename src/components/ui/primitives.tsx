import React from "react";
import { AlertCircle, CheckCircle2, Info, ShieldAlert } from "lucide-react";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export type BadgeTone = "neutral" | "primary" | "accent" | "success" | "warning" | "danger" | "info";

const TONE_MAP: Record<BadgeTone, string> = {
  neutral: "bg-[var(--muted)] text-[#303634] border-[var(--border)]",
  primary: "bg-[#0F4C5C]/10 text-[#0A3642] border-[#0F4C5C]/25",
  accent: "bg-[#B44D12]/10 text-[#8F3B0C] border-[#B44D12]/25",
  success: "bg-[#15803D]/10 text-[#14532D] border-[#15803D]/25",
  warning: "bg-[#B45309]/10 text-[#78350F] border-[#B45309]/25",
  danger: "bg-[#B91C1C]/10 text-[#7F1D1D] border-[#B91C1C]/25",
  info: "bg-[#1D4ED8]/10 text-[#1E3A8A] border-[#1D4ED8]/25",
};

export function StatusBadge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium tracking-tight",
        TONE_MAP[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function PanelCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border border-[var(--border)] bg-[var(--card)] p-5", className)}>
      {children}
    </div>
  );
}

export function KpiTile({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: BadgeTone;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--muted-foreground)]">{label}</span>
        {tone !== "neutral" && <StatusBadge tone={tone}>{tone === "warning" ? "Attention" : "Live"}</StatusBadge>}
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-[var(--foreground)] tabular-nums">
        {value}
      </div>
      {hint && <p className="mt-1 text-xs text-[var(--muted-foreground)]">{hint}</p>}
    </div>
  );
}

export function InlineCallout({
  title,
  message,
  tone = "info",
}: {
  title: string;
  message: string;
  tone?: "info" | "success" | "warning" | "danger";
}) {
  const Icon =
    tone === "success"
      ? CheckCircle2
      : tone === "warning"
        ? ShieldAlert
        : tone === "danger"
          ? AlertCircle
          : Info;

  return (
    <div className={cn("flex items-start gap-3 rounded-xl border p-4 text-sm", TONE_MAP[tone])}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <div className="font-semibold">{title}</div>
        <p className="mt-0.5 opacity-95">{message}</p>
      </div>
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "accent" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const variants = {
    primary: "bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] border border-transparent",
    accent: "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] border border-transparent",
    outline: "bg-white text-[var(--foreground)] border border-[var(--border-strong)] hover:bg-[var(--muted)]",
    ghost: "bg-transparent text-[var(--foreground)] border border-transparent hover:bg-[var(--muted)]",
    danger: "bg-[#B91C1C] text-white hover:bg-[#991B1B] border border-transparent",
  };
  const sizes = {
    sm: "min-h-[36px] px-3 text-xs",
    md: "min-h-[42px] px-4 text-sm",
    lg: "min-h-[46px] px-5 text-sm",
  };
  return (
    <button
      {...rest}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {children}
    </button>
  );
}
