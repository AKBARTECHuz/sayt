"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Download,
  Image as ImageIcon,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { FONT_IDS, FONTS } from "@freus/templates/fonts";
import { minSceneSec } from "@freus/templates/plan";
import { getTemplate } from "@freus/templates/registry";
import type { FontId, FormatId, Theme } from "@freus/templates";
import { VideoPlayer } from "@/components/VideoPlayer";
import { FormatIcon, Segmented } from "@/components/ui/Segmented";
import { totalFramesOf } from "@/lib/templates";
import { t } from "@/lib/i18n";
import type { TemplateMeta } from "@/lib/types";

const HEX = /^#([0-9a-fA-F]{6})$/;

interface Draft {
  content: Record<string, string | number>;
  theme: Theme;
  fontId: FontId;
  format: FormatId;
  logo: string | null;
  sceneDurations: number[];
}

function initialDraft(template: TemplateMeta): Draft {
  return {
    content: { ...template.demoData },
    theme: { ...template.theme },
    fontId: template.catalog.defaultFontId,
    format: template.formats.includes("16:9") ? "16:9" : (template.formats[0] as FormatId),
    logo: null,
    sceneDurations: template.scenes.map((scene) => scene.defaultSec),
  };
}

function scoreMeta(meta: TemplateMeta, draft: Draft) {
  const errors: Record<string, string> = {};
  for (const field of meta.fields) {
    const value = draft.content[field.key];
    if (field.type === "text") {
      const text = String(value ?? "");
      if (field.required && text.trim().length === 0) errors[field.key] = t.create.required;
      else if (field.maxLength && text.length > field.maxLength) {
        errors[field.key] = t.create.tooLong(field.maxLength);
      }
    }
    if (field.type === "number") {
      const numeric = typeof value === "number" ? value : Number(value);
      if (Number.isNaN(numeric)) errors[field.key] = t.create.required;
      else if (field.min !== undefined && numeric < field.min) errors[field.key] = `${field.min}–${field.max}`;
      else if (field.max !== undefined && numeric > field.max) errors[field.key] = `${field.min}–${field.max}`;
    }
  }
  return errors;
}

