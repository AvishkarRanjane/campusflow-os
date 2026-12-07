import React from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { LeadFormClient } from "@/components/marketing/LeadFormClient";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Contact Sales &amp; Technical Desk
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
          Reach institutional onboarding, commercial sales, or technical support teams directly.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <LeadFormClient
            sourceType="CONTACT"
            inquiryOptions={["Sales Inquiry", "Technical Support", "Data Migration Question", "Partnership Inquiry"]}
            submitLabel="Send Message to CampusFlow"
          />
        </div>
        <div className="lg:col-span-4">
          <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border-strong)] bg-white text-sm">
            <div className="flex items-start gap-3 p-5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
              <div>
                <div className="font-semibold">Sales &amp; Onboarding</div>
                <div className="text-[var(--muted-foreground)]">sales@campusflow.in</div>
              </div>
            </div>
            <div className="flex items-start gap-3 p-5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
              <div>
                <div className="font-semibold">Business Desk</div>
                <div className="text-[var(--muted-foreground)]">+91 20 4850 9200 (Mon–Sat, 9 AM – 7 PM IST)</div>
              </div>
            </div>
            <div className="flex items-start gap-3 p-5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
              <div>
                <div className="font-semibold">Headquarters</div>
                <div className="text-[var(--muted-foreground)]">Pune, Maharashtra, India</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
