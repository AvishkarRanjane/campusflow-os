import React from "react";
import { InteractiveDemoClient } from "@/components/marketing/InteractiveDemoClient";

export default function DemoPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-3xl pb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Interactive CampusFlow OS Sandbox
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
          Click through flagship workspaces, mark attendance, pay fees, approve results, and test no-code Admin Studio controls without sign-up.
        </p>
      </div>
      <InteractiveDemoClient />
    </div>
  );
}