export function Customizer({ template }: { template: TemplateMeta }) {
  const storageKey = `freus-draft-v1:${template.id}`;
  const [draft, setDraft] = useState<Draft>(() => initialDraft(template));
  const [hydrated, setHydrated] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Draft>;
        setDraft((current) => ({
          content: { ...current.content, ...(parsed.content ?? {}) },
          theme: { ...current.theme, ...(parsed.theme ?? {}) },
          fontId: FONT_IDS.includes(parsed.fontId as FontId) ? (parsed.fontId as FontId) : current.fontId,
          format: template.formats.includes(parsed.format as FormatId) ? (parsed.format as FormatId) : current.format,
          logo: typeof parsed.logo === "string" ? parsed.logo : null,
          sceneDurations:
            Array.isArray(parsed.sceneDurations) && parsed.sceneDurations.length === current.sceneDurations.length
              ? parsed.sceneDurations.map((value) => Number(value) || 1)
              : current.sceneDurations,
        }));
      }
      const requested = new URLSearchParams(window.location.search).get("format");
      if (requested && template.formats.includes(requested as FormatId)) {
        setDraft((current) => ({ ...current, format: requested as FormatId }));
      }
    } catch {
      /* corrupted draft — fall back to defaults */
    }
    setHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(draft));
        setSavedAt(Date.now());
      } catch {
        /* storage full or blocked */
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [draft, hydrated, storageKey]);

  const fieldErrors = useMemo(() => scoreMeta(template, draft), [template, draft]);

  const sceneErrors = useMemo(() => {
    // Each scene's own copy (same rule the renderer enforces), not every field.
    const definition = getTemplate(template.id);
    const texts = definition ? definition.sceneTexts(draft.content) : template.scenes.map(() => []);
    return template.scenes.map((scene, index) => {
      const needed = minSceneSec(texts[index] ?? []);
      const given = draft.sceneDurations[index] ?? 0;
      return given + 0.001 < needed ? t.create.sceneTooShort(Number(needed.toFixed(1))) : null;
    });
  }, [template, draft.content, draft.sceneDurations]);

  const themeErrors = useMemo(() => {
    const result: Record<string, boolean> = {};
    for (const key of ["primary", "secondary", "accent"] as const) {
      result[key] = !HEX.test(draft.theme[key]);
    }
    return result;
  }, [draft.theme]);

  const hasErrors =
    Object.keys(fieldErrors).length > 0 ||
    sceneErrors.some(Boolean) ||
    Object.values(themeErrors).some(Boolean);

  const frames = totalFramesOf(draft.sceneDurations, template.transitionFrames);

  const update = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  const setContent = (key: string, value: string | number) =>
    setDraft((current) => ({ ...current, content: { ...current.content, [key]: value } }));

  const reset = () => {
    setDraft(initialDraft(template));
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
    showToast(t.create.resetDone);
  };

  const download = () => {
    const plan = {
      templateId: template.id,
      format: draft.format,
      content: draft.content,
      theme: draft.theme,
      fontId: draft.fontId,
      logo: draft.logo,
      sceneDurations: draft.sceneDurations,
      fps: 30,
      renderCost: "unmeasured",
    };
    const blob = new Blob([`${JSON.stringify(plan, null, 2)}\n`], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${template.id}-${draft.format.replace(":", "x")}-plan.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t.create.downloadDone);
  };

  const onLogo = async (file: File | undefined) => {
    if (!file) return;
    setLogoError(null);
    if (!["image/png", "image/webp"].includes(file.type)) {
      setLogoError(t.create.logoErrorType);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLogoError(t.create.logoErrorSize);
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      update({ logo: dataUrl });
    } catch {
      setLogoError(t.create.logoErrorRead);
    }
  };

  return (
    <div className="container-page py-8 md:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/templates/${template.id}`} className="btn" data-size="sm" data-variant="ghost">
          <ArrowLeft size={16} />
          {template.name}
        </Link>
        <div className="flex items-center gap-2 text-xs text-faint" aria-live="polite">
          {savedAt ? (
            <>
              <Check size={14} />
              {t.create.saved}
            </>
          ) : null}
        </div>
      </div>

      <header className="mt-6 max-w-2xl">
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight md:text-[36px]">
          {t.create.title}
        </h1>
        <p className="mt-2 text-sm text-muted">{t.create.subtitle}</p>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start">
        <div className="order-2 flex flex-col gap-6 lg:order-1">
          {/* ------------------------------------------------------------ content */}
          <section className="card p-5" aria-labelledby="content-heading">
            <h2 id="content-heading" className="text-sm font-semibold">
              {t.create.content}
            </h2>
            <div className="mt-4 grid gap-4">
              {template.fields.map((field) => {
                const value = draft.content[field.key] ?? "";
                const error = fieldErrors[field.key];
                const text = String(value);
                if (field.type === "number") {
                  return (
                    <label key={field.key} className="flex flex-col gap-1.5">
                      <span className="text-[13px] font-medium">{field.label}</span>
                      <input
                        type="number"
                        className="input"
                        value={Number(value)}
                        min={field.min}
                        max={field.max}
                        step={field.step ?? 1}
                        aria-invalid={Boolean(error)}
                        onChange={(event) => setContent(field.key, Number(event.target.value))}
                      />
                      {error ? <span className="text-xs" style={{ color: "var(--danger)" }}>{error}</span> : null}
                    </label>
                  );
                }
                const over = field.maxLength ? text.length > field.maxLength : false;
                return (
                  <label key={field.key} className="flex flex-col gap-1.5">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-[13px] font-medium">{field.label}</span>
                      {field.maxLength ? (
                        <span
                          className="text-[11px] tabular-nums"
                          style={{ color: over ? "var(--danger)" : "var(--text-faint)" }}
                        >
                          {text.length}/{field.maxLength}
                        </span>
                      ) : null}
                    </span>
                    {field.multiline ? (
                      <textarea
                        className="input"
                        rows={4}
                        value={text}
                        aria-invalid={Boolean(error)}
                        placeholder={field.placeholder}
                        onChange={(event) => setContent(field.key, event.target.value)}
                      />
                    ) : (
                      <input
                        className="input"
                        value={text}
                        aria-invalid={Boolean(error)}
                        placeholder={field.placeholder}
                        onChange={(event) => setContent(field.key, event.target.value)}
                      />
                    )}
                    {field.hint ? <span className="text-[11px] text-faint">{field.hint}</span> : null}
                    {error ? <span className="text-xs" style={{ color: "var(--danger)" }}>{error}</span> : null}
                  </label>
                );
              })}
            </div>
          </section>

          {/* ------------------------------------------------------------ brand */}
          <section className="card p-5" aria-labelledby="brand-heading">
            <h2 id="brand-heading" className="text-sm font-semibold">
              {t.create.brand}
            </h2>

            <p className="mt-4 text-[13px] font-medium">{t.create.brandColors}</p>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {(["primary", "secondary", "accent"] as const).map((key) => (
                <div key={key} className="flex flex-col gap-1.5">
                  <span className="text-[12px] text-muted">
                    {key === "primary" ? t.create.primary : key === "secondary" ? t.create.secondary : t.create.accent}
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={`${key} rang`}
                      value={HEX.test(draft.theme[key]) ? draft.theme[key] : "#000000"}
                      onChange={(event) =>
                        update({ theme: { ...draft.theme, [key]: event.target.value.toUpperCase() } })
                      }
                      className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-border bg-surface-2 p-1"
                    />
                    <input
                      className="input"
                      value={draft.theme[key]}
                      aria-invalid={themeErrors[key]}
                      onChange={(event) =>
                        update({ theme: { ...draft.theme, [key]: event.target.value.toUpperCase() } })
                      }
                    />
                  </div>
                  {themeErrors[key] ? (
                    <span className="text-[11px]" style={{ color: "var(--danger)" }}>
                      #RRGGBB
                    </span>
                  ) : null}
                </div>
              ))}
            </div>

            <label className="mt-5 flex flex-col gap-1.5">
              <span className="text-[13px] font-medium">{t.create.font}</span>
              <select
                className="input"
                value={draft.fontId}
                onChange={(event) => update({ fontId: event.target.value as FontId })}
              >
                {FONT_IDS.map((id) => (
                  <option key={id} value={id}>
                    {FONTS[id].label}
                  </option>
                ))}
              </select>
            </label>

            <div className="mt-5">
              <span className="text-[13px] font-medium">{t.create.logo}</span>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className="btn"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload size={16} />
                  {t.create.logoUpload}
                </button>
                {draft.logo ? (
                  <button
                    type="button"
                    className="btn"
                    data-variant="ghost"
                    onClick={() => update({ logo: null })}
                  >
                    <Trash2 size={16} />
                    {t.create.logoRemove}
                  </button>
                ) : null}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/webp"
                  className="sr-only"
                  onChange={(event) => void onLogo(event.target.files?.[0])}
                />
                {draft.logo ? (
                  <img
                    src={draft.logo}
                    alt="Yuklangan logo koʻrinishi"
                    className="h-10 w-auto rounded border border-border object-contain px-2"
                    style={{ background: "var(--surface-2)" }}
                  />
                ) : (
                  <span className="flex items-center gap-1.5 text-xs text-faint">
                    <ImageIcon size={14} />
                    {t.create.logoHint}
                  </span>
                )}
              </div>
              {logoError ? (
                <p className="mt-2 text-xs" style={{ color: "var(--danger)" }} role="alert">
                  {logoError}
                </p>
              ) : null}
            </div>
          </section>

          {/* ------------------------------------------------------------ format + timing */}
          <section className="card p-5" aria-labelledby="format-heading">
            <h2 id="format-heading" className="text-sm font-semibold">
              {t.create.format}
            </h2>
            <Segmented
              label={t.create.format}
              value={draft.format}
              onChange={(item) => update({ format: item })}
              stacked
              className="mt-3"
              options={template.formats.map((item) => ({ value: item, label: item, icon: <FormatIcon format={item} /> }))}
            />

            <div className="mt-6 flex items-baseline justify-between">
              <h3 className="text-sm font-semibold">{t.create.timing}</h3>
              <span className="text-xs tabular-nums text-faint">
                {(frames / 30).toFixed(1)}s
              </span>
            </div>
            <p className="mt-1 text-xs text-faint">{t.create.timingHint}</p>
            <div className="mt-3 flex flex-col gap-3">
              {template.scenes.map((scene, index) => (
                <div key={scene.id} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-4">
                    <label htmlFor={`dur-${scene.id}`} className="text-[13px] text-muted">{scene.label}</label>
                    <span className="text-[13px] font-semibold tabular-nums text-text">
                      {(draft.sceneDurations[index] ?? scene.defaultSec).toFixed(1)} sek.
                    </span>
                  </div>
                  {(() => {
                    const value = draft.sceneDurations[index] ?? scene.defaultSec;
                    const fill = ((value - 1) / (12 - 1)) * 100;
                    return (
                      <input
                        id={`dur-${scene.id}`}
                        type="range"
                        className="range"
                        min={1}
                        max={12}
                        step={0.1}
                        value={value}
                        style={{ ["--fill" as string]: `${fill}%` }}
                        onChange={(event) => {
                          const next = [...draft.sceneDurations];
                          next[index] = Number(event.target.value);
                          update({ sceneDurations: next });
                        }}
                        aria-valuetext={`${value.toFixed(1)} soniya`}
                      />
                    );
                  })()}
                  {sceneErrors[index] ? (
                    <span className="text-[11px]" style={{ color: "var(--danger)" }}>
                      {sceneErrors[index]}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </section>

          <div className="hidden gap-3 lg:flex">
            <button type="button" className="btn" data-variant="primary" onClick={download}>
              <Download size={16} />
              {t.create.download}
            </button>
            <button type="button" className="btn" onClick={reset}>
              <RotateCcw size={16} />
              {t.create.restore}
            </button>
          </div>
          <p className="hidden text-xs text-faint lg:block">{t.create.renderNote}</p>
        </div>

        {/* ------------------------------------------------------------ preview */}
        <div className="order-1 lg:order-2 lg:sticky lg:top-24">
          <div className="card overflow-hidden p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="eyebrow">{t.create.preview}</span>
              <span className="badge" data-tone="accent">
                {draft.format}
              </span>
            </div>
            <div style={{ maxWidth: draft.format === "9:16" ? 380 : "100%", marginInline: "auto" }}>
              <VideoPlayer
                templateId={template.id}
                name={template.name}
                format={draft.format}
                content={draft.content}
                theme={draft.theme}
                fontId={draft.fontId}
                logo={draft.logo}
                sceneDurations={draft.sceneDurations}
                durationInFrames={frames}
              />
            </div>
            {hasErrors ? (
              <p className="mt-3 text-xs" style={{ color: "var(--danger)" }} role="status">
                {t.create.invalid}
              </p>
            ) : (
              <p className="mt-3 text-xs text-faint">{t.create.info}</p>
            )}
          </div>
        </div>
      </div>

      <div className="sticky-cta mt-6 flex gap-2 lg:hidden">
        <button type="button" className="btn flex-1" data-variant="primary" onClick={download}>
          <Download size={16} />
          {t.create.download}
        </button>
        <button type="button" className="btn" data-size="icon" onClick={reset} aria-label={t.create.restore}>
          <RotateCcw size={16} />
        </button>
      </div>

      {toast ? (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-border-strong px-4 py-2 text-sm"
          style={{ background: "var(--surface-3)", boxShadow: "var(--shadow-md)" }}
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
