"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Building2, ChevronDown, GraduationCap, Menu, ShieldCheck, Smartphone, X } from "lucide-react";

const FEATURE_LINKS = [
  { href: "/features/student-management", label: "Student & Parent Hub" },
  { href: "/features/attendance", label: "Attendance & Hardware" },
  { href: "/features/fees", label: "Fees & Finance Ledger" },
  { href: "/features/examination", label: "Exams & Report Cards" },
  { href: "/features/automation", label: "Automation Rules" },
  { href: "/features/transport", label: "Transport & Library" },
  { href: "/features/hr-payroll", label: "HR & Payroll Suite" },
  { href: "/features/ai-analytics", label: "Executive Analytics" },
];

const SOLUTION_LINKS = [
  { href: "/solutions/schools", label: "K-12 Schools" },
  { href: "/solutions/junior-colleges", label: "Junior Colleges" },
  { href: "/solutions/degree-colleges", label: "Degree Colleges" },
  { href: "/solutions/engineering-colleges", label: "Engineering Colleges" },
];

const RESOURCE_LINKS = [
  { href: "/downloads", label: "Download Desktop & Mobile Apps" },
  { href: "/deployment", label: "Deployment & Onboarding" },
  { href: "/security", label: "Security Architecture" },
  { href: "/integrations", label: "Integrations Directory" },
  { href: "/customers", label: "Operational Benchmarks" },
  { href: "/help", label: "Documentation & Guides" },
  { href: "/blog", label: "Engineering Notes & Roadmap" },
  { href: "/partners", label: "Partner Program" },
  { href: "/about", label: "About CampusFlow" },
  { href: "/contact", label: "Contact Desk" },
];

