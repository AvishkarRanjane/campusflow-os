import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Clock } from "lucide-react";
import { InlineCallout, KpiTile, PanelCard, StatusBadge } from "@/components/ui/primitives";
import { LinkRequestForm } from "@/components/account/CustomerInteractivePanels";
import { getCustomerPortalData } from "@/lib/commercial/customer-queries";

export default async function CustomerDashboardPage() {
  const data = await getCustomerPortalData();
  if (!data) redirect("/account/login");

  const req = data.requests[0];
  const prop = data.proposals[0];
  const agr = data.agreements[0];
  const paidInv = data.invoices.find((i) => i.status === "PAID");

  const stages = [
    { label: "Request Submitted", done: Boolean(req) },
    { label: "Seller Evaluation & Approval", done: req?.status === "APPROVED" },
    { label: "Proposal Approved", done: prop?.status === "APPROVED" },
    { label: "Agreement Signed", done: agr?.status === "ACCEPTED" },
    { label: "Payment Confirmed", done: Boolean(paidInv) },
    { label: "Environment Provisioned", done: Boolean(data.provisionedInst) },
    { label: "Go-Live Ready", done: Boolean(data.onboardingSteps.length > 0 && data.onboardingSteps.every((s) => s.completed === 1)) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Application &amp; Onboarding Tracker</h2>
          <p className="text-xs text-[var(--muted-foreground)]">
            Live status across evaluation, commercial approval, billing, and campus deployment.
          </p>
        </div>
        <LinkRequestForm />
      </div>

      {!req ? (
        <InlineCallout
          tone="info"
          title="No Request Linked Yet"
          message="Submit an institutional access request on /request-demo or link an existing Request ID above."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiTile label="Active Request ID" value={req.request_code} hint={req.institution_name} />
            <KpiTile label="Evaluation Stage" value={req.status.replaceAll("_", " ")} hint={`Assigned: ${req.assigned_manager}`} tone="primary" />
            <KpiTile label="Deployment Mode" value={req.deployment_preference} hint={req.student_range + " students"} />
            <KpiTile
              label="ERP Environment"
              value={data.provisionedInst ? data.provisionedInst.status : "Pending Provisioning"}
              hint={data.provisionedInst ? data.provisionedInst.custom_domain : "Unlocks after payment & approval"}
            />
          </div>

          <PanelCard className="p-6">
            <h3 className="text-base font-semibold">Deployment Progress Tracker</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
              {stages.map((st, idx) => (
                <div
                  key={st.label}
                  className={`rounded-xl border p-3 text-xs ${
                    st.done
                      ? "border-[#15803D]/30 bg-[#15803D]/5 text-[#15803D]"
                      : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)]"
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span>0{idx + 1}</span>
                    {st.done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                  </div>
                  <div className="mt-2 font-semibold text-[var(--foreground)]">{st.label}</div>
                </div>
              ))}
            </div>
          </PanelCard>

          <div className="grid gap-5 lg:grid-cols-2">
            <PanelCard className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">Next Action Required</h3>
                <StatusBadge tone="accent">Customer Workflow</StatusBadge>
              </div>
              {prop && prop.status === "SENT" ? (
                <div className="space-y-2 text-sm">
                  <p className="text-[var(--muted-foreground)]">
                    Proposal <span className="font-mono font-semibold">{prop.proposal_code}</span> (₹{prop.total_amount.toLocaleString("en-IN")} incl. GST) is ready for your approval.
                  </p>
                  <Link href="/account/proposals" className="inline-block rounded-lg bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white">
                    Review &amp; Approve Proposal →
                  </Link>
                </div>
              ) : data.provisionedInst ? (
                <div className="space-y-2 text-sm">
                  <p className="text-[var(--muted-foreground)]">
                    Your institution environment is live! Launch your ERP Admin Studio to complete campus configuration.
                  </p>
                  <Link href="/app/login" className="inline-block rounded-lg bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white">
                    Open ERP Login →
                  </Link>
                </div>
              ) : (
                <p className="text-sm text-[var(--muted-foreground)]">
                  Track proposal, agreement, and invoice milestones in the left navigation.
                </p>
              )}
            </PanelCard>

            <PanelCard className="space-y-3">
              <h3 className="text-base font-semibold">Assigned Sales &amp; Onboarding Contact</h3>
              <div className="text-sm">
                <div className="font-medium">{req.assigned_manager}</div>
                <div className="text-xs text-[var(--muted-foreground)]">CampusFlow Institutional Success Desk • sales@campusflow.in</div>
              </div>
              <Link href="/account/support" className="inline-block text-xs font-semibold text-[var(--primary)] hover:underline">
                Open a Support Ticket →
              </Link>
            </PanelCard>
          </div>
        </>
      )}
    </div>
  );
}
