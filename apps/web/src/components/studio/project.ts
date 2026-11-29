"use client";

/**
 * Client-side project logic for the studio: clip timing, duration fitting and
 * the pre-render quality check. Uses the real template definitions.
 */
import { getTemplate } from "@freus/templates/registry";
import { minSceneSec, readTimeIssues, transitionFrames } from "@freus/templates/plan";
import { CLIP_TRANSITION_FRAMES, projectFrames, type ProjectClip } from "@freus/templates/ProjectVideo";
import type { FormatId, Theme } from "@freus/templates/types";
import type { TemplateMeta } from "@/lib/types";

export interface StudioClip extends ProjectClip {
  purpose: string;
}

const MAX_SCENE_SEC = 12;
const HEX = /^#([0-9a-fA-F]{6})$/;

export function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function clipFromTemplate(meta: TemplateMeta, purpose = "Namuna matn — oʻzingizga moslang"): StudioClip {
  return {
    id: uid(),
    templateId: meta.id,
    content: { ...meta.demoData },
    sceneDurations: meta.scenes.map((scene) => scene.defaultSec),
    purpose,
  };
}

export function projectSeconds(clips: ProjectClip[]): number {
  return clips.length ? projectFrames(clips) / 30 : 0;
}

export type FitStatus = "ok" | "short" | "long" | "empty";

/**
 * Spreads a target length across every scene of every clip, in proportion to
 * the template's own pacing, never below a scene's reading time and never
 * above 12 s per scene or the template's maximum length.
 */
export function fitDurations<T extends ProjectClip>(clips: T[], targetSec: number): { clips: T[]; status: FitStatus } {
  if (clips.length === 0) return { clips, status: "empty" };
  type Slot = { clip: number; scene: number; min: number; max: number; w: number };
  const slots: Slot[] = [];
  let overheadFrames = CLIP_TRANSITION_FRAMES * Math.max(0, clips.length - 1);
  clips.forEach((clip, ci) => {
    const def = getTemplate(clip.templateId);
    if (!def) return;
    const texts = def.sceneTexts(clip.content);
    const weights = def.scenes.map((s) => s.defaultSec);
    const sumW = weights.reduce((a, b) => a + b, 0) || 1;
    overheadFrames += transitionFrames(def.transition) * Math.max(0, def.scenes.length - 1);
    def.scenes.forEach((scene, si) => {
      const min = Math.max(1.5, minSceneSec(texts[si] ?? []));
      const share = def.maxDurationSec * ((weights[si] ?? 1) / sumW) + 0.4;
      const max = Math.max(min, Math.min(MAX_SCENE_SEC, share));
      slots.push({ clip: ci, scene: si, min, max, w: scene.defaultSec });
    });
  });
  const need = targetSec + overheadFrames / 30;
  const total = (k: number) => slots.reduce((sum, s) => sum + Math.min(s.max, Math.max(s.min, k * s.w)), 0);
  const sumMin = slots.reduce((a, s) => a + s.min, 0);
  const sumMax = slots.reduce((a, s) => a + s.max, 0);
  let k = 1;
  let status: FitStatus = "ok";
  if (sumMax < need - 0.05) {
    k = 1000;
    status = "short";
  } else if (sumMin > need + 0.05) {
    k = 0;
    status = "long";
  } else {
    let lo = 0;
    let hi = 100;
    for (let i = 0; i < 60; i += 1) {
      const mid = (lo + hi) / 2;
      if (total(mid) < need) lo = mid;
      else hi = mid;
    }
    k = hi;
  }
  const next = clips.map((clip) => ({ ...clip, sceneDurations: [...clip.sceneDurations] }));
  for (const s of slots) {
    const value = Math.min(s.max, Math.max(s.min, k * s.w));
    const rounded = value <= s.min + 0.001 ? Math.ceil(value * 10) / 10 : Math.round(value * 10) / 10;
    const target = next[s.clip];
    if (target) target.sceneDurations[s.scene] = rounded;
  }
  return { clips: next, status };
}

export interface CheckItem {
  level: "ok" | "warn" | "error";
  text: string;
  clipId?: string;
}

export function checkProject(input: {
  clips: StudioClip[];
  format: FormatId;
  theme: Theme;
  targetSec: number;
  metaById: Map<string, TemplateMeta>;
  /** Translator for the interface language; Uzbek when omitted. */
  t?: (text: string, vars?: Record<string, string | number>) => string;
}): CheckItem[] {
  const items: CheckItem[] = [];
  const { clips, format, theme, targetSec, metaById } = input;
  const t = input.t ?? ((text: string, vars?: Record<string, string | number>) => (vars ? text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? "")) : text));
  if (clips.length === 0) {
    items.push({ level: "error", text: t("Hali sahna yoʻq — AI bilan yarating yoki shablon qoʻshing.") });
    return items;
  }
  let clean = true;
  clips.forEach((clip, index) => {
    const def = getTemplate(clip.templateId);
    const meta = metaById.get(clip.templateId);
    const name = `${index + 1}. ${meta?.name ?? clip.templateId}`;
    if (!def || !meta) {
      items.push({ level: "error", text: t("{name}: shablon topilmadi.", { name }), clipId: clip.id });
      clean = false;
      return;
    }
    if (!meta.formats.includes(format)) {
      items.push({ level: "error", text: t("{name}: {format} formatini qoʻllamaydi — boshqa shablon tanlang.", { name, format }), clipId: clip.id });
      clean = false;
    }
    const parsed = def.schema.safeParse(clip.content);
    if (!parsed.success) {
      const labels = new Set(
        parsed.error.issues.map((issue) => {
          const key = String(issue.path[0] ?? "");
          return meta.fields.find((f) => f.key === key)?.label ?? key;
        }),
      );
      items.push({ level: "error", text: t("{name}: toʻldiring yoki qisqartiring — {fields}.", { name, fields: [...labels].join(", ") }), clipId: clip.id });
      clean = false;
    }
    const issues = readTimeIssues(def, clip.content, clip.sceneDurations);
    if (issues.length > 0) {
      items.push({
        level: "error",
        text: t("{name}: matn oʻqib ulgurilmaydi — {fields}.", {
          name,
          fields: issues.map((i) => t("{label} kamida {sec} s", { label: i.label, sec: i.minSec })).join(", "),
        }),
        clipId: clip.id,
      });
      clean = false;
    }
  });
  if (clean) items.push({ level: "ok", text: t("Barcha matnlar toʻliq, uzunligi va oʻqish vaqti meʼyorda.") });
  const badColors = (["primary", "secondary", "accent"] as const).filter((key) => !HEX.test(theme[key]));
  if (badColors.length) items.push({ level: "error", text: t("Brend ranglari #RRGGBB koʻrinishida boʻlishi kerak.") });
  else items.push({ level: "ok", text: t("Brend ranglari va shrift barcha sahnalarda bir xil.") });
  const seconds = projectSeconds(clips);
  const drift = Math.abs(seconds - targetSec) / targetSec;
  if (drift > 0.15) {
    items.push({
      level: "warn",
      text:
        seconds < targetSec
          ? t("Video {sec} s — {target} s uchun sahnalar kam. AI bilan qayta yarating yoki sahna qoʻshing.", { sec: Math.round(seconds), target: targetSec })
          : t("Video {sec} s — {target} s dan uzun. Ortiqcha sahnani olib tashlang.", { sec: Math.round(seconds), target: targetSec }),
    });
  } else {
    items.push({ level: "ok", text: t("Davomiylik {sec} s — tanlangan {target} s ga mos.", { sec: Math.round(seconds), target: targetSec }) });
  }
  return items;
}
