/**
 * Template kit — shared layout + typography motion for the catalog templates.
 *
 * Layout: every scene is a vertical *stack* of fields. Each field is fitted
 * with the house text engine, then the stack is measured with the real line
 * heights and anchored (center / lower / upper) inside a region. Fields never
 * overlap and never leave the safe area, in every format, for demo and stress
 * data alike. Templates only design what sits *around* the text.
 */
import React from "react";
import { z } from "zod";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { INK, PAPER, contrastRatio, withAlpha } from "./color";
import { minFontSize } from "./formats";
import { measureText } from "./text-metrics";
import { TextBlock } from "./components";
import { makeContext, sceneLayout, shape, str, text, usedHeight } from "./layout";
import type { LayoutContext } from "./layout";
import { EASE_OUT, progress, springIn } from "./motion";
import { minSceneSec } from "./plan";
import type {
  Box,
  CatalogInfo,
  FieldDef,
  FormatId,
  LayoutBox,
  LayoutInput,
  SceneComponentProps,
  SceneLayout,
  SceneSpec,
  TemplateContent,
  TemplateDefinition,
  TextBox,
  TextRole,
  Theme,
  TransitionKind,
} from "./types";

export interface Palette {
  base: string;
  ink: string;
  soft: string;
  accent: string;
}

export interface StackItem {
  key: string;
  role: TextRole;
  weight?: number;
  maxFontSize?: number;
  maxLines?: number;
  uppercase?: boolean;
  letterSpacing?: number;
  lineHeight?: number;
  tone?: "ink" | "soft" | "accent";
  /** Share of the region height this field may use. */
  share?: number;
  /** Render as a call-to-action plate. */
  cta?: boolean;
}

export type Anchor = "center" | "lower" | "upper";

export interface StackSpec {
  align?: "left" | "center";
  anchor?: Anchor | ((sceneIndex: number) => Anchor);
  /** Stack width as a share of the region, wide / tall formats. */
  width?: { wide: number; tall: number };
  /** Area the stack lives in (defaults to the safe area). */
  region?: (ctx: LayoutContext) => Box;
  scenes: StackItem[][];
}

const DEFAULT_SHARE: Record<TextRole, number> = {
  display: 0.42,
  heading: 0.3,
  body: 0.26,
  caption: 0.08,
};

/** Ink with the higher contrast on a background (true WCAG crossover). */
export function bestInk(bg: string): string {
  return contrastRatio(INK, bg) >= contrastRatio(PAPER, bg) ? INK : PAPER;
}

/** CTA plate sized to its label: never narrower than the label + padding. */
export function ctaGeometry(
  ctx: LayoutContext,
  region: Box,
  label: string,
  item: StackItem,
): { w: number; h: number; font: number; pad: number } {
  const lh = LINE_HEIGHT_CTA;
  const min = minFontSize(item.role);
  const h = Math.round(Math.max(ctx.shortSide * 0.09, min * lh + 30));
  const font = Math.max(min, Math.min(item.maxFontSize ?? 52, Math.round((h - 26) / lh)));
  const pad = Math.round(h * 0.45);
  const weight = item.weight ?? 700;
  const measure = (size: number) =>
    measureText(item.uppercase ? label.toUpperCase() : label, size, { weight, fontId: ctx.fontId, uppercase: item.uppercase });
  // Shrink the font (not below the minimum) until the label fits the region.
  let size = font;
  while (size > min && measure(size) + pad * 2 > region.w) size -= 1;
  const wide = ctx.width > ctx.height;
  const floor = region.w * (wide ? 0.26 : 0.46);
  const w = Math.min(region.w, Math.max(floor, Math.ceil(measure(size)) + pad * 2 + 2));
  return { w: Math.round(w), h, font: size, pad };
}

const LINE_HEIGHT_CTA = 1.3;

