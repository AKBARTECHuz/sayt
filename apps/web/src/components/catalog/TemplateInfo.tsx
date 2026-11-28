import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { FormatId } from "@freus/templates";
import { ROW_BY_ID, formatDuration } from "@/lib/catalog";
import type { TemplateMeta } from "@/lib/types";

/** Template facts shared by the preview modal and the detail page. */
export function TemplateInfo({ template, format, headingId, showCta = true }: { template: TemplateMeta; format: FormatId; headingId?: string; showCta?: boolean }) {
  const rows = template.catalog.categories.filter((c) => !["trending", "popular", "new", "premium"].includes(c)).map((c) => ROW_BY_ID.get(c)?.title).filter(Boolean) as string[];
  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <span className="tag" data-tone={template.catalog.tier}>{template.catalog.tier === "premium" ? "Premium" : "Bepul"}</span>
          <span className="tag border border-border text-muted">v{template.catalog.version}</span>
          <span className="tag border border-border text-muted">{template.category}</span>
        </div>
        <h2 id={headingId} className="text-[26px] font-bold leading-tight tracking-[-0.015em] text-text">
          {template.name}
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">{template.description}</p>
      </div>

      <dl className="grid grid-cols-2 overflow-hidden rounded-[14px] border border-border text-[13px]">
        <div className="border-b border-r border-border p-3">
          <dt className="text-faint">Davomiylik</dt>
          <dd className="mt-0.5 font-semibold tabular-nums text-text">
            {formatDuration(template.defaultDurationSec)} <span className="font-normal text-faint">({template.minDurationSec}–{template.maxDurationSec}s)</span>
          </dd>
        </div>
        <div className="border-b border-border p-3">
          <dt className="text-faint">Formatlar</dt>
          <dd className="mt-0.5 font-semibold text-text">{template.formats.join(" · ")}</dd>
        </div>
        <div className="border-r border-border p-3">
          <dt className="text-faint">Sahnalar</dt>
          <dd className="mt-0.5 font-semibold text-text">{template.scenes.length} ta · 30 FPS</dd>
        </div>
        <div className="p-3">
          <dt className="text-faint">Tanlangan format</dt>
          <dd className="mt-0.5 font-semibold text-text">{format}</dd>
        </div>
      </dl>

      <div>
        <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-faint">Animatsiya presetlari</h3>
        <ul className="flex flex-wrap gap-1.5">
          {template.catalog.presets.map((preset) => (
            <li key={preset} className="rounded-[8px] bg-[var(--control)] px-2.5 py-1 text-[12px] text-text">
              {preset}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-faint">Tahrirlanadigan maydonlar</h3>
        <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-[14px] border border-border text-[13px]">
          {template.fields.map((field) => (
            <li key={field.key} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="text-text">{field.label}</span>
              <span className="text-faint">{field.maxLength ? `≤ ${field.maxLength} belgi` : field.type}</span>
            </li>
          ))}
          <li className="flex items-center justify-between gap-3 px-3 py-2">
            <span className="text-text">Ranglar, shrift, logo</span>
            <span className="text-faint">Brend toʻplami</span>
          </li>
        </ul>
      </div>

      {rows.length ? (
        <p className="text-[12px] text-faint">Kategoriyalar: {rows.join(" · ")}</p>
      ) : null}

      {showCta ? (
        <Link href={`/create/${template.id}?format=${encodeURIComponent(format)}`} className="btn w-full" data-variant="primary" style={{ height: 50, fontSize: 15 }}>
          Shablondan foydalanish <ArrowRight size={17} aria-hidden />
        </Link>
      ) : null}
      <p className="-mt-2 text-[12px] leading-relaxed text-faint">
        Render narxi hali oʻlchanmagan — taxminiy raqam koʻrsatilmaydi. Audio keyingi bosqichda qoʻshiladi.
      </p>
    </div>
  );
}
