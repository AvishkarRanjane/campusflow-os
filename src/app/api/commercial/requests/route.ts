import { NextResponse } from "next/server";
import { z } from "zod";
import { execute, getDb, nowIso, queryOne, uid } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";
import { getCurrentSession } from "@/lib/auth";
import { formatRequestCode } from "@/lib/pricing/roi";
import { logAudit } from "@/lib/security/audit";

const requestSchema = z.object({
  institutionName: z.string().min(2).max(160),
  institutionType: z.enum(["SCHOOL", "JUNIOR_COLLEGE", "DEGREE_COLLEGE", "ENGINEERING_COLLEGE", "COACHING_OTHER"]),
  contactPerson: z.string().min(2).max(120),
  officialEmail: z.string().email(),
  contactNumber: z.string().min(7).max(30),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
  studentRange: z.string().min(1).max(40),
  staffRange: z.string().min(1).max(40),
  currentSystem: z.string().min(1).max(80),
  requiredModules: z.array(z.string()).min(1),
  deploymentPreference: z.enum(["CLOUD", "SELF_HOSTED", "HYBRID", "NEED_GUIDANCE"]),
  additionalRequirements: z.string().max(1500).optional().default(""),
  preferredPlan: z.string().optional().default("professional"),
});

export async function POST(request: Request) {
  await ensureSeeded();
  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please complete all required institution fields.", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const db = getDb();
  const session = await getCurrentSession();
  const countRow = queryOne<{ cnt: number }>(db, `SELECT COUNT(*) AS cnt FROM institution_requests`);
  const nextNum = (countRow?.cnt ?? 0) + 1;
  const requestCode = formatRequestCode(nextNum, 2026);
  const id = uid("req");
  const now = nowIso();
  const d = parsed.data;

  // Match an existing customer account by email if signed-out visitor uses same email
  const matchedUser = session?.user?.id
    ? { id: session.user.id }
    : queryOne<{ id: string }>(db, `SELECT id FROM "user" WHERE lower(email) = lower(?)`, [d.officialEmail]);

  execute(
    db,
    `INSERT INTO institution_requests (
      id, request_code, applicant_user_id, institution_name, institution_type,
      contact_person, official_email, contact_number, city, state,
      student_range, staff_range, current_system, required_modules_json,
      deployment_preference, additional_requirements, status, assigned_manager,
      internal_notes, info_prompt, applicant_reply, created_at, updated_at
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'NEW', 'Ananya Sharma', ?, '', '', ?, ?)`,
    [
      id,
      requestCode,
      matchedUser?.id ?? null,
      d.institutionName,
      d.institutionType,
      d.contactPerson,
      d.officialEmail,
      d.contactNumber,
      d.city,
      d.state,
      d.studentRange,
      d.staffRange,
      d.currentSystem,
      JSON.stringify(d.requiredModules),
      d.deploymentPreference,
      d.additionalRequirements,
      `Preferred plan from website: ${d.preferredPlan}`,
      now,
      now,
    ],
  );

  logAudit(db, {
    actorUserId: matchedUser?.id ?? "public_visitor",
    actorRole: "PROSPECT",
    action: "INSTITUTION_REQUEST_SUBMITTED",
    targetType: "InstitutionRequest",
    targetId: requestCode,
    details: { institutionName: d.institutionName, deploymentPreference: d.deploymentPreference },
  });

  return NextResponse.json({ id, requestCode, status: "NEW" }, { status: 201 });
}