export function buildStack(
  input: LayoutInput,
  prefix: string,
  spec: StackSpec,
  palette: Palette,
  extra?: (ctx: LayoutContext, boxes: LayoutBox[]) => LayoutBox[],
): SceneLayout {
  const sceneId = `${prefix}-${input.sceneIndex + 1}`;
  const ctx = makeContext(input, sceneId);
  const region = spec.region?.(ctx) ?? ctx.safe;
  const wide = ctx.width > ctx.height;
  const align = spec.align ?? "center";
  const widthShare = wide ? spec.width?.wide ?? 0.8 : spec.width?.tall ?? 1;
  const w = region.w * widthShare;
  const x = align === "center" ? region.x + (region.w - w) / 2 : region.x;
  const gap = Math.round(ctx.shortSide * 0.028);
  const items = spec.scenes[input.sceneIndex] ?? [];

  const color = (tone: StackItem["tone"]) =>
    tone === "soft" ? palette.soft : tone === "accent" ? palette.accent : palette.ink;

  // Pass 1 — fit each field at the top of the region and measure it.
  const fitted: { box: TextBox; height: number; plate?: Box }[] = [];
  for (const item of items) {
    const value = str(input.content, item.key);
    if (item.cta) {
      const size = ctaGeometry(ctx, { ...region, w }, value, item);
      const px = align === "center" ? x + (w - size.w) / 2 : x;
      const pad = size.pad;
      const box = text(ctx, {
        id: item.key,
        box: { x: px + pad, y: region.y, w: size.w - pad * 2, h: size.h },
        text: value,
        role: item.role,
        weight: item.weight ?? 700,
        color: bestInk(palette.accent),
        bg: palette.accent,
        align: "center",
        verticalAlign: "center",
        maxFontSize: size.font,
        lineHeight: LINE_HEIGHT_CTA,
        maxLines: 1,
        uppercase: item.uppercase,
        letterSpacing: item.letterSpacing ?? 0,
      });
      fitted.push({ box, height: size.h, plate: { x: px, y: region.y, w: size.w, h: size.h } });
      continue;
    }
    const share = item.share ?? DEFAULT_SHARE[item.role];
    const box = text(ctx, {
      id: item.key,
      box: { x, y: region.y, w, h: Math.floor(region.h * share) },
      text: value,
      role: item.role,
      weight: item.weight,
      color: color(item.tone),
      bg: palette.base,
      align,
      maxFontSize: item.maxFontSize,
      maxLines: item.maxLines,
      uppercase: item.uppercase,
      letterSpacing: item.letterSpacing,
      lineHeight: item.lineHeight,
    });
    const height = Math.ceil(usedHeight(box));
    fitted.push({ box: { ...box, h: Math.max(height, 1) }, height });
  }

  // Pass 2 — anchor the measured stack inside the region.
  const total = fitted.reduce((sum, f) => sum + f.height, 0) + gap * Math.max(0, fitted.length - 1);
  const anchor =
    typeof spec.anchor === "function" ? spec.anchor(input.sceneIndex) : spec.anchor ?? "center";
  let y =
    anchor === "upper"
      ? region.y
      : anchor === "lower"
        ? region.y + region.h - total
        : region.y + (region.h - total) / 2;
  y = Math.max(region.y, Math.round(y));

  const boxes: LayoutBox[] = [];
  for (const f of fitted) {
    if (f.plate) {
      boxes.push(shape(`${f.box.id}Plate`, { ...f.plate, y }, { fill: palette.accent }));
      boxes.push({ ...f.box, y });
    } else {
      boxes.push({ ...f.box, y });
    }
    y += f.height + gap;
  }
  const all = extra ? [...boxes, ...extra(ctx, boxes)] : boxes;
  return sceneLayout(ctx, sceneId, palette.base, all, {
    accent: palette.accent,
    ink: palette.ink,
    soft: palette.soft,
  });
}

// ---------------------------------------------------------------------------
// Template factory
// ---------------------------------------------------------------------------

export interface StackTemplateOptions {
  id: string;
  name: string;
  category: string;
  description: string;
  tags: string[];
  formats?: FormatId[];
  scenes: SceneSpec[];
  fields: FieldDef[];
  demo: TemplateContent;
  stress: TemplateContent;
  thumbnailFrame: number;
  theme: Theme;
  transition: TransitionKind;
  stack: StackSpec;
  palette: (theme: Theme, sceneIndex: number) => Palette;
  Scene: React.ComponentType<SceneComponentProps>;
  catalog: CatalogInfo;
  minDurationSec?: number;
  maxDurationSec?: number;
}

