"use client";

import { useState } from "react";
import { Play, X } from "lucide-react";
import type { FormatId } from "@freus/templates";
import { VideoPlayer } from "@/components/VideoPlayer";
import { formatSeconds, thumbnailSrc, totalFramesOf } from "@/lib/templates";
import { t } from "@/lib/i18n";
import type { TemplateMeta } from "@/lib/types";

const FORMATS: FormatId[] = ["9:16", "16:9", "1:1", "4:5"];

export function QaGrid({ templates }: { templates: TemplateMeta[] }) {
  const [source, setSource] = useState<"demo" | "stress">("demo");
  const [open, setOpen] = useState<{ template: TemplateMeta; format: FormatId } | null>(null);

  return (
    <div className="container-page py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">development only</p>
          <h1 className="text-[28px] font-semibold tracking-tight">{t.qa.title}</h1>
          <p className="mt-2 text-sm text-muted">{t.qa.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-faint">Maʼlumot:</span>
          <div className="flex rounded-full border border-border p-0.5">
            {(["demo", "stress"] as const).map((value) => (
              <button
                key={value}
                type="button"
                className="chip"
                style={{ height: 32, border: "none" }}
                data-active={source === value}
                aria-pressed={source === value}
                onClick={() => setSource(value)}
              >
                {value === "demo" ? t.qa.demo : t.qa.stress}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="mt-8 flex flex-col gap-10">
        {templates.map((template) => (
          <section key={template.id}>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 className="text-[16px] font-semibold">{template.name}</h2>
              <span className="badge">{template.category}</span>
              <span className="text-xs text-faint">
                {formatSeconds(template.defaultDurationSec)}s · {template.scenes.length} sahna
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {FORMATS.map((format) => {
                const content = source === "demo" ? template.demoData : template.stressData;
                const durations = template.scenes.map((scene) => scene.defaultSec);
                return (
                  <figure key={format} className="overflow-hidden rounded-xl border border-border bg-surface">
                    <button
                      type="button"
                      className="group relative block w-full"
                      onClick={() => setOpen({ template, format })}
                      aria-label={`${template.name} ${format} — jonli koʻrish`}
                    >
                      <div style={{ aspectRatio: format === "9:16" ? "9 / 16" : format === "16:9" ? "16 / 9" : format === "1:1" ? "1 / 1" : "4 / 5" }}>
                        <img
                          src={thumbnailSrc(template.id, format)}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <span className="absolute inset-0 grid place-items-center bg-black/0 transition group-hover:bg-black/35">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-white/90 text-black opacity-0 transition group-hover:opacity-100">
                          <Play size={16} />
                        </span>
                      </span>
                      <span className="absolute left-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        {format}
                      </span>
                    </button>
                    <figcaption className="flex items-center justify-between px-2 py-1.5 text-[11px] text-faint">
                      <span>{source}</span>
                      <span>{formatSeconds(template.defaultDurationSec)}s</span>
                    </figcaption>
                    <span className="sr-only">{content ? "" : ""}</span>
                  </figure>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${open.template.name} ${open.format}`}
        >
          <button
            type="button"
            className="absolute inset-0"
            aria-label={t.common.close}
            onClick={() => setOpen(null)}
          />
          <div className="relative z-10 w-full max-w-[520px]">
            <button
              type="button"
              className="btn mb-2 ml-auto flex"
              data-size="icon-sm"
              onClick={() => setOpen(null)}
              aria-label={t.common.close}
            >
              <X size={16} />
            </button>
            <VideoPlayer
              templateId={open.template.id}
              name={open.template.name}
              format={open.format}
              content={source === "demo" ? open.template.demoData : open.template.stressData}
              theme={open.template.theme}
              fontId="inter"
              logo={null}
              sceneDurations={open.template.scenes.map((scene) => scene.defaultSec)}
              durationInFrames={totalFramesOf(
                open.template.scenes.map((scene) => scene.defaultSec),
                open.template.transitionFrames,
              )}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
