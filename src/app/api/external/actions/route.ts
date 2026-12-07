import { NextResponse } from "next/server";
import { z } from "zod";
import { execute, getDb, nowIso, queryOne, uid } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";

const externalSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("APPLY_ADMISSION"),
    institutionId: z.string(),
    applicantName: z.string().min(2),
    email: z.string().email(),
    phone: z.string().min(6),
    targetUnitName: z.string().min(2),
    previousSchool: z.string().min(2),
    meritScore: z.number().min(0).max(100),
  }),
  z.object({
    action: z.literal("REQUEST_VISITOR_PASS"),
    institutionId: z.string(),
    visitorName: z.string().min(2),
    phone: z.string().min(6),
    purpose: z.string().min(3),
    hostName: z.string().min(2),
    visitDate: z.string().min(4),
  }),
]);

export async function POST(request: Request) {
  await ensureSeeded();
  const body = await request.json().catch(() => null);
  const parsed = externalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid external portal submission." }, { status: 400 });
  }

  const db = getDb();
  const inst = queryOne<{ id: string; short_code: string }>(
    db,
    `SELECT id, short_code FROM institutions WHERE id = ?`,
    [parsed.data.institutionId],
  );
  if (!inst) return NextResponse.json({ error: "Institution not found." }, { status: 404 });

  const now = nowIso();
  if (parsed.data.action === "APPLY_ADMISSION") {
    const code = `${inst.short_code}-ADM-2026-${String(Math.floor(100 + Math.random() * 899))}`;
    execute(
      db,
      `INSERT INTO admissions (id, institution_id, application_code, applicant_name, email, phone, target_unit_name, previous_school, merit_score, documents_json, status, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,'["Online Form"]','SUBMITTED',?)`,
      [
        uid("adm"),
        inst.id,
        code,
        parsed.data.applicantName,
        parsed.data.email,
        parsed.data.phone,
        parsed.data.targetUnitName,
        parsed.data.previousSchool,
        parsed.data.meritScore,
        now,
      ],
    );
    return NextResponse.json({ ok: true, code }, { status: 201 });
  }

  const passCode = `QR-${inst.short_code}-${String(Math.floor(1000 + Math.random() * 8999))}`;
  execute(
    db,
    `INSERT INTO visitor_passes (id, institution_id, visitor_name, phone, purpose, host_name, pass_code, visit_date, status)
     VALUES (?,?,?,?,?,?,?,?,'APPROVED')`,
    [
      uid("vp"),
      inst.id,
      parsed.data.visitorName,
      parsed.data.phone,
      parsed.data.purpose,
      parsed.data.hostName,
      passCode,
      parsed.data.visitDate,
    ],
  );
  return NextResponse.json({ ok: true, passCode }, { status: 201 });
}
