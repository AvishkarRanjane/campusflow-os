import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { ensureSeeded } from "@/db/ensure-seeded";
import { isDemoQuickLoginEnabled, resolveDemoPasswordForEmail } from "@/lib/demo-auth";

export async function POST(req: NextRequest) {
  if (!isDemoQuickLoginEnabled()) {
    return NextResponse.json(
      { error: "Demo quick sign-in is disabled in this environment." },
      { status: 403 },
    );
  }

  let body: { email?: string };
  try {
    body = (await req.json()) as { email?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = resolveDemoPasswordForEmail(email);
  if (!email || !password) {
    return NextResponse.json({ error: "Unknown demo account." }, { status: 404 });
  }

  await ensureSeeded();

  const authResponse = await auth.api.signInEmail({
    body: { email, password },
    headers: req.headers,
    asResponse: true,
  });

  if (!authResponse.ok) {
    return NextResponse.json({ error: "Unable to sign in demo session." }, { status: authResponse.status });
  }

  const response = NextResponse.json({ ok: true });
  const setCookie = authResponse.headers.get("set-cookie");
  if (setCookie) {
    response.headers.set("set-cookie", setCookie);
  }
  return response;
}
