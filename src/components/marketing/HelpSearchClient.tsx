"use client";

import React, { useState } from "react";
import { Search } from "lucide-react";
import { StatusBadge } from "@/components/ui/primitives";

interface HelpArticle {
  id: string;
  slug: string;
  role_audience: string;
  category: string;
  title: string;
  content: string;
}

export function HelpSearchClient({ articles }: { articles: HelpArticle[] }) {
  const [query, setQuery] = useState("");
  const [audience, setAudience] = useState("ALL");

  const filtered = articles.filter((a) => {
    const matchAudience = audience === "ALL" || a.role_audience === audience;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q || a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q) || a.category.toLowerCase().includes(q);
    return matchAudience && matchQuery;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-3.5 h-4 w-4 text-[var(--muted-foreground)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search setup wizard, CSV migration, teacher marks..."
            className="min-h-[44px] w-full rounded-lg border border-[var(--border-strong)] bg-white pl-9 pr-3 text-base sm:text-sm"
          />
        </div>
        <div className="flex overflow-x-auto no-scrollbar gap-1.5 pb-1">
          {["ALL", "Admin", "Teacher", "Student & Parent", "Office"].map((aud) => (
            <button
              key={aud}
              type="button"
              onClick={() => setAudience(aud)}
              className={`min-h-[40px] shrink-0 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                audience === aud
                  ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                  : "border-[var(--border-strong)] bg-white hover:bg-[var(--muted)]"
              }`}
            >
              {aud}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white">
        {filtered.map((art) => (
          <article key={art.id} className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge tone="primary">{art.role_audience}</StatusBadge>
              <span className="text-xs text-[var(--muted-foreground)]">{art.category}</span>
            </div>
            <h3 className="font-display mt-3 text-lg font-semibold">{art.title}</h3>
            <p className="mt-2 max-w-4xl text-sm leading-relaxed text-[var(--muted-foreground)]">{art.content}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
