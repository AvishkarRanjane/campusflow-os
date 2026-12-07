import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getErpContext } from "@/lib/auth-helpers";
import { loadMobileState } from "@/lib/erp/mobile-queries";
import { MobileAppClient } from "@/components/mobile/MobileAppClient";

async function MobileAppContent() {
  const ctx = await getErpContext();
  if (!ctx) {
    redirect("/mobile/login");
  }
  const initialState = loadMobileState(ctx);
  return <MobileAppClient key={`${initialState.user.id}:${initialState.branding.institutionId}`} initialState={initialState} />;
}

export default function MobileAppPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAFAF7] p-6 text-sm text-[var(--muted-foreground)]">
          Loading CampusFlow Mobile...
        </div>
      }
    >
      <MobileAppContent />
    </Suspense>
  );
}
