import { NextResponse } from "next/server";
import { z } from "zod";
import { execute, getDb, nowIso, uid } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";

const leadSchema = z.object({
  sourceType: z.enum(["CONTACT", "PARTNER"]),
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().max(30).optional().default(""),
  organization: z.string().max(160).optional().default(""),
  inquiryType: z.string().min(2).max(80),
  message: z.string().min(5).max(2000),
});

export async function POST(request: Request) {
  await ensureSeeded();
  const body = await request.json().catch(() => null);
  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid inquiry submission." }, { status: 400 });
  }

  const db = getDb();
  const id = uid("lead");
  const d = parsed.data;
  execute(
    db,
    `INSERT INTO sales_leads (id, source_type, name, email, phone, organization, inquiry_type, message, status, notes, created_at)
     VALUES (?,?,?,?,?,?,?,?,'NEW','',?)`,
    [id, d.sourceType, d.name, d.email, d.phone, d.organization, d.inquiryType, d.message, nowIso()],
  );

  return NextResponse.json({ id, status: "NEW" }, { status: 201 });
}
