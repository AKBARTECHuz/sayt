"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import type { PlayerRef } from "@remotion/player";
import { formatDuration } from "@/lib/catalog";
import type { TemplateMeta } from "@/lib/types";
import { useCatalog } from "./CatalogContext";
import { LivePreview } from "./LivePreview";

export function FeaturedHero({ template, count }: { template: TemplateMeta; count: number }) {
  const { open } = useCatalog();
  const player = useRef<PlayerRef | null>(null);
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);
  const previewButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(media.matches);
    if (media.matches) setPlaying(false);
  }, []);

  const toggle = () => {
    const p = player.current;
    if (!p) return;
    if (p.isPlaying()) {
      p.pause();
      setPlaying(false);
    } else {
      p.play();
      setPlaying(true);
    }
  };

  return (
    <section aria-labelledby="featured-title" className="border-b border-border">
      <div className="container-page grid gap-6 py-6 md:py-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(340px,1fr)] lg:gap-10 lg:py-10">
        <div className="relative">
          <div className="media-16x9 border border-border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={template.media.poster} alt="" width={640} height={360} fetchPriority="high" />
            <LivePreview template={template} autoPlay={!reduced} playerRef={player} />
            <span className="demo-badge">FEATURED · DEMO</span>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/60 to-transparent" />
            <button
              type="button"
              onClick={toggle}
              className="absolute bottom-3 left-3 inline-flex h-9 items-center gap-2 border border-white/20 bg-black/60 px-3 text-[12px] font-semibold text-white backdrop-blur hover:bg-black/80"
              aria-label={playing ? "Pauza" : "Ijro etish"}
            >
              {playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
              {playing ? "Pauza" : "Ijro"}
            </button>
            <span className="tag absolute bottom-3 right-3" data-tone="duration">
              {formatDuration(template.defaultDurationSec)}
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-center">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-2)]">Featured motion</p>
          <h1 id="featured-title" className="mt-3 text-[32px] font-extrabold leading-[1.06] tracking-[-0.025em] text-text md:text-[40px] xl:text-[44px]">
            Professional motion video —<br />
            <span className="chrome-text">shablondan bir necha daqiqada</span>
          </h1>
          <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-muted">
            {count} ta original animatsion shablon. Matn, logo va brend ranglaringizni kiriting — sahnalar oʻzi moslashadi, 4 formatda tayyor boʻladi.
          </p>
          <div className="mt-5 border border-border bg-surface p-4">
            <div className="flex items-center gap-2">
              <span className="tag" data-tone={template.catalog.tier}>{template.catalog.tier === "premium" ? "Premium" : "Free"}</span>
              <span className="text-[12px] text-faint">{template.category}</span>
            </div>
            <p className="mt-2 text-[17px] font-bold text-text">{template.name}</p>
            <p className="mt-1 line-clamp-2 text-[13px] text-muted">{template.description}</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/create/${template.id}`} className="inline-flex h-12 items-center gap-2 bg-[var(--accent)] px-5 text-[15px] font-semibold text-white hover:brightness-110">
              Use This Template <ArrowRight size={17} aria-hidden />
            </Link>
            <button ref={previewButton} type="button" onClick={() => open(template, previewButton.current)} className="inline-flex h-12 items-center gap-2 border border-border-strong px-5 text-[15px] font-semibold text-text hover:border-[var(--accent)]">
              <Play size={16} aria-hidden /> Preview
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
