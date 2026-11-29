"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ROW_BY_ID, formatDuration } from "@/lib/catalog";
import type { TemplateMeta } from "@/lib/types";
import { useCatalog } from "./CatalogContext";
import { LivePreview } from "./LivePreview";

/** One hover preview at a time across the whole page. */
let activeCard: string | null = null;
const listeners = new Set<() => void>();
function setActive(id: string | null) {
  activeCard = id;
  listeners.forEach((fn) => fn());
}

/** YouTube-style video card: big rounded thumbnail, live preview on hover,
 * channel mark, two-line title and a quiet meta line. */
export function VideoCard({ template, priority = false }: { template: TemplateMeta; priority?: boolean }) {
  const { open } = useCatalog();
  const [hovering, setHovering] = useState(false);
  const [canHover, setCanHover] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setCanHover(media.matches && !reduce.matches);
    update();
    media.addEventListener("change", update);
    const sync = () => {
      if (activeCard !== template.id) setHovering(false);
    };
    listeners.add(sync);
    return () => {
      media.removeEventListener("change", update);
      listeners.delete(sync);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [template.id]);

  const start = () => {
    if (!canHover) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setActive(template.id);
      setHovering(true);
    }, 220);
  };
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    setHovering(false);
    if (activeCard === template.id) setActive(null);
  };

  const primaryRow = template.catalog.categories.find((c) => !["trending", "popular", "new", "premium"].includes(c));
  const rowTitle = primaryRow ? ROW_BY_ID.get(primaryRow)?.title : template.category;
  const isNew = template.catalog.categories.includes("new");

  return (
    <article className="group" onMouseEnter={start} onMouseLeave={stop}>
      <button
        ref={button}
        type="button"
        onClick={() => open(template, button.current)}
        onFocus={start}
        onBlur={stop}
        className="block w-full text-left"
        aria-label={`${template.name} — koʻrish oynasini ochish`}
      >
        <div className="media-16x9 overflow-hidden rounded-[12px] bg-[#111216] transition-[border-radius] duration-300 group-hover:rounded-[6px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={template.media.poster} alt="" loading={priority ? "eager" : "lazy"} decoding="async" width={1280} height={720} />
          {hovering ? <LivePreview template={template} /> : null}
          {template.catalog.tier === "premium" || isNew ? (
            <div className="pointer-events-none absolute left-2 top-2 flex gap-1">
              {template.catalog.tier === "premium" ? <span className="tag" data-tone="premium">Premium</span> : null}
              {isNew ? <span className="tag" data-tone="new">Yangi</span> : null}
            </div>
          ) : null}
          <span className="tag pointer-events-none absolute bottom-2 right-2" data-tone="duration">
            {formatDuration(template.defaultDurationSec)}
          </span>
        </div>
      </button>
      <div className="flex gap-3 pt-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/freus-mark.png" alt="" width={36} height={36} className="mt-0.5 h-9 w-9 shrink-0 rounded-full bg-[radial-gradient(circle_at_50%_35%,#1a1d26,#08090c)] object-contain p-[7px] ring-1 ring-white/10" />
        <button type="button" tabIndex={-1} onClick={() => open(template, button.current)} className="min-w-0 flex-1 text-left">
          <h3 className="line-clamp-2 text-[16px] font-semibold leading-snug text-text">{template.name}</h3>
          <p className="mt-1 truncate text-[14px] text-muted">FREUS AI · {rowTitle}</p>
          <p className="truncate text-[13px] text-faint">
            {template.formats.length} format · {template.scenes.length} sahna{template.catalog.tier === "free" ? " · Bepul" : ""}
          </p>
        </button>
        <Link
          href={`/create/${template.id}`}
          className="btn mt-0.5 shrink-0 self-start hover:!bg-white hover:!text-[#0a0a0b] lg:opacity-0 lg:group-hover:opacity-100 lg:focus:opacity-100"
          data-size="sm"
          style={{ height: 32, paddingInline: 12, fontSize: 12 }}
          aria-label={`${template.name} shablonidan foydalanish`}
        >
          Foydalanish
        </Link>
      </div>
    </article>
  );
}
