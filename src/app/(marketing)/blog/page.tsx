import React, { Suspense } from "react";
import { StatusBadge } from "@/components/ui/primitives";
import { getMarketingCatalog } from "@/lib/cms/queries";

async function BlogContent() {
  const { posts, roadmap } = await getMarketingCatalog();
  return (
    <div className="space-y-16">
      <div className="grid border-l border-t border-[var(--border)] bg-white md:grid-cols-3">
        {posts.map((post) => (
          <article key={post.id} className="flex flex-col justify-between border-b border-r border-[var(--border)] p-6">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <StatusBadge tone="primary">{post.category}</StatusBadge>
                <span className="text-[var(--muted-foreground)]">{post.reading_minutes} min read</span>
              </div>
              <h2 className="font-display mt-3 text-lg font-semibold leading-snug">{post.title}</h2>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">{post.summary}</p>
              <p className="mt-4 border-t border-[var(--border)] pt-3 text-xs leading-relaxed text-[var(--muted-foreground)]">
                {post.content}
              </p>
            </div>
          </article>
        ))}
      </div>

      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Product Roadmap &amp; Changelog
        </h2>
        <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">
          Active institutions vote directly on queued capabilities inside the Customer Account Support Portal.
        </p>
        <div className="mt-5 divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white">
          {roadmap.map((item) => (
            <div key={item.id} className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={item.status === "RELEASED" ? "success" : item.status === "IN_PROGRESS" ? "primary" : "neutral"}>
                    {item.status.replace("_", " ")}
                  </StatusBadge>
                  <h3 className="text-sm font-semibold">{item.title}</h3>
                </div>
                <p className="text-xs text-[var(--muted-foreground)]">{item.description}</p>
              </div>
              <span className="shrink-0 font-mono text-xs font-medium text-[var(--muted-foreground)]">
                {item.votes_count} votes
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function BlogPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Architecture Notes &amp; Product Roadmap
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--muted-foreground)]">
          School administration playbooks, college automation notes, and platform changelog tracking.
        </p>
      </div>
      <Suspense fallback={<div className="py-10 text-sm text-[var(--muted-foreground)]">Loading articles...</div>}>
        <BlogContent />
      </Suspense>
    </div>
  );
}
