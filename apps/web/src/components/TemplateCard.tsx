"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { FormatId } from "@freus/templates";
import { PlayerHost } from "./PlayerHost";
import { formatSeconds, thumbnailSrc } from "@/lib/templates";
import { t } from "@/lib/i18n";
import type { TemplateMeta } from "@/lib/types";

/** Card media follows the selected format; 9:16 is shown as a centered 4:5 crop
 * so the grid stays compact while the headline stays visible. */
const CARD_RATIO: Record<string, string> = {
  "9:16": "4 / 5",
  "4:5": "4 / 5",
  "1:1": "1 / 1",
  "16:9": "16 / 9",
};

const FORMAT_SIZES: Record<FormatId, { width: number; height: number }> = {
  "9:16": { width: 1080, height: 1920 },
  "16:9": { width: 1920, height: 1080 },
  "1:1": { width: 1080, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
};

export function TemplateCard({
  template,
  format,
  activePreview,
  onPreview,
}: {
  template: TemplateMeta;
  format: FormatId;
  activePreview: string | null;
  onPreview: (id: string | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [canHover, setCanHover] = useState(false);

  useEffect(() => {
    setCanHover(window.matchMedia("(hover: hover) and (min-width: 1024px)").matches);
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setMounted(true)),
      { rootMargin: "240px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const showPlayer = canHover && hover && activePreview === template.id;
  const size = FORMAT_SIZES[format];
  const durations = template.scenes.map((scene) => scene.defaultSec);
  const frames = Math.max(
    1,
    durations.reduce((sum, sec) => sum + Math.round(sec * 30), 0) -
      template.transitionFrames * (durations.length - 1),
  );

  return (
    <article
      ref={ref}
      className="group relative"
      onMouseEnter={() => {
        if (!canHover) return;
        setHover(true);
        onPreview(template.id);
      }}
      onMouseLeave={() => {
        setHover(false);
        if (activePreview === template.id) onPreview(null);
      }}
    >
      <Link
        href={`/templates/${template.id}`}
        className="block overflow-hidden rounded-2xl border border-border bg-surface transition-transform duration-300 hover:-translate-y-1"
        style={{ boxShadow: "var(--shadow-sm)" }}
      >
        <div className="relative overflow-hidden" style={{ aspectRatio: CARD_RATIO[format] ?? "4 / 5" }}>
          {mounted ? (
            <img
              src={thumbnailSrc(template.id, format)}
              alt={`${template.name} — ${format} formatidagi statik koʻrinish`}
              loading="lazy"
              className="h-full w-full object-cover"
              style={{ objectPosition: "center center" }}
            />
          ) : (
            <div className="h-full w-full skeleton" />
          )}

          {showPlayer ? (
            <div className="absolute inset-0">
              <PlayerHost
                templateId={template.id}
                format={format}
                content={template.demoData}
                theme={template.theme}
                fontId="inter"
                logo={null}
                sceneDurations={durations}
                durationInFrames={frames}
                width={size.width}
                height={size.height}
                autoPlay
                loop
                muted
                label={`${template.name} jonli koʻrinish`}
              />
            </div>
          ) : null}

          <span className="demo-badge">{t.gallery.demoBadge}</span>
          <span className="absolute right-2 top-2 z-10 flex h-8 items-center rounded-lg border border-white/20 bg-black/55 px-2.5 text-[12px] font-semibold text-white backdrop-blur">
            {format}
          </span>
        </div>

        <div className="flex flex-col gap-2 p-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-[16px] font-semibold leading-tight tracking-tight">
              {template.name}
            </h3>
            <ArrowUpRight
              size={16}
              className="mt-1 shrink-0 text-faint transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
            <span>{template.category}</span>
            <span aria-hidden>·</span>
            <span>{t.gallery.scenes(template.scenes.length)}</span>
            <span aria-hidden>·</span>
            <span>{t.gallery.seconds(formatSeconds(template.defaultDurationSec))}</span>
          </div>
          <div className="flex flex-wrap gap-1 pt-1" aria-label="Qoʻllab-quvvatlanadigan formatlar">
            {template.formats.map((item) => (
              <span
                key={item}
                className="badge"
                data-tone={item === format ? "accent" : undefined}
                style={{ height: 22, fontSize: 11 }}
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </Link>
    </article>
  );
}
