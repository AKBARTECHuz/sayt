"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { FormatId } from "@freus/templates";
import { TemplateCard } from "./TemplateCard";
import { t } from "@/lib/i18n";
import type { TemplateMeta } from "@/lib/types";
import { CATEGORY_ORDER } from "@/lib/templates";

const FORMATS: FormatId[] = ["9:16", "16:9", "1:1", "4:5"];

type DurationFilter = "any" | "short" | "medium" | "long";
type StyleFilter = "any" | "dark" | "light";

const luminance = (hex: string): number => {
  const value = hex.replace("#", "");
  const rgb = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);
  return 0.2126 * (rgb[0] ?? 0) + 0.7152 * (rgb[1] ?? 0) + 0.0722 * (rgb[2] ?? 0);
};

export function Gallery({ templates }: { templates: TemplateMeta[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [format, setFormat] = useState<FormatId>("9:16");
  const [duration, setDuration] = useState<DurationFilter>("any");
  const [style, setStyle] = useState<StyleFilter>("any");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const categories = useMemo(
    () =>
      CATEGORY_ORDER.filter((name) => templates.some((template) => template.category === name)).concat(
        templates
          .map((template) => template.category)
          .filter((name) => !CATEGORY_ORDER.includes(name)),
      ),
    [templates],
  );

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return templates.filter((template) => {
      if (category !== "all" && template.category !== category) return false;
      if (!template.formats.includes(format)) return false;
      if (duration === "short" && template.defaultDurationSec > 12) return false;
      if (duration === "medium" && (template.defaultDurationSec <= 12 || template.defaultDurationSec > 16)) return false;
      if (duration === "long" && template.defaultDurationSec <= 16) return false;
      if (style !== "any") {
        const light = luminance(template.theme.primary) > 0.42;
        if (style === "light" && !light) return false;
        if (style === "dark" && light) return false;
      }
      if (!needle) return true;
      const haystack = [
        template.name,
        template.category,
        template.description,
        ...template.tags,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [templates, query, category, format, duration, style]);

  const activeFilters =
    (category !== "all" ? 1 : 0) +
    (duration !== "any" ? 1 : 0) +
    (style !== "any" ? 1 : 0);

  const reset = () => {
    setQuery("");
    setCategory("all");
    setDuration("any");
    setStyle("any");
  };

  const filterControls = (
    <>
      <fieldset>
        <legend className="eyebrow mb-3">{t.gallery.format}</legend>
        <div className="flex flex-wrap gap-2">
          {FORMATS.map((item) => (
            <button
              key={item}
              type="button"
              className="chip"
              data-active={format === item}
              onClick={() => setFormat(item)}
              aria-pressed={format === item}
            >
              {item}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className="eyebrow mb-3">{t.gallery.duration}</legend>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["any", t.gallery.durationAny],
              ["short", t.gallery.durationShort],
              ["medium", t.gallery.durationMedium],
              ["long", t.gallery.durationLong],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className="chip"
              data-active={duration === value}
              onClick={() => setDuration(value)}
              aria-pressed={duration === value}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className="eyebrow mb-3">{t.gallery.style}</legend>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["any", t.gallery.styleAny],
              ["dark", t.gallery.styleDark],
              ["light", t.gallery.styleLight],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className="chip"
              data-active={style === value}
              onClick={() => setStyle(value)}
              aria-pressed={style === value}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
    </>
  );

  return (
    <div className="container-page py-10 md:py-14">
      <header className="max-w-3xl">
        <p className="eyebrow mb-3">FREUS AI · 10 shablon · 4 format</p>
        <h1 className="text-[32px] font-semibold leading-[1.1] tracking-tight md:text-[48px]">
          {t.gallery.title}
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted md:text-[16px]">
          {t.gallery.subtitle}
        </p>
      </header>

      <div className="mt-8 flex flex-col gap-4">
        <div className="flex gap-2">
          <label className="relative flex-1">
            <span className="sr-only">{t.gallery.search}</span>
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint"
              aria-hidden
            />
            <input
              type="search"
              className="input pl-11"
              placeholder={t.gallery.searchPlaceholder}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="btn lg:hidden"
            data-size="icon"
            aria-label={t.gallery.filters}
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen(true)}
          >
            <SlidersHorizontal size={18} />
          </button>
        </div>

        <div className="scroll-x -mx-1 flex gap-2 px-1 py-1" role="tablist" aria-label={t.gallery.categories}>
          <button
            type="button"
            className="chip"
            data-active={category === "all"}
            onClick={() => setCategory("all")}
            aria-pressed={category === "all"}
            role="tab"
            aria-selected={category === "all"}
          >
            {t.gallery.all}
          </button>
          {categories.map((name) => (
            <button
              key={name}
              type="button"
              className="chip"
              data-active={category === name}
              onClick={() => setCategory(name)}
              aria-pressed={category === name}
              role="tab"
              aria-selected={category === name}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted" aria-live="polite">
            {t.gallery.results(results.length)}
          </p>
          {(activeFilters > 0 || query) && (
            <button type="button" className="btn" data-size="sm" data-variant="ghost" onClick={reset}>
              <X size={14} />
              {t.gallery.clear}
            </button>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden lg:block" aria-label={t.gallery.filters}>
          <div className="card sticky top-24 p-5">
            <div className="mb-5 flex items-center gap-2">
              <SlidersHorizontal size={16} className="text-faint" aria-hidden />
              <span className="text-sm font-semibold">{t.gallery.filters}</span>
            </div>
            {filterControls}
          </div>
        </aside>

        <div>
          {results.length === 0 ? (
            <div className="card flex flex-col items-center gap-4 px-6 py-16 text-center">
              <div
                aria-hidden
                className="grid h-12 w-12 place-items-center rounded-full"
                style={{ background: "var(--surface-2)" }}
              >
                <Search size={20} className="text-faint" />
              </div>
              <div>
                <h2 className="text-[18px] font-semibold">{t.gallery.emptyTitle}</h2>
                <p className="mt-1 text-sm text-muted">{t.gallery.emptyBody}</p>
              </div>
              <button type="button" className="btn" onClick={reset}>
                {t.gallery.emptyAction}
              </button>
            </div>
          ) : (
            <div className="grid-cards">
              {results.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  format={format}
                  activePreview={previewId}
                  onPreview={setPreviewId}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {sheetOpen ? (
        <div className="lg:hidden">
          <div className="sheet-backdrop" onClick={() => setSheetOpen(false)} aria-hidden />
          <div className="sheet" role="dialog" aria-modal="true" aria-label={t.gallery.filters}>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-[18px] font-semibold">{t.gallery.filters}</h2>
              <button
                type="button"
                className="btn"
                data-size="icon-sm"
                data-variant="ghost"
                aria-label={t.common.close}
                onClick={() => setSheetOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            {filterControls}
            <button type="button" className="btn mt-6 w-full" data-variant="primary" onClick={() => setSheetOpen(false)}>
              {t.gallery.apply} · {t.gallery.results(results.length)}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
