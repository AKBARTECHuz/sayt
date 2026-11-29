"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { PlayerRef } from "@remotion/player";
import { ArrowRight, ChevronLeft, Maximize, WandSparkles } from "lucide-react";
import type { FormatId } from "@freus/templates";
import type { TemplateMeta } from "@/lib/types";
import { FORMAT_SIZE, LivePreview } from "./LivePreview";
import { FormatIcon, Segmented } from "../ui/Segmented";
import { TemplateInfo } from "./TemplateInfo";
import { VideoCard } from "./VideoCard";

/** Full-screen watch page: the video fills the screen, details and similar videos below. */
export function TemplateDetail({ template, related }: { template: TemplateMeta; related: TemplateMeta[] }) {
  const [format, setFormat] = useState<FormatId>(template.formats.includes("16:9") ? "16:9" : (template.formats[0] as FormatId));
  const playerRef = useRef<PlayerRef | null>(null);
  const size = FORMAT_SIZE[format];
  const ratio = size.width / size.height;
  // The stage uses the whole viewport under the header; the player keeps its aspect inside it.
  const stageHeight = "calc(100svh - var(--header-h) - 76px)";

  return (
    <>
      <section className="watch-stage bg-black" aria-label={`${template.name} — video`}>
        <div className="flex items-center justify-center" style={{ height: `min(${stageHeight}, calc(100vw / ${ratio.toFixed(4)}))`, minHeight: 200 }}>
          <div
            className="relative"
            style={{
              aspectRatio: `${size.width} / ${size.height}`,
              width: `min(100%, calc(${stageHeight} * ${ratio.toFixed(4)}))`,
              maxHeight: "100%",
            }}
          >
            <LivePreview key={`${template.id}-${format}`} template={template} format={format} controls autoPlay playerRef={playerRef} />
          </div>
        </div>
        <div className="border-y border-border bg-[var(--bg)]">
          <div className="container-page flex min-h-[76px] flex-wrap items-center gap-3 py-3">
            <Link href="/" className="btn" data-variant="ghost" data-size="sm">
              <ChevronLeft size={16} aria-hidden /> Bosh sahifa
            </Link>
            <Segmented
              label="Format"
              value={format}
              onChange={setFormat}
              stacked
              size="sm"
              className="w-full max-w-[380px] sm:w-auto sm:min-w-[320px]"
              options={template.formats.map((item) => ({ value: item, label: item, icon: <FormatIcon format={item} size={14} /> }))}
            />
            <button type="button" className="btn" data-size="sm" onClick={() => playerRef.current?.requestFullscreen()} aria-label="Toʻliq ekranda koʻrish">
              <Maximize size={15} aria-hidden /> <span className="hidden sm:inline">Toʻliq ekran</span>
            </button>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Link href={`/yaratish?shablon=${template.id}`} className="btn" data-size="sm">
                <WandSparkles size={15} aria-hidden /> Studiyada ochish
              </Link>
              <Link href={`/create/${template.id}?format=${encodeURIComponent(format)}`} className="btn" data-variant="primary" data-size="sm">
                Shablondan foydalanish <ArrowRight size={15} aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <div className="min-w-0">
          <TemplateInfo template={template} format={format} headingId="template-title" showCta={false} />
          <p className="mt-4 flex items-center gap-2 text-[12px] text-faint">
            <span className="tag border border-border text-muted">Namuna</span>
            Namoyish maʼlumoti — sizning videongiz emas
          </p>
        </div>
        {related.length ? (
          <aside aria-labelledby="related-title" className="min-w-0">
            <h2 id="related-title" className="mb-4 text-[16px] font-semibold text-text">
              Oʻxshash videolar
            </h2>
            <ul className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-1">
              {related.map((item) => (
                <li key={item.id}>
                  <VideoCard template={item} />
                </li>
              ))}
            </ul>
          </aside>
        ) : null}
      </div>
    </>
  );
}
