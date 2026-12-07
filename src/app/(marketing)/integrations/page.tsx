import React from "react";
import { IntegrationsFilterClient } from "@/components/marketing/IntegrationsFilterClient";

export default function IntegrationsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">
          Hardware, Messaging &amp; Payment Integrations
        </h1>
        <p className="mt-3 text-base text-[var(--muted-foreground)]">
          Every connector shows its verified availability stage—Live, In Development, or Planned—so institutions plan rollouts accurately.
        </p>
      </div>
      <IntegrationsFilterClient />
    </div>
  );
}
