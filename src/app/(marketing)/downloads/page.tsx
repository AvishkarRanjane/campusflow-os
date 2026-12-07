import React from "react";
import Link from "next/link";
import { Download, Monitor, ShieldCheck, Smartphone, Terminal } from "lucide-react";

const RELEASE_BASE = "https://github.com/AvishkarRanjane/campusflow-os/releases/download/v2.4.0";

const DOWNLOAD_PACKAGES = [
  {
    id: "win-setup",
    icon: Monitor,
    badge: "Windows 10/11 (x64 Installer)",
    title: "CampusFlow OS Desktop Setup (.exe)",
    size: "81.7 MB",
    sha256: "6E60166EBE3B949226F5717C7887A4A13A66F9AD26BE1B9F388D77611ABE30B8",
    description:
      "Full Windows NSIS installer for School/College Management, Institution Admins, Office Desks, and Seller Operators. Launches directly into Admin Studio, ERP portals, or Seller Console.",
    href: `${RELEASE_BASE}/CampusFlow-OS-Desktop-Setup-2.4.0.exe`,
    filename: "CampusFlow-OS-Desktop-Setup-2.4.0.exe",
  },
  {
    id: "win-portable",
    icon: Terminal,
    badge: "Windows Portable (No Install)",
    title: "CampusFlow OS Desktop Portable (.exe)",
    size: "81.5 MB",
    sha256: "E2881761EE032F9650366EB10A7110CF00F9EA19AC664C2E6BBBFBA1BB626741",
    description:
      "Single-file portable executable — run from any USB drive or locked school office workstation without requiring admin installation rights.",
    href: `${RELEASE_BASE}/CampusFlow-OS-Desktop-Portable-2.4.0.exe`,
    filename: "CampusFlow-OS-Desktop-Portable-2.4.0.exe",
  },
  {
    id: "android-apk",
    icon: Smartphone,
    badge: "Android 6.0+ (.apk)",
    title: "CampusFlow Mobile Companion (.apk)",
    size: "3.60 MB",
    sha256: "7EBDCFF0657C5E73EBE32DEF5E526EAEB5E71C9B3795AA16C584F5DE917E7458",
    description:
      "Centralized Capacitor Android app for Teachers, Students, Verified Parents, Office Clerks, and Principals. Sign in with your 10-digit Login ID — zero manual school URL prompt needed.",
    href: `${RELEASE_BASE}/CampusFlow-Mobile-v2.4.0.apk`,
    filename: "CampusFlow-Mobile-v2.4.0.apk",
  },
];

export default function DownloadsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-white px-3 py-1 font-mono text-xs font-semibold text-[var(--primary)]">
          <Download className="h-3.5 w-3.5" /> Release v2.4.0 Direct Downloads
        </div>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Download Desktop &amp; Mobile Apps
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
          Direct installable packages for Windows desktop institution installation and centralized Android mobile users.
          Set up your school or college once in the Desktop Wizard, then students, parents, teachers, and staff simply
          sign in with their 10-digit Login ID — zero manual URL prompts.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {DOWNLOAD_PACKAGES.map((pkg) => {
          const Icon = pkg.icon;
          return (
            <div
              key={pkg.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-strong)] bg-white p-6 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--muted)] text-[var(--primary)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-[var(--muted)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--foreground)]">
                    {pkg.size}
                  </span>
                </div>
                <div className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                  {pkg.badge}
                </div>
                <h2 className="mt-1 font-display text-xl font-semibold">{pkg.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)] sm:text-sm">
                  {pkg.description}
                </p>
                <div className="mt-4 rounded-lg bg-[var(--muted)] p-2.5">
                  <div className="font-mono text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">
                    SHA-256 Checksum
                  </div>
                  <div className="mt-0.5 break-all font-mono text-[10px] text-[var(--foreground)]">
                    {pkg.sha256}
                  </div>
                </div>
              </div>

              <a
                href={pkg.href}
                download={pkg.filename}
                className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold text-white hover:opacity-95"
              >
                <Download className="h-4 w-4" />
                Download Now
              </a>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 rounded-2xl border border-[var(--border-strong)] bg-white p-6 sm:grid-cols-2">
        <div>
          <h2 className="font-display text-lg font-semibold">Option B: Instant Mobile PWA (Android &amp; iPhone)</h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)] sm:text-sm">
            Teachers, Parents, and Students on iOS or Android can open the mobile app directly in Chrome or Safari and
            select <strong>Add to Home Screen / Install App</strong> without sideloading an APK.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/mobile/login"
              className="inline-flex h-10 items-center rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-white"
            >
              Open Mobile App (/mobile/login)
            </Link>
            <Link
              href="/manifest.webmanifest"
              className="inline-flex h-10 items-center rounded-lg border border-[var(--border-strong)] px-4 text-xs font-semibold"
            >
              View PWA Manifest
            </Link>
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--primary)]">
            <ShieldCheck className="h-4 w-4" /> Institution Onboarding &amp; Centralized Mobile Flow
          </div>
          <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--muted-foreground)] sm:text-sm">
            <li>Open the Desktop App and complete the <strong>First-Time Setup Wizard</strong> (<code>/install</code>) with institution details and logo.</li>
            <li>Principal adds Staff &amp; Class Teachers; Class Teachers enroll Students &amp; Parents to auto-generate 10-digit Login IDs and 12-char temporary passwords.</li>
            <li>Students, Parents, and Teachers open the official Android APK or <code>/mobile</code> and sign in with their 10-digit Login ID — institution branding loads automatically without any URL prompt.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
