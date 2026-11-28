"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CatalogRow as Row } from "@/lib/catalog";
import type { TemplateMeta } from "@/lib/types";
import { VideoCard } from "./VideoCard";

/**
 * Horizontal shelf. Native touch swipe + trackpad, plus:
 *  - mouse wheel → horizontal while the row can still move that way
 *    (at either end the page scrolls normally, so it never traps the user)
 *  - drag-to-scroll with the mouse (clicks are suppressed after a drag)
 *  - prev/next buttons paging by the visible width
 */
export function HorizontalScroller({ children, label }: { children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const drag = useRef({ active: false, moved: false, x: 0, left: 0 });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return; // trackpad: native
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;
      const goingRight = event.deltaY > 0;
      if ((goingRight && el.scrollLeft >= max - 1) || (!goingRight && el.scrollLeft <= 1)) return;
      event.preventDefault();
      el.scrollBy({ left: event.deltaY * 1.2, behavior: "auto" });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      el.removeEventListener("wheel", onWheel);
      ro.disconnect();
    };
  }, [measure]);

  const page = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div
        ref={ref}
        className="row-scroller"
        role="list"
        aria-label={label}
        onScroll={measure}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse" || event.button !== 0) return;
          drag.current = { active: true, moved: false, x: event.clientX, left: ref.current?.scrollLeft ?? 0 };
        }}
        onPointerMove={(event) => {
          const d = drag.current;
          const el = ref.current;
          if (!d.active || !el) return;
          const dx = event.clientX - d.x;
          if (!d.moved && Math.abs(dx) > 6) {
            d.moved = true;
            el.dataset.dragging = "true";
            el.setPointerCapture(event.pointerId);
          }
          if (d.moved) el.scrollLeft = d.left - dx;
        }}
        onPointerUp={(event) => {
          const el = ref.current;
          if (el?.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
          if (el) delete el.dataset.dragging;
          drag.current.active = false;
        }}
        onClickCapture={(event) => {
          if (drag.current.moved) {
            event.preventDefault();
            event.stopPropagation();
            drag.current.moved = false;
          }
        }}
      >
        {children}
      </div>
      <button
        type="button"
        onClick={() => page(-1)}
        aria-label="Oldingi shablonlar"
        disabled={edges.start}
        className="absolute left-0 top-0 z-10 hidden h-[calc(100%-14px)] w-12 items-center justify-center bg-gradient-to-r from-[var(--bg)] via-[var(--bg)]/80 to-transparent text-text transition-opacity disabled:pointer-events-none disabled:opacity-0 md:flex"
      >
        <span className="flex h-10 w-10 items-center justify-center border border-border bg-surface-2 hover:border-[var(--accent)]">
          <ChevronLeft size={20} />
        </span>
      </button>
      <button
        type="button"
        onClick={() => page(1)}
        aria-label="Keyingi shablonlar"
        disabled={edges.end}
        className="absolute right-0 top-0 z-10 hidden h-[calc(100%-14px)] w-12 items-center justify-center bg-gradient-to-l from-[var(--bg)] via-[var(--bg)]/80 to-transparent text-text transition-opacity disabled:pointer-events-none disabled:opacity-0 md:flex"
      >
        <span className="flex h-10 w-10 items-center justify-center border border-border bg-surface-2 hover:border-[var(--accent)]">
          <ChevronRight size={20} />
        </span>
      </button>
    </div>
  );
}

export function CatalogRow({ row, templates, index }: { row: Row; templates: TemplateMeta[]; index: number }) {
  if (templates.length === 0) return null;
  const headingId = `row-${row.id}-title`;
  return (
    <section id={`row-${row.id}`} aria-labelledby={headingId} className="scroll-mt-32 py-6 md:py-8">
      <div className="container-page mb-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="h-5 w-[3px] bg-[var(--accent)]" aria-hidden />
            <h2 id={headingId} className="truncate text-[20px] font-bold tracking-[-0.01em] text-text md:text-[24px]">
              {row.title}
            </h2>
            <span className="text-[13px] tabular-nums text-faint">{templates.length}</span>
          </div>
          <p className="mt-1 hidden pl-[15px] text-[13px] text-faint sm:block">{row.note}</p>
        </div>
        <Link
          href={`/templates?category=${row.id}`}
          className="inline-flex h-9 shrink-0 items-center gap-1 border border-border px-3 text-[13px] font-semibold text-text hover:border-[var(--accent)] hover:text-white"
        >
          View all <ChevronRight size={15} aria-hidden />
        </Link>
      </div>
      <div className="mx-auto max-w-[1680px]">
        <HorizontalScroller label={row.title}>
          {templates.map((template, i) => (
            <div role="listitem" key={template.id}>
              <VideoCard template={template} priority={index < 2 && i < 4} />
            </div>
          ))}
        </HorizontalScroller>
      </div>
    </section>
  );
}
