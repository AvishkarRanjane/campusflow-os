import React from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb, queryAll } from "@/db/client";
import { getErpContext } from "@/lib/auth-helpers";
import { redactStudentSensitiveFields } from "@/lib/rbac";
import { InlineCallout, KpiTile, PanelCard, StatusBadge } from "@/components/ui/primitives";

export default async function InstitutionAdminOverviewPage() {
  const ctx = await getErpContext();
  if (!ctx) redirect("/app/login");

  const db = getDb();
  const instId = ctx.institution.id;
  const studentsRaw = queryAll<{
    id: string; admission_no: string; full_name: string; email: string; phone: string;
    roll_no: string; status: string; medical_notes: string; gov_id_masked: string;
  }>(db, `SELECT id, admission_no, full_name, email, phone, roll_no, status, medical_notes, gov_id_masked FROM students WHERE institution_id = ?`, [instId]);

  const students = studentsRaw.map((s) =>
    redactStudentSensitiveFields(s, ctx.membership, ctx.hasScopedSupportGrant),
  );
  const memberships = queryAll<{ id: string }>(db, `SELECT id FROM institution_memberships WHERE institution_id = ?`, [instId]);
  const logs = queryAll<{ id: string; action: string; actor_role: string; target_type: string; created_at: string }>(
    db,
    `SELECT id, action, actor_role, target_type, created_at FROM audit_logs WHERE institution_id = ? ORDER BY created_at DESC LIMIT 8`,
    [instId],
  );

  return (
    <div className="space-y-6">
      <div
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-white p-4"
        style={{ borderLeftWidth: "5px", borderLeftColor: ctx.institution.primary_color || "#0F4C5C" }}
      >
        <div className="flex items-center gap-3">
          {ctx.institution.logo_data_url ? (
            <Image
              unoptimized
              src={ctx.institution.logo_data_url}
              alt={ctx.institution.name}
              width={48}
              height={48}
              className="h-12 w-12 rounded-lg border border-[var(--border)] bg-white object-cover"
            />
          ) : (
            <div
              className="flex h-12 w-12 items-center justify-center rounded-lg text-sm font-bold text-white"
              style={{ backgroundColor: ctx.institution.primary_color || "#0F4C5C" }}
            >
              {ctx.institution.logo_text || "CF"}
            </div>
          )}
          <div>
            <h2 className="font-display text-lg font-bold">{ctx.institution.name}</h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              {ctx.institution.institution_code ? `${ctx.institution.institution_code} • ` : ""}
              {ctx.institution.principal_name ? `Principal: ${ctx.institution.principal_name} • ` : ""}
              AY {ctx.institution.academic_year || "2026-27"}
              {ctx.institution.address ? ` • ${ctx.institution.address}` : ""}
            </p>
          </div>
        </div>
        <div className="text-right font-mono text-[11px] text-[var(--muted-foreground)]">
          <div>Institution ID: {ctx.institution.id}</div>
          <div>Login ID: {ctx.loginId || ctx.userEmail}</div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Academic Mode" value={ctx.modeVocab.modeLabel} hint={ctx.institution.custom_domain} tone="primary" />
        <KpiTile label="Enrolled Students" value={students.length} hint={`${memberships.length} portal memberships`} />
        <KpiTile label="Enabled Modules" value={ctx.enabledModules.length} hint="Editable in Admin Studio" />
        <KpiTile label="Scoped PII Support" value={ctx.hasScopedSupportGrant ? "GRANTED" : "REDACTED"} hint="Medical/Aadhaar guard" tone={ctx.hasScopedSupportGrant ? "warning" : "success"} />
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/app/institution-admin/setup" className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white">
          Open 5-Minute Setup Wizard →
        </Link>
        <Link href="/app/institution-admin/studio" className="rounded-lg bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white">
          Open &ldquo;Edit Everything&rdquo; Studio →
        </Link>
        <Link href="/mobile" className="rounded-lg border border-[var(--border)] bg-white px-4 py-2 text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--muted)]">
          Open Mobile App View (/mobile) →
        </Link>
      </div>

      <InlineCallout
        tone={ctx.hasScopedSupportGrant ? "warning" : "info"}
        title="Security Boundary Verification (Medical & Aadhaar Protection)"
        message={
          ctx.hasScopedSupportGrant
            ? "An active Principal-authorized Scoped Support Grant is currently open for troubleshooting."
            : "Notice below that even as Institution Super Admin, student medical notes and government IDs stay automatically redacted until a Principal authorizes a time-limited Scoped Support Grant."
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <PanelCard>
          <h3 className="text-base font-semibold">Directory Snapshot (PII Guard Applied)</h3>
          <div className="mt-3 divide-y divide-[var(--border)] text-xs">
            {students.length === 0 ? (
              <p className="py-3 text-[var(--muted-foreground)]">
                Clean campus roster: 0 students added yet. Open Admin Studio to add students manually or via CSV import.
              </p>
            ) : (
              students.map((s) => (
                <div key={s.id} className="py-2.5">
                  <div className="flex justify-between font-semibold">
                    <span>{s.full_name} ({s.admission_no})</span>
                    <StatusBadge>{s.status}</StatusBadge>
                  </div>
                  <div className="mt-1 text-[var(--muted-foreground)]">
                    Medical: {s.medical_notes} • Gov ID: {s.gov_id_masked}
                  </div>
                </div>
              ))
            )}
          </div>
        </PanelCard>

        <PanelCard>
          <h3 className="text-base font-semibold">Recent Institutional Audit Trail</h3>
          <div className="mt-3 divide-y divide-[var(--border)] text-xs">
            {logs.map((l) => (
              <div key={l.id} className="flex justify-between py-2">
                <div>
                  <span className="font-mono font-semibold">{l.action}</span> ({l.actor_role})
                </div>
                <span className="font-mono text-[var(--muted-foreground)]">{l.created_at.slice(0, 16)}</span>
              </div>
            ))}
          </div>
        </PanelCard>
      </div>
    </div>
  );
}
