import { toNextJsHandler } from "better-auth/next-js";
import { ensureSeeded } from "@/db/ensure-seeded";
import { auth } from "@/lib/auth";

const handler = toNextJsHandler(auth);

export async function GET(request: Request) {
  await ensureSeeded();
  return handler.GET(request);
}

export async function POST(request: Request) {
  await ensureSeeded();
  return handler.POST(request);
}
