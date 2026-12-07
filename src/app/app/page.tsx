import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getErpContext } from "@/lib/auth-helpers";
import { resolvePortalHomePath } from "@/lib/rbac";

async function ErpRedirector(): Promise<React.ReactNode> {
  const ctx = await getErpContext();
  if (!ctx) return redirect("/app/login");
  return redirect(resolvePortalHomePath(ctx.membership.portal_role));
}

export default function ErpRootPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--muted-foreground)]">Routing to your portal...</div>}>
      <ErpRedirector />
    </Suspense>
  );
}
