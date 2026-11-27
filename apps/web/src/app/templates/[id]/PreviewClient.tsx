"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Clock, Layers, Wand2 } from "lucide-react";
import type { FormatId } from "@freus/templates";
import { VideoPlayer } from "@/components/VideoPlayer";
import { formatSeconds, totalFramesOf } from "@/lib/templates";
import { t } from "@/lib/i18n";
import type { TemplateMeta } from "@/lib/types";

const FORMATS: FormatId[] = ["9:16", "16:9", "1:1", "4:5"];

export function PreviewClient({ template }: { template: TemplateMeta }) {
  const [format, setFormat] = useState<FormatId>("9:16");
  const durations = template.scenes.map((scene) => scene.defaultSec);
  const frames = totalFramesOf(durations, template.transitionFrames);

  return (
    <div className="container-page py-8 md:py-12">
      <Link href="/templates" className="btn" data-size="sm" data-variant="ghost">
        <ArrowLeft size={16} />
        {t.preview.back}
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start">
        <div className="lg:sticky lg:top-24">
          <div className="mx-auto w-full" style={{ maxWidth: format === "9:16" ? 420 : 720 }}>
            <VideoPlayer
              templateId={template.id}
              name={template.name}
              format={format}
              content={template.demoData}
              theme={template.theme}
              fontId="inter"
              logo={null}
              sceneDurations={durations}
              durationInFrames={frames}
            />
          </div>
          <p className="mt-3 text-center text-xs text-faint">{t.preview.demoHint}</p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <span className="eyebrow mr-1">{t.preview.format}</span>
            {FORMATS.map((item) => (
              <button
                key={item}
                type="button"
                className="chip"
                data-active={format === item}
                aria-pressed={format === item}
                onClick={() => setFormat(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-8">
          <header>
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge" data-tone="accent">
                {template.category}
              </span>
              <span className="badge">{t.preview.fps}</span>
              <span className="badge">{format}</span>
            </div>
            <h1 className="mt-4 text-[32px] font-semibold leading-[1.1] tracking-tight md:text-[40px]">
              {template.name}
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">{template.description}</p>
          </header>

          <section aria-labelledby="scenes-heading">
            <h2 id="scenes-heading" className="flex items-center gap-2 text-sm font-semibold">
              <Layers size={16} className="text-faint" aria-hidden />
              {t.preview.scenes}
            </h2>
            <ol className="mt-3 flex flex-col gap-2">
              {template.scenes.map((scene, index) => (
                <li
                  key={scene.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface px-4 py-3"
                >
                  <span className="flex items-center gap-3 text-sm">
                    <span className="text-xs tabular-nums text-faint">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {scene.label}
                  </span>
                  <span className="text-xs tabular-nums text-muted">
                    {formatSeconds(scene.defaultSec)}s
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="fields-heading">
            <h2 id="fields-heading" className="flex items-center gap-2 text-sm font-semibold">
              <Wand2 size={16} className="text-faint" aria-hidden />
              {t.preview.fields}
            </h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {template.fields.map((field) => (
                <li
                  key={field.key}
                  className="rounded-xl border border-border bg-surface px-4 py-3 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{field.label}</span>
                    <span className="text-[11px] uppercase tracking-wide text-faint">
                      {field.type}
                    </span>
                  </div>
                  {field.maxLength ? (
                    <p className="mt-1 text-xs text-faint">Maks. {field.maxLength} belgi</p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Clock size={16} className="text-faint" aria-hidden />
              {t.preview.duration}
            </h2>
            <p className="mt-2 text-[15px]">
              {t.preview.durationValue(template.minDurationSec, template.maxDurationSec)}
            </p>
            <p className="mt-3 text-xs text-faint">{t.preview.renderCostHint}</p>
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs text-muted">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--text-faint)" }} />
              {t.preview.renderCost}
            </div>
          </section>

          <div className="hidden lg:block">
            <Link href={`/create/${template.id}`} className="btn w-full" data-variant="primary">
              {t.preview.use}
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {template.tags.map((tag) => (
              <span key={tag} className="badge">
                #{tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="sticky-cta mt-8 lg:hidden">
        <Link href={`/create/${template.id}`} className="btn w-full" data-variant="primary">
          {t.preview.use}
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
