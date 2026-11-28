"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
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

  const primaryRow = template.catalog.categories.find((c) => c !== "trending" && c !== "popular" && c !== "new");
  const rowTitle = primaryRow ? ROW_BY_ID.get(primaryRow)?.title : template.category;
  const isNew = template.catalog.categories.includes("new");

  return (
    <article className="group relative" onMouseEnter={start} onMouseLeave={stop}>
      <button
        ref={button}
        type="button"
        onClick={() => open(template, button.current)}
        onFocus={start}
        onBlur={stop}
        className="block w-full text-left"
        aria-label={`${template.name} — preview'ni ochish`}
      >
        <div className="media-16x9 border border-border transition-[border-color] duration-200 group-hover:border-[var(--border-strong)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={template.media.poster}
            alt=""
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            width={640}
            height={360}
            className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          {hovering ? <LivePreview template={template} /> : null}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/55 to-transparent" />
          <div className="pointer-events-none absolute left-2 top-2 flex gap-1">
            <span className="tag" data-tone={template.catalog.tier}>{template.catalog.tier === "premium" ? "Premium" : "Free"}</span>
            {isNew ? <span className="tag" data-tone="new">Yangi</span> : null}
          </div>
          <span className="tag pointer-events-none absolute bottom-2 right-2" data-tone="duration">
            {formatDuration(template.defaultDurationSec)}
          </span>
          <span
            className={`pointer-events-none absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center bg-black/60 text-white backdrop-blur-sm transition-opacity duration-200 ${hovering ? "opacity-0" : "opacity-0 group-hover:opacity-100"}`}
            aria-hidden
          >
            <Play size={20} fill="currentColor" />
          </span>
        </div>
      </button>
      <div className="flex items-start gap-3 pt-3">
        <button type="button" tabIndex={-1} onClick={() => open(template, button.current)} className="min-w-0 flex-1 text-left">
          <h3 className="truncate text-[15px] font-semibold leading-snug text-text">{template.name}</h3>
          <p className="mt-0.5 truncate text-[13px] text-muted">
            {rowTitle} · {template.formats.length} format
          </p>
        </button>
        <Link
          href={`/create/${template.id}`}
          className="inline-flex h-8 shrink-0 items-center border border-border bg-surface-2 px-2.5 text-[12px] font-semibold text-text transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
          aria-label={`${template.name} shablonidan foydalanish`}
        >
          Use template
        </Link>
      </div>
    </article>
  );
}
