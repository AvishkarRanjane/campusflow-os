import React, { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getDb, queryAll, queryOne } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";
import { getModeVocabulary } from "@/lib/academic-mode";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { ExternalAdmissionAndVisitorClient } from "@/components/erp/ExternalPortalClient";

async function ExternalPortalBody({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  await ensureSeeded();
  const db = getDb();

  const inst = queryOne<{
    id: string; slug: string; name: string; short_code: string; academic_mode: string;
    primary_color: string; city: string; state: string; contact_email: string; contact_phone: string; config_json: string;
  }>(db, `SELECT * FROM institutions WHERE slug = ?`, [slug]);
  if (!inst) notFound();

  const vocab = getModeVocabulary(inst.academic_mode);
  const units = queryAll<{ name: string; department_name: string }>(
    db, `SELECT name, department_name FROM academic_units WHERE institution_id = ? ORDER BY sort_order ASC`, [inst.id],
  );
  const publicFaculty = queryAll<{ name: string; department_name: string; designation: string }>(
    db,
    `SELECT u.name, m.department_name, m.designation
     FROM institution_memberships m JOIN "user" u ON u.id = m.user_id
     WHERE m.institution_id = ? AND m.portal_role IN ('TEACHER','HOD','PRINCIPAL')`,
    [inst.id],
  );
  const notices = queryAll<{ id: string; title: string; body: string; category: string }>(
    db, `SELECT id, title, body, category FROM notices WHERE institution_id = ? AND audience = 'ALL' AND status = 'APPROVED'`, [inst.id],
  );

  let tagline = "";
  try {
    tagline = String((JSON.parse(inst.config_json || "{}") as { tagline?: string }).tagline || "");
  } catch {
    tagline = "";
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header className="border-b border-[var(--border)] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold text-white" style={{ backgroundColor: inst.primary_color }}>
              {inst.short_code}
            </div>
            <div>
              <div className="text-sm font-semibold">{inst.name}</div>
              <div className="text-[11px] text-[var(--muted-foreground)]">{inst.city}, {inst.state} • {vocab.modeLabel}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/app/login" className="rounded-lg bg-[var(--primary)] px-3.5 py-2 font-medium text-white">ERP Login</Link>
            <Link href="/" className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]">CampusFlow Home</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-10">
        <div className="space-y-2">
          <StatusBadge tone="primary">Portal 08 — External &amp; Public Microsite</StatusBadge>
          <h1 className="font-display text-4xl tracking-tight">{inst.name}</h1>
          <p className="text-sm text-[var(--muted-foreground)]">{tagline} • {inst.contact_email} • {inst.contact_phone}</p>
        </div>

        <ExternalAdmissionAndVisitorClient institutionId={inst.id} units={units.map((u) => u.name)} />

        <div className="grid gap-6 md:grid-cols-3">
          <PanelCard className="space-y-2">
            <h3 className="text-sm font-semibold">Offered {vocab.unitPlural}</h3>
            {units.map((u) => (
              <div key={u.name} className="text-xs"><span className="font-medium">{u.name}</span> — {u.department_name}</div>
            ))}
          </PanelCard>
          <PanelCard className="space-y-2">
            <h3 className="text-sm font-semibold">Public Faculty Directory</h3>
            {publicFaculty.map((f, i) => (
              <div key={i} className="text-xs"><span className="font-medium">{f.name}</span> ({f.designation} • {f.department_name})</div>
            ))}
          </PanelCard>
          <PanelCard className="space-y-2">
            <h3 className="text-sm font-semibold">Alumni &amp; Placement Partners</h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              Verified alumni mentorship, internship drives, and limited external partner document exchange stay isolated from internal student records.
            </p>
            {notices.map((n) => (
              <div key={n.id} className="border-t border-[var(--border)] pt-2 text-xs">
                <div className="font-semibold">{n.title}</div>
              </div>
            ))}
          </PanelCard>
        </div>
      </main>
    </div>
  );
}

export default function ExternalInstitutionPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading External Portal...</div>}>
      <ExternalPortalBody params={params} />
    </Suspense>
  );
}
