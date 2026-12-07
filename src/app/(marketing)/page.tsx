import React, { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroPreviewStage } from "@/components/marketing/HeroPreviewStage";
import { PortalBoundaryShowcase } from "@/components/marketing/PortalBoundaryShowcase";
import { StudioModeShowcase } from "@/components/marketing/StudioModeShowcase";
import { StatusBadge } from "@/components/ui/primitives";
import { getMarketingCatalog } from "@/lib/cms/queries";

const OFFICE_DESKS = [
  {
    desk: "Admission Clerk",
    scope: "Online inquiries, document verification, and division assignment.",
  },
  {
    desk: "Accounts & Cashier",
    scope: "Fee schedules, concessions, GST receipts, and defaulter tracking.",
  },
  {
    desk: "Exam Clerk",
    scope: "Exam datesheets, hall tickets, seating plans, and CSV mark exports.",
  },
  {
    desk: "Registrar Desk",
    scope: "Bonafide, Leaving, and Transfer certificate generation with serial logs.",
  },
  {
    desk: "Superintendent",
    scope: "Facility notices, maintenance dispatch, and staff duty rosters.",
  },
  {
    desk: "Transport Manager",
    scope: "Bus routes, stops, driver directories, and pickup alert rosters.",
  },
  {
    desk: "Librarian",
    scope: "Book cataloging, borrower issue/return circulation, and overdue ledgers.",
  },
  {
    desk: "Inventory Clerk",
    scope: "Laboratory equipment, hostel stock, and campus asset assignments.",
  },
];

const DELIVERY_STEPS = [
  {
    step: "1. Interactive Evaluation",
    detail: "Test role workflows and School/College switching directly in the live browser sandbox without sign-up.",
  },
  {
    step: "2. Request & Review",
    detail: "Submit institution size and deployment fit to receive an official tracking ID (CF-REQ-YYYY-NNN) and quotation.",
  },
  {
    step: "3. Signed Licensing",
    detail: "Approve the proposal in the Customer Account Portal to unlock a Cloud URL or SHA-256 Self-Hosted package.",
  },
  {
    step: "4. 5-Minute Setup & Migration",
    detail: "Run the Setup Wizard, import verified student CSV rosters, and launch all eight institutional portals.",
  },
];

