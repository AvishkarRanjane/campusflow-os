import { NextResponse } from "next/server";
import { getErpContext } from "@/lib/auth-helpers";
import { loadMobileState } from "@/lib/erp/mobile-queries";

export async function GET(request: Request) {
  const ctx = await getErpContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const childId = searchParams.get("childId") || undefined;

  const state = loadMobileState(ctx, childId);
  return NextResponse.json(state, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
