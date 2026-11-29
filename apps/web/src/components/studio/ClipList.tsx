"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Copy, GripVertical, Trash2 } from "lucide-react";
import { getTemplate } from "@freus/templates/registry";
import { minSceneSec } from "@freus/templates/plan";
import type { FormatId } from "@freus/templates/types";
import type { TemplateMeta } from "@/lib/types";
import type { StudioClip } from "./project";
import { useT } from "@/lib/i18n";

export function ClipList({
  clips,
  metaById,
  templates,
  format,
  issues,
  activeId,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
  onReplace,
  onFocus,
}: {
  clips: StudioClip[];
  metaById: Map<string, TemplateMeta>;
  templates: TemplateMeta[];
  format: FormatId;
  issues: Set<string>;
  activeId: string | null;
  onChange: (id: string, patch: Partial<StudioClip>, coalesceKey?: string) => void;
  onMove: (from: number, to: number) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
  onReplace: (id: string, templateId: string) => void;
  onFocus: (id: string) => void;
}) {
  const tr = useT();
  const [open, setOpen] = useState<string | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  return (
    <ol className="flex flex-col gap-2.5">
      {clips.map((clip, index) => {
        const meta = metaById.get(clip.templateId);
        const def = getTemplate(clip.templateId);
        if (!meta || !def) return null;
        const expanded = open === clip.id;
        const seconds = clip.sceneDurations.reduce((a, b) => a + b, 0);
        const texts = def.sceneTexts(clip.content);
        const unsupported = !meta.formats.includes(format);
        return (
          <li
            key={clip.id}
            draggable
            onDragStart={(event) => {
              setDrag(index);
              event.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setOver(index);
            }}
            onDragLeave={() => setOver((current) => (current === index ? null : current))}
            onDrop={(event) => {
              event.preventDefault();
              if (drag !== null && drag !== index) onMove(drag, index);
              setDrag(null);
              setOver(null);
            }}
            onDragEnd={() => {
              setDrag(null);
              setOver(null);
            }}
            className="rounded-[14px] border bg-[var(--surface-2)] transition-colors"
            style={{
              borderColor: over === index && drag !== index ? "var(--accent)" : activeId === clip.id ? "var(--border-strong)" : "var(--border)",
              opacity: drag === index ? 0.5 : 1,
            }}
          >
            <div className="flex items-center gap-3 p-2.5">
              <span className="hidden cursor-grab text-[var(--text-faint)] sm:block" aria-hidden>
                <GripVertical size={16} />
              </span>
              <button
                type="button"
                onClick={() => onFocus(clip.id)}
                className="relative aspect-video w-[96px] shrink-0 overflow-hidden rounded-[8px] bg-black"
                aria-label={tr("{n}-sahnani koʻrish", { n: index + 1 })}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={meta.media.poster} alt="" className="h-full w-full object-cover" loading="lazy" />
                <span className="absolute left-1 top-1 rounded-[6px] bg-black/70 px-1.5 text-[11px] font-semibold tabular-nums">{index + 1}</span>
              </button>
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpen(expanded ? null : clip.id)} aria-expanded={expanded}>
                <span className="block truncate text-[14px] font-semibold">{meta.name}</span>
                <span className="block truncate text-[12px] text-muted">{clip.purpose || tr("Sahna")}</span>
                <span className="mt-0.5 flex items-center gap-2 text-[12px] tabular-nums text-faint">
                  {seconds.toFixed(1)} s · {tr("{n} qism", { n: meta.scenes.length })}
                  {issues.has(clip.id) || unsupported ? <span style={{ color: "var(--danger)" }}>· {tr("tuzatish kerak")}</span> : null}
                </span>
              </button>
              <div className="flex shrink-0 items-center gap-0.5">
                <button type="button" className="btn" data-size="icon" data-variant="ghost" aria-label={tr("Yuqoriga")} disabled={index === 0} onClick={() => onMove(index, index - 1)}>
                  <ChevronUp size={16} />
                </button>
                <button type="button" className="btn" data-size="icon" data-variant="ghost" aria-label={tr("Pastga")} disabled={index === clips.length - 1} onClick={() => onMove(index, index + 1)}>
                  <ChevronDown size={16} />
                </button>
              </div>
            </div>

            {expanded ? (
              <div className="border-t border-[var(--border)] p-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] text-muted">{tr("Shablon")}</span>
                    <select className="input" value={clip.templateId} onChange={(event) => onReplace(clip.id, event.target.value)}>
                      {templates
                        .filter((t) => t.formats.includes(format) || t.id === clip.templateId)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <div className="flex gap-2">
                    <button type="button" className="btn" data-size="sm" onClick={() => onDuplicate(clip.id)}>
                      <Copy size={14} /> {tr("Nusxa")}
                    </button>
                    <button type="button" className="btn" data-size="sm" onClick={() => onRemove(clip.id)}>
                      <Trash2 size={14} /> {tr("Oʻchirish")}
                    </button>
                  </div>
                </div>

                <label className="mt-3 flex flex-col gap-1.5">
                  <span className="text-[12px] text-muted">{tr("Sahna vazifasi")}</span>
                  <input
                    className="input"
                    value={clip.purpose}
                    maxLength={80}
                    onChange={(event) => onChange(clip.id, { purpose: event.target.value }, `purpose:${clip.id}`)}
                  />
                </label>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {meta.fields.map((field) => {
                    const value = clip.content[field.key] ?? "";
                    if (field.type === "number") {
                      return (
                        <label key={field.key} className="flex flex-col gap-1.5">
                          <span className="text-[12px] font-medium">{field.label}</span>
                          <input
                            type="number"
                            className="input"
                            value={Number(value)}
                            min={field.min}
                            max={field.max}
                            onChange={(event) =>
                              onChange(clip.id, { content: { ...clip.content, [field.key]: Number(event.target.value) } }, `f:${clip.id}:${field.key}`)
                            }
                          />
                        </label>
                      );
                    }
                    const text = String(value);
                    const over = field.maxLength ? text.length > field.maxLength : false;
                    const empty = field.required && text.trim().length === 0;
                    return (
                      <label key={field.key} className="flex flex-col gap-1.5">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="text-[12px] font-medium">{field.label}</span>
                          {field.maxLength ? (
                            <span className="text-[11px] tabular-nums" style={{ color: over ? "var(--danger)" : "var(--text-faint)" }}>
                              {text.length}/{field.maxLength}
                            </span>
                          ) : null}
                        </span>
                        <input
                          className="input"
                          value={text}
                          aria-invalid={over || empty}
                          placeholder={field.placeholder ?? field.hint}
                          onChange={(event) =>
                            onChange(clip.id, { content: { ...clip.content, [field.key]: event.target.value } }, `f:${clip.id}:${field.key}`)
                          }
                        />
                      </label>
                    );
                  })}
                </div>

                <p className="mt-5 text-[12px] font-semibold">{tr("Qismlar vaqti")}</p>
                <div className="mt-2 flex flex-col gap-3">
                  {meta.scenes.map((scene, si) => {
                    const value = clip.sceneDurations[si] ?? scene.defaultSec;
                    const min = minSceneSec(texts[si] ?? []);
                    const fill = ((value - 1) / (12 - 1)) * 100;
                    return (
                      <div key={scene.id} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-3 text-[12px]">
                          <label htmlFor={`d-${clip.id}-${si}`} className="text-muted">
                            {scene.label}
                          </label>
                          <span className="tabular-nums" style={{ color: value + 0.001 < min ? "var(--danger)" : "var(--text)" }}>
                            {value.toFixed(1)} s{value + 0.001 < min ? ` · kamida ${min} s` : ""}
                          </span>
                        </div>
                        <input
                          id={`d-${clip.id}-${si}`}
                          type="range"
                          className="range"
                          min={1}
                          max={12}
                          step={0.1}
                          value={value}
                          style={{ ["--fill" as string]: `${fill}%` }}
                          onChange={(event) => {
                            const next = [...clip.sceneDurations];
                            next[si] = Number(event.target.value);
                            onChange(clip.id, { sceneDurations: next }, `d:${clip.id}:${si}`);
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
