"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  HelpCircle,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { StatusBadge } from "@/components/ui/primitives";

export interface ShellNavItem {
  href: string;
  label: string;
  badge?: string;
}

export interface ShellSearchItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

export function PortalShell({
  portalTitle,
  portalSubtitle,
  brandName = "CampusFlow OS",
  brandColor = "#0F4C5C",
  logoText = "CF",
  logoDataUrl = "",
  institutionMeta = "",
  mustChangePassword = false,
  loginId = null,
  modeBadge,
  userName,
  userRoleLabel,
  navItems,
  searchItems = [],
  notifications = [],
  statusFooterText = "Connected • Local SQLite / PostgreSQL Ready",
  licenseStatusLabel = "Active License",
  helpHref = "/help",
  loginRedirect = "/app/login",
  headerExtra,
  children,
}: {
  portalTitle: string;
  portalSubtitle: string;
  brandName?: string;
  brandColor?: string;
  logoText?: string;
  logoDataUrl?: string;
  institutionMeta?: string;
  mustChangePassword?: boolean;
  loginId?: string | null;
  modeBadge?: string;
  userName: string;
  userRoleLabel: string;
  navItems: ShellNavItem[];
  searchItems?: ShellSearchItem[];
  notifications?: Array<{ id: string; title: string; time: string }>;
  statusFooterText?: string;
  licenseStatusLabel?: string;
  helpHref?: string;
  loginRedirect?: string;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [pwdOpen, setPwdOpen] = useState(false);
  const [curPwd, setCurPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [pwdMsg, setPwdMsg] = useState("");
  const [pwdErr, setPwdErr] = useState("");
  const [pwdDismissed, setPwdDismissed] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filteredSearch = searchItems.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q);
  });

  const handleSignOut = async () => {
    await authClient.signOut();
    router.push(loginRedirect);
    router.refresh();
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdErr("");
    setPwdMsg("");
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: curPwd, newPassword: newPwd }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setPwdErr(json.error || "Unable to update password.");
      return;
    }
    setPwdMsg("Password updated securely.");
    setCurPwd("");
    setNewPwd("");
    setPwdDismissed(true);
    router.refresh();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex h-16 items-center gap-2.5 border-b border-[var(--border)] px-4">
          {logoDataUrl ? (
            <Image
              unoptimized
              src={logoDataUrl}
              alt={brandName}
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-lg border border-[var(--border)] bg-white object-cover"
            />
          ) : (
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
              style={{ backgroundColor: brandColor }}
            >
              {logoText || "CF"}
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-[var(--foreground)]">{brandName}</div>
            <div className="truncate text-[11px] text-[var(--muted-foreground)]">{institutionMeta || portalTitle}</div>
          </div>
        </div>

        <nav className="space-y-1 p-3">
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/account/dashboard" &&
                item.href !== "/seller/dashboard" &&
                item.href !== "/app/student" &&
                item.href !== "/app/parent" &&
                item.href !== "/app/faculty" &&
                item.href !== "/app/leadership" &&
                item.href !== "/app/office" &&
                item.href !== "/app/management" &&
                item.href !== "/app/institution-admin" &&
                item.href !== "/app/hr" &&
                pathname.startsWith(item.href + "/"));
            return (
              <Link
                key={item.href + item.label}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "text-white"
                    : "text-[#374151] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
                style={active ? { backgroundColor: brandColor } : undefined}
              >
                <span className="truncate">{item.label}</span>
                {item.badge && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      active ? "bg-white/20 text-white" : "bg-[var(--muted)] text-[var(--muted-foreground)]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[var(--border)] p-3 text-xs">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-2.5">
          <div className="font-semibold text-[var(--foreground)] truncate">{userName}</div>
          <div className="mt-0.5 text-[11px] text-[var(--muted-foreground)] truncate">{userRoleLabel}</div>
          {loginId && (
            <div className="mt-0.5 font-mono text-[10px] text-[var(--muted-foreground)] truncate">
              ID: {loginId}
            </div>
          )}
          <div className="mt-2 flex gap-1.5">
            <button
              type="button"
              onClick={() => setPwdOpen((v) => !v)}
              className="inline-flex flex-1 items-center justify-center rounded-md border border-[var(--border)] bg-white py-1.5 text-[11px] font-medium hover:bg-[var(--muted)]"
            >
              Password
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-[var(--border)] bg-white py-1.5 text-[11px] font-medium hover:bg-[var(--muted)]"
            >
              <LogOut className="h-3 w-3" /> Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border)] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 border-r border-[var(--border)] bg-white shadow-xl">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close sidebar"
            className="flex-1 bg-black/30"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--border)] bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-semibold sm:text-base">{portalTitle}</h1>
                {modeBadge && <StatusBadge tone="primary">{modeBadge}</StatusBadge>}
              </div>
              <p className="hidden truncate text-xs text-[var(--muted-foreground)] sm:block">{portalSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {headerExtra}

            <button
              type="button"
              onClick={() => setSearchOpen((p) => !p)}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden rounded border border-[var(--border)] bg-white px-1 text-[10px] sm:inline">Ctrl K</kbd>
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setNotifOpen((p) => !p)}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-white hover:bg-[var(--muted)]"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--accent)]" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-[var(--border)] bg-white p-3 shadow-lg">
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-2 text-xs font-semibold">
                    <span>Notification Centre</span>
                    <button type="button" onClick={() => setNotifOpen(false)}>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 max-h-64 space-y-2 overflow-y-auto text-xs">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-[var(--muted-foreground)]">No unread alerts.</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-2.5">
                          <div className="font-medium">{n.title}</div>
                          <div className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">{n.time}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Global Search Bar Dropdown */}
        {searchOpen && (
          <div className="border-b border-[var(--border)] bg-white px-4 py-3 sm:px-6">
            <div className="mx-auto max-w-2xl">
              <div className="flex items-center gap-2 rounded-lg border border-[var(--primary)] bg-[var(--background)] px-3 py-2">
                <Search className="h-4 w-4 text-[var(--primary)]" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search permitted pages, workflows, or records..."
                  className="w-full bg-transparent text-sm outline-none"
                />
                <button type="button" onClick={() => setSearchOpen(false)} className="text-xs text-[var(--muted-foreground)]">
                  Close
                </button>
              </div>
              <div className="mt-2 grid gap-1 sm:grid-cols-2">
                {filteredSearch.slice(0, 6).map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setSearchOpen(false)}
                    className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs hover:bg-[var(--muted)]"
                  >
                    <div className="font-semibold">{item.title}</div>
                    <div className="text-[var(--muted-foreground)]">{item.subtitle}</div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Main Page Content */}
        <main className="flex-1 space-y-4 p-4 sm:p-6">
          {((mustChangePassword && !pwdDismissed) || pwdOpen || pwdMsg) && (
            <div className="rounded-xl border border-[#F59E0B] bg-[#FFFBEB] p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-[#92400E]">
                    {pwdMsg || "First-Time Security Reminder: Please change your temporary initial password."}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPwdOpen((v) => !v)}
                  className="rounded-md bg-[#92400E] px-2.5 py-1 text-[11px] font-semibold text-white"
                >
                  {pwdOpen ? "Close" : "Change Password"}
                </button>
              </div>
              {pwdOpen && (
                <form onSubmit={handlePasswordChange} className="mt-3 grid gap-2 sm:grid-cols-3">
                  <input
                    required
                    type="password"
                    value={curPwd}
                    onChange={(e) => setCurPwd(e.target.value)}
                    placeholder="Current temporary password"
                    className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    required
                    minLength={8}
                    type="password"
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    placeholder="New password (min 8 chars)"
                    className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Save New Password
                  </button>
                  {pwdErr && <div className="sm:col-span-3 text-[#B91C1C] font-medium">{pwdErr}</div>}
                </form>
              )}
            </div>
          )}
          {children}
        </main>

        {/* Status Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-white px-4 py-2.5 text-[11px] text-[var(--muted-foreground)] sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" /> {statusFooterText}
            </span>
            <span>• {licenseStatusLabel}</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href={helpHref} className="inline-flex items-center gap-1 hover:text-[var(--foreground)]">
              <HelpCircle className="h-3.5 w-3.5" /> Help &amp; Support
            </Link>
            <span className="font-mono">CampusFlow OS v2.4.0</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
