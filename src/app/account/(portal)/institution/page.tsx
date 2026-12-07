import React from "react";
import { redirect } from "next/navigation";
import { PanelCard, StatusBadge } from "@/components/ui/primitives";
import { getCustomerPortalData } from "@/lib/commercial/customer-queries";

export default async function CustomerInstitutionPage() {
  const data = await getCustomerPortalData();
  if (!data) redirect("/account/login");

  const req = data.requests[0];
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">My Institution Profile</h2>
      {!req ? (
        <PanelCard>No institution request attached yet.</PanelCard>
      ) : (
        <PanelCard className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-semibold">{req.institution_name}</h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                {req.city}, {req.state} • {req.institution_type.replaceAll("_", " ")}
              </p>
            </div>
            <StatusBadge tone="primary">{req.deployment_preference}</StatusBadge>
          </div>
          <div className="grid gap-4 border-t border-[var(--border)] pt-4 text-sm sm:grid-cols-2">
            <div><span className="text-xs text-[var(--muted-foreground)] block">Contact Person</span>{req.contact_person}</div>
            <div><span className="text-xs text-[var(--muted-foreground)] block">Official Email</span>{req.official_email}</div>
            <div><span className="text-xs text-[var(--muted-foreground)] block">Phone</span>{req.contact_number}</div>
            <div><span className="text-xs text-[var(--muted-foreground)] block">Student / Staff Capacity</span>{req.student_range} students • {req.staff_range} staff</div>
            <div className="sm:col-span-2">
              <span className="text-xs text-[var(--muted-foreground)] block">Requested Modules</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(JSON.parse(req.required_modules_json || "[]") as string[]).map((m) => (
                  <StatusBadge key={m}>{m}</StatusBadge>
                ))}
              </div>
            </div>
            {req.additional_requirements && (
              <div className="sm:col-span-2">
                <span className="text-xs text-[var(--muted-foreground)] block">Submitted Requirements</span>
                <p className="mt-1 text-xs text-[var(--foreground)]">{req.additional_requirements}</p>
              </div>
            )}
          </div>
        </PanelCard>
      )}
    </div>
  );
}