export function stackTemplate(options: StackTemplateOptions): TemplateDefinition {
  // Scene defaults never fall below the read time of the demo copy.
  const scenes = options.scenes.map((scene, index) => {
    const texts = (options.stack.scenes[index] ?? []).map((item) => str(options.demo, item.key));
    const minSec = minSceneSec(texts);
    return { ...scene, defaultSec: Number(Math.max(scene.defaultSec, Math.ceil(minSec * 10) / 10).toFixed(1)) };
  });
  options = { ...options, scenes };
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const field of options.fields) {
    shape[field.key] = z.string().min(1).max(field.maxLength ?? 120);
  }
  const defaultDurationSec = Number(
    options.scenes.reduce((sum, scene) => sum + scene.defaultSec, 0).toFixed(1),
  );
  return {
    id: options.id,
    name: options.name,
    category: options.category,
    description: options.description,
    tags: options.tags,
    supportedFormats: options.formats ?? ["16:9", "9:16", "1:1", "4:5"],
    fps: 30,
    defaultDurationSec,
    minDurationSec: options.minDurationSec ?? 5,
    maxDurationSec: options.maxDurationSec ?? 24,
    scenes: options.scenes,
    editableFields: options.fields,
    schema: z.object(shape).strict() as unknown as z.ZodType<TemplateContent>,
    demoData: options.demo,
    stressData: options.stress,
    thumbnailFrame: options.thumbnailFrame,
    defaultTheme: options.theme,
    estimate: { renderCost: "unmeasured" },
    layout: (input) =>
      buildStack(input, options.id, options.stack, options.palette(input.theme, input.sceneIndex)),
    sceneTexts: (content) =>
      options.stack.scenes.map((items) => items.map((item) => str(content, item.key))),
    Scene: options.Scene,
    transition: options.transition,
    catalog: options.catalog,
  };
}

/** Compact editable-field definition. */
export function field(
  key: string,
  label: string,
  role: TextRole,
  maxLength: number,
  hint?: string,
): FieldDef {
  return { key, label, type: "text", role, maxLength, required: true, ...(hint ? { hint } : {}) };
}

// ---------------------------------------------------------------------------
// Typography reveals
// ---------------------------------------------------------------------------

export type Reveal = "blur" | "mask" | "letters" | "track" | "rise" | "glitch" | "type";

