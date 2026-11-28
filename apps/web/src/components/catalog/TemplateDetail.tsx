"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import type { FormatId } from "@freus/templates";
import type { TemplateMeta } from "@/lib/types";
import { HorizontalScroller } from "./CatalogRow";
import { FORMAT_SIZE, LivePreview } from "./LivePreview";
import { TemplateInfo } from "./TemplateInfo";
import { VideoCard } from "./VideoCard";

export function TemplateDetail({ template, related }: { template: TemplateMeta; related: TemplateMeta[] }) {
  const [format, setFormat] = useState<FormatId>(template.formats.includes("16:9") ? "16:9" : (template.formats[0] as FormatId));
  const size = FORMAT_SIZE[format];
  const tall = size.height > size.width;
  return (
    <>
      <div className="container-page py-6 md:py-8">
        <Link href="/" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-text">
          <ChevronLeft size={16} aria-hidden /> Katalog
        </Link>
        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(340px,1fr)] lg:gap-10">
          <div>
            <div className="flex justify-center border border-border bg-black">
              <div className="relative w-full" style={{ aspectRatio: `${size.width} / ${size.height}`, maxWidth: tall ? 440 : undefined }}>
                <LivePreview key={format} template={template} format={format} controls autoPlay />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-faint">Format</span>
              {template.formats.map((item) => (
                <button key={item} type="button" className="chip h-8 px-3 text-[12px]" data-active={item === format} aria-pressed={item === format} onClick={() => setFormat(item)}>
                  {item}
                </button>
              ))}
              <span className="ml-auto flex items-center gap-2 text-[12px] text-faint">
                <span className="tag border border-border text-muted">Demo</span>
                Namoyish maʼlumoti
              </span>
            </div>
          </div>
          <TemplateInfo template={template} format={format} headingId="template-title" />
        </div>
      </div>
      {related.length ? (
        <section aria-labelledby="related-title" className="border-t border-border py-8">
          <div className="container-page mb-4 flex items-center gap-3">
            <span className="h-5 w-[3px] bg-[var(--accent)]" aria-hidden />
            <h2 id="related-title" className="text-[20px] font-bold text-text">Oʻxshash shablonlar</h2>
          </div>
          <div className="mx-auto max-w-[1680px]">
            <HorizontalScroller label="Oʻxshash shablonlar">
              {related.map((item) => (
                <div role="listitem" key={item.id}>
                  <VideoCard template={item} />
                </div>
              ))}
            </HorizontalScroller>
          </div>
        </section>
      ) : null}
    </>
  );
}
