"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CATALOG_ROWS } from "@/lib/catalog";

/** Sticky category bar. On the home page it jumps to rows and tracks the
 * row in view; elsewhere it links to the filtered "View all" grid. */
export function CategoryNav({ mode, active }: { mode: "anchors" | "links"; active?: string | null }) {
  const [current, setCurrent] = useState<string | null>(active ?? null);

  useEffect(() => {
    if (mode !== "anchors") return;
    const sections = CATALOG_ROWS.map((row) => document.getElementById(`row-${row.id}`)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setCurrent(visible[0].target.id.replace("row-", ""));
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [mode]);

  return (
    <nav aria-label="Kategoriyalar" className="sticky top-16 z-40 border-b border-border bg-[var(--bg)]/92 backdrop-blur">
      <div className="container-page">
        <ul className="scroll-x flex gap-1.5 py-2.5">
          {mode === "links" ? (
            <li>
              <Link href="/templates" className="chip h-8 px-3 text-[13px]" data-active={!current}>
                Hammasi
              </Link>
            </li>
          ) : null}
          {CATALOG_ROWS.map((row) => (
            <li key={row.id}>
              <Link
                href={mode === "anchors" ? `#row-${row.id}` : `/templates?category=${row.id}`}
                className="chip h-8 px-3 text-[13px]"
                data-active={current === row.id}
                aria-current={current === row.id ? "true" : undefined}
              >
                {row.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
