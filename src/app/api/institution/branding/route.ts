import { NextResponse } from "next/server";
import { getDb, queryOne } from "@/db/client";
import { ensureSeeded } from "@/db/ensure-seeded";

export async function GET(request: Request) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug")?.trim() || "";
  const id = searchParams.get("id")?.trim() || "";

  if (!slug && !id) {
    return NextResponse.json({ institution: null });
  }

  const db = getDb();
  const row = queryOne<{
    id: string;
    slug: string;
    name: string;
    short_code: string;
    institution_code: string;
    institution_type: string;
    academic_mode: string;
    logo_text: string;
    logo_data_url: string;
    primary_color: string;
    accent_color: string;
    city: string;
    state: string;
    address: string;
    website: string;
    principal_name: string;
    academic_year: string;
  }>(
    db,
    `SELECT id, slug, name, short_code, institution_code, institution_type, academic_mode,
            logo_text, logo_data_url, primary_color, accent_color, city, state, address,
            website, principal_name, academic_year
     FROM institutions
     WHERE (slug = ? OR id = ?) AND status != 'SUSPENDED'
     LIMIT 1`,
    [slug, id],
  );

  return NextResponse.json({ institution: row ?? null });
}