async function HomeDynamicContent() {
  const { hero, caseStudies } = await getMarketingCatalog();

  return (
    <>
      {/* 1. Split Hero on Warm Stone Ground */}
      <section className="border-b border-[var(--border)] bg-[var(--background)]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-6">
            <h1 className="font-display text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-[var(--foreground)] sm:text-5xl lg:text-[54px]">
              {hero?.title || "One Platform for Classrooms, Offices, Fees, and Campus Governance"}
            </h1>
            <p className="max-w-xl text-base leading-[1.65] text-[var(--muted-foreground)] sm:text-[17px]">
              {hero?.subtitle ||
                "Eight role-isolated workspaces, an automated attendance and fee engine, and a five-minute Admin Studio built for K-12 schools and degree colleges."}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/request-demo"
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-6 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors sm:w-auto"
              >
                Request a Demo <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/demo"
                className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg border border-[var(--border-strong)] bg-white px-6 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors sm:w-auto"
              >
                Explore Interactive Demo
              </Link>
            </div>
            <p className="pt-1 text-xs leading-relaxed text-[var(--muted-foreground)]">
              Supports K-12 Schools and Colleges from one codebase · Available as Managed Cloud, Self-Hosted Docker, or Hybrid.
            </p>
          </div>

          <div className="lg:col-span-6">
            <HeroPreviewStage />
          </div>
        </div>
      </section>

      {/* 2. Role Boundary Explorer */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-4xl">
              Role-specific interfaces over one shared data core
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted-foreground)] sm:text-base">
              Inspect how CampusFlow isolates student privacy, clerical duties, faculty marking, and principal sign-offs while keeping attendance and financial ledgers synchronized.
            </p>
          </div>
          <Link href="/features" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--primary)] hover:underline">
            Browse module specifications <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <PortalBoundaryShowcase />
      </section>

      {/* 3. Dark Workbench Band — Dual Mode & No-Code Admin Studio */}
      <StudioModeShowcase />

      {/* 4. Segmented Office Matrix + Commercial Delivery Sequence */}
      <section className="border-b border-[var(--border)] bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
          <div>
            <div className="max-w-2xl pb-8">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-4xl">
                Eight segmented office desks instead of one shared admin inbox
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted-foreground)] sm:text-base">
                Every non-teaching department receives only the queues required for its work, reducing accidental leaks and cross-department edits.
              </p>
            </div>

            <div className="grid grid-cols-1 border-l border-t border-[var(--border)] bg-[var(--background)] sm:grid-cols-2 lg:grid-cols-4">
              {OFFICE_DESKS.map((item) => (
                <div
                  key={item.desk}
                  className="border-b border-r border-[var(--border)] p-5 sm:p-6"
                >
                  <h3 className="text-sm font-semibold text-[var(--foreground)]">{item.desk}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]">{item.scope}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-[var(--border)] pt-12">
            <div className="flex flex-wrap items-end justify-between gap-4 pb-8">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--foreground)] sm:text-3xl">
                  Controlled commercial rollout from sandbox to go-live
                </h2>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                  Every campus moves through transparent evaluation, licensing, and guided CSV onboarding before daily launch.
                </p>
              </div>
              <Link href="/deployment" className="text-sm font-semibold text-[var(--primary)] hover:underline">
                View deployment options
              </Link>
            </div>

            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {DELIVERY_STEPS.map((item) => (
                <div key={item.step} className="border-t-2 border-[var(--primary)]/30 pt-4">
                  <div className="text-sm font-semibold text-[var(--foreground)]">{item.step}</div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Operational Benchmarks (Clearly Labeled Illustrative Scenarios) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-8">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-4xl">
              Workflow transformation benchmarks
            </h2>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">
              Illustrative sample scenarios showing measured before-and-after workflows across K-12 schools and engineering colleges.
            </p>
          </div>
          <Link href="/customers" className="text-sm font-semibold text-[var(--primary)] hover:underline">
            Read detailed workflows
          </Link>
        </div>

        <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white">
          {caseStudies.map((cs) => {
            const before = JSON.parse(cs.before_json || "[]") as string[];
            const after = JSON.parse(cs.after_json || "[]") as string[];
            return (
              <div key={cs.id} className="grid gap-6 p-6 lg:grid-cols-12 lg:p-8">
                <div className="space-y-2 lg:col-span-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-[var(--muted-foreground)]">{cs.institution_type}</span>
                    {cs.is_illustrative === 1 && <StatusBadge tone="accent">Illustrative Sample</StatusBadge>}
                  </div>
                  <h3 className="font-display text-xl font-semibold">{cs.institution_name}</h3>
                  <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">{cs.summary}</p>
                  <div className="pt-1 text-xs font-semibold text-[#14532D]">{cs.time_saved_label}</div>
                </div>

                <div className="grid gap-6 border-t border-[var(--border)] pt-5 text-xs sm:grid-cols-2 lg:col-span-8 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                  <div>
                    <div className="font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                      Before Consolidation
                    </div>
                    <ul className="mt-3 space-y-2 text-sm text-[var(--muted-foreground)]">
                      {before.map((b) => (
                        <li key={b}>— {b}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-semibold uppercase tracking-wider text-[#14532D]">
                      With CampusFlow OS
                    </div>
                    <ul className="mt-3 space-y-2 text-sm text-[var(--foreground)]">
                      {after.map((a) => (
                        <li key={a}>✓ {a}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Grounded Closing Band */}
      <section className="border-t border-[var(--border)] bg-white py-14 sm:py-16">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              Evaluate the live sandbox or request an institutional rollout quote
            </h2>
            <p className="mt-2 text-sm text-[var(--muted-foreground)] sm:text-base">
              Configure Cloud hosting, Self-Hosted Docker licensing, or Hybrid topology backed by the five-minute Setup Wizard.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link
              href="/demo"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--background)] px-5 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--muted)]"
            >
              Launch Interactive Demo
            </Link>
            <Link
              href="/request-demo"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              Request Access <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <section className="min-h-[640px] border-b border-[var(--border)] bg-[var(--background)]">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:px-8 lg:py-20">
            <div className="space-y-5 lg:col-span-6">
              <div className="h-14 w-5/6 rounded-lg bg-[var(--muted)]" />
              <div className="h-6 w-3/4 rounded-md bg-[var(--muted)]" />
              <div className="h-11 w-44 rounded-lg bg-[var(--muted)]" />
            </div>
            <div className="h-72 rounded-xl border border-[var(--border)] bg-white lg:col-span-6" />
          </div>
        </section>
      }
    >
      <HomeDynamicContent />
    </Suspense>
  );
}
