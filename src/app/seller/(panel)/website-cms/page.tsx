import React from "react";
import { redirect } from "next/navigation";
import { CmsHeroEditor } from "@/components/seller/SellerInteractiveWidgets";
import { getSellerPanelData } from "@/lib/commercial/seller-queries";

export default async function SellerWebsiteCmsPage() {
  const data = await getSellerPanelData();
  if (!data) redirect("/seller/login");

  let announcement = "Release v2.4.0 — School & College Dual-Mode + No-Code Setup Studio Live";
  try {
    const parsed = JSON.parse(data.heroBlock?.payload_json || "{}") as { announcement?: string };
    if (parsed.announcement) announcement = parsed.announcement;
  } catch {
    // ignore
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Website CMS Management</h2>
        <p className="text-xs text-[var(--muted-foreground)]">
          Edit public marketing copy without redeploying code. Changes immediately update the public homepage (`/`).
        </p>
      </div>
      <CmsHeroEditor
        initialTitle={data.heroBlock?.title || "One Platform. Complete Institutional Control."}
        initialSubtitle={data.heroBlock?.subtitle || ""}
        initialAnnouncement={announcement}
      />
    </div>
  );
}