/** Renders a fitted box with one of the house reveals. */
export const RevealText: React.FC<{
  box: TextBox | undefined;
  reveal?: Reveal;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
  color?: string;
}> = ({ box, reveal = "rise", delay = 0, stagger = 4, style, color }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!box) return null;
  const merged: React.CSSProperties = { ...(color ? { color } : {}), ...style };

  if (reveal === "letters") {
    let index = 0;
    return (
      <TextBlock
        box={box}
        style={merged}
        renderLine={(line) => (
          <span>
            {Array.from(line).map((char, i) => {
              const d = delay + index++ * 1.6;
              const p = progress(frame, d, 22, EASE_OUT);
              return (
                <span
                  key={`${char}-${i}`}
                  style={{
                    display: "inline-block",
                    whiteSpace: "pre",
                    opacity: p,
                    filter: `blur(${((1 - p) * 18).toFixed(2)}px)`,
                    transform: `translate3d(0, ${((1 - p) * 0.35 * box.fontSize).toFixed(2)}px, 0) scale(${(1.25 - 0.25 * p).toFixed(3)})`,
                  }}
                >
                  {char}
                </span>
              );
            })}
          </span>
        )}
      />
    );
  }

  return (
    <TextBlock
      box={box}
      style={merged}
      renderLine={(line, i) => {
        const d = delay + i * stagger;
        if (reveal === "mask") {
          const p = progress(frame, d, 20, EASE_OUT);
          return (
            <span style={{ display: "inline-block", overflow: "hidden", verticalAlign: "bottom", paddingBottom: "0.06em" }}>
              <span style={{ display: "inline-block", transform: `translate3d(0, ${((1 - p) * 110).toFixed(2)}%, 0)` }}>
                {line}
              </span>
            </span>
          );
        }
        if (reveal === "blur") {
          const p = progress(frame, d, 26, EASE_OUT);
          return (
            <span
              style={{
                display: "inline-block",
                opacity: p,
                filter: `blur(${((1 - p) * 14).toFixed(2)}px)`,
                transform: `translate3d(0, ${((1 - p) * 18).toFixed(2)}px, 0)`,
              }}
            >
              {line}
            </span>
          );
        }
        if (reveal === "track") {
          const p = progress(frame, d, 40, EASE_OUT);
          return (
            <span
              style={{
                display: "inline-block",
                opacity: Math.min(1, p * 1.4),
                letterSpacing: `${((1 - p) * 0.5).toFixed(3)}em`,
                filter: `blur(${((1 - p) * 6).toFixed(2)}px)`,
              }}
            >
              {line}
            </span>
          );
        }
        if (reveal === "glitch") {
          const p = springIn(frame, fps, { delay: d, durationInFrames: 16 });
          const t = frame - d;
          const jitter = t > 0 && t < 14 && t % 3 === 0 ? (t % 2 === 0 ? 1 : -1) * box.fontSize * 0.06 : 0;
          return (
            <span
              style={{
                display: "inline-block",
                opacity: p,
                transform: `translate3d(${jitter.toFixed(2)}px, 0, 0)`,
                textShadow:
                  jitter !== 0
                    ? `${(-jitter).toFixed(1)}px 0 rgba(255,0,90,0.85), ${jitter.toFixed(1)}px 0 rgba(0,229,255,0.85)`
                    : "none",
              }}
            >
              {line}
            </span>
          );
        }
        if (reveal === "type") {
          const count = Math.floor(interpolate(frame - d, [0, line.length * 1.3], [0, line.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
          return (
            <span style={{ display: "inline-block", whiteSpace: "pre" }}>
              <span>{line.slice(0, count)}</span>
              <span style={{ opacity: 0 }}>{line.slice(count)}</span>
            </span>
          );
        }
        const p = springIn(frame, fps, { delay: d, durationInFrames: 22 });
        return (
          <span style={{ display: "inline-block", opacity: Math.min(1, p * 1.5), transform: `translate3d(0, ${((1 - p) * 0.4 * box.fontSize).toFixed(2)}px, 0)` }}>
            {line}
          </span>
        );
      }}
    />
  );
};

/** Call-to-action plate + label, sharing the fitted geometry. */
export const CtaPlate: React.FC<{
  layout: SceneLayout;
  id: string;
  delay?: number;
  radius?: number;
  fill?: string;
  border?: string;
  style?: React.CSSProperties;
}> = ({ layout, id, delay = 10, radius = 0, fill, border, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const label = layout.boxes.find((b): b is TextBox => b.kind === "text" && b.id === id);
  const plate = layout.boxes.find(
    (b): b is Extract<LayoutBox, { kind: "shape" }> => b.kind === "shape" && b.id === `${id}Plate`,
  );
  if (!label || !plate) return null;
  const p = springIn(frame, fps, { delay, durationInFrames: 20 });
  return (
    <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, p * 1.4), transform: `translate3d(0, ${((1 - p) * 20).toFixed(2)}px, 0)` }}>
      <div
        style={{
          position: "absolute",
          left: plate.x,
          top: plate.y,
          width: plate.w,
          height: plate.h,
          borderRadius: radius,
          background: fill ?? plate.fill,
          border,
          transform: `scaleX(${(0.6 + 0.4 * p).toFixed(3)})`,
          ...style,
        }}
      />
      <TextBlock box={label} />
    </div>
  );
};

export function textBox(layout: SceneLayout, id: string): TextBox | undefined {
  return layout.boxes.find((b): b is TextBox => b.kind === "text" && b.id === id);
}

/** Deterministic star/particle field. */
export function particles(count: number, seed: number): { x: number; y: number; r: number; s: number }[] {
  const out: { x: number; y: number; r: number; s: number }[] = [];
  let state = seed * 9301 + 49297;
  const next = () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
  for (let i = 0; i < count; i += 1) out.push({ x: next(), y: next(), r: next(), s: next() });
  return out;
}

export function fadeOutTail(frame: number, duration: number, frames = 12): number {
  return interpolate(frame, [duration - frames, duration], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
}

export { withAlpha };