export function CampusFlowMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect width="36" height="36" rx="8" fill="#0F4C5C" />
      <path d="M9 11.5H27V15H12.5V24.5H9V11.5Z" fill="#F7F6F2" />
      <path d="M16.5 18.5H27V22H20V25.5H16.5V18.5Z" fill="#F7F6F2" />
      <circle cx="24.5" cy="24" r="2.2" fill="#E07A38" />
    </svg>
  );
}

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileGroup, setMobileGroup] = useState<string | null>("features");
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, []);

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 border-b border-[var(--border)] bg-[#F7F6F2]/95 supports-[backdrop-filter]:bg-[#F7F6F2]/90 supports-[backdrop-filter]:backdrop-blur-sm"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[var(--primary)] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-[72px] sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 text-[var(--foreground)]">
          <CampusFlowMark className="h-8 w-8 sm:h-9 sm:w-9" />
          <div className="leading-none">
            <span className="font-display block text-[17px] font-semibold tracking-tight sm:text-lg">
              CampusFlow
            </span>
            <span className="mt-0.5 hidden text-[11px] font-medium text-[var(--muted-foreground)] sm:block">
              Institutional OS
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1 text-[14px] font-medium text-[#2A302E]">
          <div
            className="relative"
            onMouseEnter={() => setOpenMenu("features")}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              aria-expanded={openMenu === "features"}
              onClick={() => setOpenMenu(openMenu === "features" ? null : "features")}
              className="inline-flex h-9 items-center gap-1 rounded-md px-3 hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
            >
              Product <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>
            {openMenu === "features" && (
              <div className="absolute left-0 top-full pt-1.5">
                <div className="w-72 rounded-xl border border-[var(--border-strong)] bg-white p-2 shadow-[0_12px_32px_-12px_rgba(20,25,24,0.18)]">
                  <Link
                    href="/features"
                    onClick={() => setOpenMenu(null)}
                    className="mb-1 flex items-center justify-between rounded-lg bg-[var(--background)] px-3 py-2 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--muted)]"
                  >
                    <span>All Platform Modules</span>
                    <span>View catalogue</span>
                  </Link>
                  {FEATURE_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpenMenu(null)}
                      className="block rounded-lg px-3 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--muted)]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div
            className="relative"
            onMouseEnter={() => setOpenMenu("solutions")}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              aria-expanded={openMenu === "solutions"}
              onClick={() => setOpenMenu(openMenu === "solutions" ? null : "solutions")}
              className="inline-flex h-9 items-center gap-1 rounded-md px-3 hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
            >
              Solutions <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>
            {openMenu === "solutions" && (
              <div className="absolute left-0 top-full pt-1.5">
                <div className="w-60 rounded-xl border border-[var(--border-strong)] bg-white p-2 shadow-[0_12px_32px_-12px_rgba(20,25,24,0.18)]">
                  <Link
                    href="/solutions"
                    onClick={() => setOpenMenu(null)}
                    className="mb-1 block rounded-lg bg-[var(--background)] px-3 py-2 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--muted)]"
                  >
                    Compare School vs College Mode
                  </Link>
                  {SOLUTION_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpenMenu(null)}
                      className="block rounded-lg px-3 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--muted)]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link href="/demo" className="inline-flex h-9 items-center rounded-md px-3 hover:bg-[var(--muted)] hover:text-[var(--foreground)]">
            Interactive Demo
          </Link>
          <Link href="/pricing" className="inline-flex h-9 items-center rounded-md px-3 hover:bg-[var(--muted)] hover:text-[var(--foreground)]">
            Pricing
          </Link>

          <div
            className="relative"
            onMouseEnter={() => setOpenMenu("resources")}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              aria-expanded={openMenu === "resources"}
              onClick={() => setOpenMenu(openMenu === "resources" ? null : "resources")}
              className="inline-flex h-9 items-center gap-1 rounded-md px-3 hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
            >
              Resources <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>
            {openMenu === "resources" && (
              <div className="absolute left-0 top-full pt-1.5">
                <div className="w-64 rounded-xl border border-[var(--border-strong)] bg-white p-2 shadow-[0_12px_32px_-12px_rgba(20,25,24,0.18)]">
                  {RESOURCE_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpenMenu(null)}
                      className="block rounded-lg px-3 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--muted)]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </nav>

        <div className="flex items-center gap-2">
          <div
            className="relative hidden md:block"
            onMouseEnter={() => setOpenMenu("login")}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              aria-expanded={openMenu === "login"}
              onClick={() => setOpenMenu(openMenu === "login" ? null : "login")}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3.5 text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--muted)]"
            >
              Sign in <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>
            {openMenu === "login" && (
              <div className="absolute right-0 top-full pt-1.5">
                <div className="w-68 rounded-xl border border-[var(--border-strong)] bg-white p-2 shadow-[0_12px_32px_-12px_rgba(20,25,24,0.18)]">
                  <Link
                    href="/app/login"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 text-sm hover:bg-[var(--muted)]"
                  >
                    <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
                    <div>
                      <div className="font-semibold">Institutional ERP</div>
                      <div className="text-xs text-[var(--muted-foreground)]">Student, Faculty, Office, Admin</div>
                    </div>
                  </Link>
                  <Link
                    href="/mobile/login"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 text-sm hover:bg-[var(--muted)]"
                  >
                    <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
                    <div>
                      <div className="font-semibold">Mobile Companion App</div>
                      <div className="text-xs text-[var(--muted-foreground)]">Live-Synced Campus Mobile View</div>
                    </div>
                  </Link>
                  <Link
                    href="/account/login"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 text-sm hover:bg-[var(--muted)]"
                  >
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div>
                      <div className="font-semibold">Customer Account</div>
                      <div className="text-xs text-[var(--muted-foreground)]">Requests, Proposals, Invoices</div>
                    </div>
                  </Link>
                  <Link
                    href="/seller/login"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 text-sm hover:bg-[var(--muted)]"
                  >
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                    <div>
                      <div className="font-semibold">Seller Control Console</div>
                      <div className="text-xs text-[var(--muted-foreground)]">Platform Operator Desk</div>
                    </div>
                  </Link>
                </div>
              </div>
            )}
          </div>

          <Link
            href="/request-demo"
            className="inline-flex h-9 items-center rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] sm:hidden"
          >
            Request Demo
          </Link>

          <Link
            href="/request-demo"
            className="hidden sm:inline-flex h-10 items-center rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors"
          >
            Request a Demo
          </Link>

          <button
            type="button"
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-site-menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-white text-[var(--foreground)] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-site-menu"
          className="max-h-[calc(100dvh-64px)] overflow-y-auto border-t border-[var(--border)] bg-white px-4 py-5 lg:hidden"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/request-demo"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-3 text-sm font-semibold text-white"
              >
                Request Demo
              </Link>
              <Link
                href="/demo"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--background)] px-3 text-sm font-semibold text-[var(--foreground)]"
              >
                Try Sandbox
              </Link>
            </div>

            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
              <div className="py-2">
                <button
                  type="button"
                  onClick={() => setMobileGroup(mobileGroup === "features" ? null : "features")}
                  className="flex min-h-[44px] w-full items-center justify-between text-left text-sm font-semibold"
                >
                  <span>Product Modules</span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${mobileGroup === "features" ? "rotate-180" : ""}`} />
                </button>
                {mobileGroup === "features" && (
                  <div className="grid grid-cols-1 gap-1 pb-2 pl-2 sm:grid-cols-2">
                    <Link href="/features" onClick={() => setMobileOpen(false)} className="rounded-md px-2 py-2 text-sm font-medium text-[var(--primary)]">
                      All Feature Modules
                    </Link>
                    {FEATURE_LINKS.map((item) => (
                      <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className="rounded-md px-2 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--muted)]">
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="py-2">
                <button
                  type="button"
                  onClick={() => setMobileGroup(mobileGroup === "solutions" ? null : "solutions")}
                  className="flex min-h-[44px] w-full items-center justify-between text-left text-sm font-semibold"
                >
                  <span>Solutions &amp; Pricing</span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${mobileGroup === "solutions" ? "rotate-180" : ""}`} />
                </button>
                {mobileGroup === "solutions" && (
                  <div className="grid grid-cols-1 gap-1 pb-2 pl-2 sm:grid-cols-2">
                    <Link href="/solutions" onClick={() => setMobileOpen(false)} className="rounded-md px-2 py-2 text-sm font-medium text-[var(--primary)]">
                      Compare School vs College
                    </Link>
                    <Link href="/pricing" onClick={() => setMobileOpen(false)} className="rounded-md px-2 py-2 text-sm font-medium">
                      Plans &amp; ROI Calculator
                    </Link>
                    {SOLUTION_LINKS.map((item) => (
                      <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className="rounded-md px-2 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--muted)]">
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="py-2">
                <button
                  type="button"
                  onClick={() => setMobileGroup(mobileGroup === "resources" ? null : "resources")}
                  className="flex min-h-[44px] w-full items-center justify-between text-left text-sm font-semibold"
                >
                  <span>Deployment, Security &amp; Guides</span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${mobileGroup === "resources" ? "rotate-180" : ""}`} />
                </button>
                {mobileGroup === "resources" && (
                  <div className="grid grid-cols-1 gap-1 pb-2 pl-2 sm:grid-cols-2">
                    {RESOURCE_LINKS.map((item) => (
                      <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className="rounded-md px-2 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--muted)]">
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Portal Sign-In
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Link href="/app/login" onClick={() => setMobileOpen(false)} className="flex min-h-[44px] items-center rounded-lg border border-[var(--border)] px-3 text-sm font-medium text-[var(--primary)]">
                  Institutional ERP
                </Link>
                <Link href="/mobile/login" onClick={() => setMobileOpen(false)} className="flex min-h-[44px] items-center rounded-lg border border-[var(--border)] px-3 text-sm font-medium text-[var(--primary)]">
                  Mobile Companion App
                </Link>
                <Link href="/account/login" onClick={() => setMobileOpen(false)} className="flex min-h-[44px] items-center rounded-lg border border-[var(--border)] px-3 text-sm font-medium">
                  Customer Account
                </Link>
                <Link href="/seller/login" onClick={() => setMobileOpen(false)} className="flex min-h-[44px] items-center rounded-lg border border-[var(--border)] px-3 text-sm font-medium">
                  Seller Console
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--surface-dark-border)] bg-[var(--surface-dark)] text-[var(--surface-dark-fg)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-5 lg:gap-10">
          <div className="col-span-2">
            <div className="flex items-center gap-2.5">
              <CampusFlowMark className="h-9 w-9" />
              <div>
                <span className="font-display block text-lg font-semibold leading-none">CampusFlow</span>
                <span className="mt-1 block text-xs text-slate-400">Institutional Operating System</span>
              </div>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
              Role-scoped campus software combining interactive pre-purchase sandbox evaluation, controlled
              institutional licensing, no-code Admin Studio setup, and eight operational workspaces.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/request-demo"
                className="inline-flex min-h-[42px] items-center rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Request Institutional Access
              </Link>
              <Link
                href="/demo"
                className="inline-flex min-h-[42px] items-center rounded-lg border border-slate-700 px-4 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                Open Sandbox
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Platform</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
              <li><Link href="/features" className="hover:text-white">Feature Modules</Link></li>
              <li><Link href="/solutions" className="hover:text-white">School &amp; College Modes</Link></li>
              <li><Link href="/demo" className="hover:text-white">Interactive Demo</Link></li>
              <li><Link href="/pricing" className="hover:text-white">Pricing &amp; ROI</Link></li>
              <li><Link href="/deployment" className="hover:text-white">Cloud &amp; Self-Hosted</Link></li>
              <li><Link href="/integrations" className="hover:text-white">Integrations</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Company</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
              <li><Link href="/security" className="hover:text-white">Security Architecture</Link></li>
              <li><Link href="/customers" className="hover:text-white">Case Scenarios</Link></li>
              <li><Link href="/about" className="hover:text-white">About CampusFlow</Link></li>
              <li><Link href="/help" className="hover:text-white">Documentation</Link></li>
              <li><Link href="/blog" className="hover:text-white">Notes &amp; Roadmap</Link></li>
              <li><Link href="/partners" className="hover:text-white">Partner Program</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact Sales</Link></li>
            </ul>
          </div>

          <div className="col-span-2 md:col-span-1">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Access &amp; Legal</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
              <li><Link href="/downloads" className="hover:text-white">Download Apps (.exe / .apk)</Link></li>
              <li><Link href="/mobile/login" className="hover:text-white">Mobile Companion</Link></li>
              <li><Link href="/app/login" className="hover:text-white">Institutional ERP</Link></li>
              <li><Link href="/account/login" className="hover:text-white">Customer Portal</Link></li>
              <li><Link href="/seller/login" className="hover:text-white">Seller Console</Link></li>
              <li><Link href="/legal/terms" className="hover:text-white">Terms of Service</Link></li>
              <li><Link href="/legal/privacy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/legal/license" className="hover:text-white">License &amp; DPA</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <div>&copy; 2026 CampusFlow OS.</div>
          <div className="flex flex-wrap gap-4">
            <Link href="/external/greenwood-school" className="hover:text-white">Sample Public School Site</Link>
            <Link href="/external/aurelia-tech" className="hover:text-white">Sample Public College Site</Link>
            <Link href="/legal" className="hover:text-white">Legal Directory</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
