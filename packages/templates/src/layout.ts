import { enforceContrast, luminance, readableOn } from "./color";
import { FONTS } from "./fonts";
import { getFormat, minFontSize, safeRect, SHORT_SIDE } from "./formats";
import { fitText } from "./fit";
import type {
  Box,
  FontId,
  FormatId,
  LayoutBox,
  LayoutInput,
  SceneLayout,
  ShapeBox,
  TemplateContent,
  TextBox,
  TextRole,
  Theme,
} from "./types";

export interface LayoutContext {
  format: FormatId;
  width: number;
  height: number;
  shortSide: number;
  safe: Box;
  content: TemplateContent;
  theme: Theme;
  sceneIndex: number;
  fontId: FontId;
  fonts: (typeof FONTS)[FontId];
}

const MAX_RATIO: Record<TextRole, number> = {
  display: 0.165,
  heading: 0.098,
  body: 0.048,
  caption: 0.036,
};

const LINE_HEIGHT: Record<TextRole, number> = {
  display: 1.02,
  heading: 1.08,
  body: 1.4,
  caption: 1.3,
};

export function maxFontSize(role: TextRole): number {
  return Math.round(SHORT_SIDE * MAX_RATIO[role]);
}

export function makeContext(input: LayoutInput, sceneId: string): LayoutContext {
  const spec = getFormat(input.format);
  const fontId = input.fontId ?? "inter";
  return {
    format: input.format,
    width: spec.width,
    height: spec.height,
    shortSide: Math.min(spec.width, spec.height),
    safe: safeRect(input.format),
    content: input.content,
    theme: input.theme,
    sceneIndex: input.sceneIndex,
    fontId,
    fonts: FONTS[fontId],
  };
}

export function str(content: TemplateContent, key: string, fallback = ""): string {
  const value = content[key];
  return typeof value === "string" ? value : fallback;
}

export function num(content: TemplateContent, key: string, fallback = 0): number {
  const value = content[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export interface TextOptions {
  id: string;
  box: Box;
  text: string;
  role?: TextRole;
  weight?: number;
  color?: string;
  bg: string;
  align?: "left" | "center" | "right";
  verticalAlign?: "top" | "center" | "bottom";
  uppercase?: boolean;
  lineHeight?: number;
  letterSpacing?: number;
  maxFontSize?: number;
  minFontSize?: number;
  maxLines?: number;
}

/** Fits text into a box, clamps contrast, and records the geometry. */
export function text(ctx: LayoutContext, options: TextOptions): TextBox {
  const role: TextRole = options.role ?? "body";
  const align = options.align ?? "left";
  const bg = options.bg;
  const max = options.maxFontSize ?? maxFontSize(role);
  const min = options.minFontSize ?? minFontSize(role);
  const letterSpacing =
    options.letterSpacing ??
    (options.uppercase ? max * 0.08 : role === "display" || role === "heading" ? -max * 0.012 : 0);
  const weight = options.weight ?? ctx.fonts.headingWeight;
  const lineHeight = options.lineHeight ?? LINE_HEIGHT[role];
  // A box that is shorter than one line at the minimum size would clip the
  // glyphs, so grow it (and lift it if it touches the bottom safe edge).
  const height = Math.max(options.box.h, Math.ceil(min * lineHeight) + 2);
  let y = options.box.y;
  const safeBottom = ctx.safe.y + ctx.safe.h;
  if (y + height > safeBottom) y = Math.max(ctx.safe.y, safeBottom - height);
  const box = { x: options.box.x, y, w: options.box.w, h: height };
  const fitted = fitText({
    text: options.text,
    maxWidth: box.w,
    maxHeight: box.h,
    maxFontSize: max,
    minFontSize: min,
    lineHeight,
    letterSpacing,
    weight,
    fontId: ctx.fontId,
    uppercase: options.uppercase ?? false,
    maxLines: options.maxLines,
  });
  const color = enforceContrast(options.color ?? readableOn(bg), bg, 4.5);
  const colorHex = color;
  return {
    kind: "text",
    id: options.id,
    role,
    text: options.uppercase ? options.text.toUpperCase() : options.text,
    lines: fitted.lines,
    fontSize: fitted.fontSize,
    lineHeight: fitted.lineHeight,
    letterSpacing,
    weight,
    align,
    verticalAlign: options.verticalAlign ?? "top",
    color: colorHex,
    bg,
    uppercase: options.uppercase ?? false,
    fits: fitted.fits,
    safe: true,
    ...box,
  };
}

/** Height the fitted lines actually occupy (≤ box.h). */
export function usedHeight(box: TextBox): number {
  return box.lines.length * box.fontSize * box.lineHeight;
}

export function shape(
  id: string,
  box: Box,
  options: { fill?: string; stroke?: string; radius?: number } = {},
): ShapeBox {
  return { kind: "shape", id, ...box, ...options };
}

export function sceneLayout(
  ctx: LayoutContext,
  sceneId: string,
  backdrop: string,
  boxes: LayoutBox[],
  meta?: Record<string, number | string | boolean>,
): SceneLayout {
  return {
    sceneId,
    width: ctx.width,
    height: ctx.height,
    backdrop,
    tone: luminance(backdrop) > 0.42 ? "light" : "dark",
    boxes,
    ...(meta ? { meta } : {}),
  };
}

export function inset(box: Box, amount: number | { x?: number; y?: number }): Box {
  const x = typeof amount === "number" ? amount : amount.x ?? 0;
  const y = typeof amount === "number" ? amount : amount.y ?? 0;
  return { x: box.x + x, y: box.y + y, w: box.w - x * 2, h: box.h - y * 2 };
}

export function splitBox(
  box: Box,
  parts: number[],
  gap: number,
  direction: "row" | "column" = "row",
): Box[] {
  const total = parts.reduce((a, b) => a + b, 0);
  const length = direction === "row" ? box.w : box.h;
  const free = length - gap * (parts.length - 1);
  const result: Box[] = [];
  let cursor = direction === "row" ? box.x : box.y;
  for (const part of parts) {
    const size = (free * part) / total;
    result.push(
      direction === "row"
        ? { x: cursor, y: box.y, w: size, h: box.h }
        : { x: box.x, y: cursor, w: box.w, h: size },
    );
    cursor += size + gap;
  }
  return result;
}

export function twoColumns(box: Box, ratio: number, gap: number): [Box, Box] {
  const [left, right] = splitBox(box, [ratio, 1], gap, "row");
  return [left as Box, right as Box];
}

/** Equal columns inside a box. */
export function columns(box: Box, count: number, gap: number): Box[] {
  return splitBox(box, Array.from({ length: count }, () => 1), gap, "row");
}

export function rows(box: Box, heights: number[], gap: number): Box[] {
  return splitBox(box, heights, gap, "column");
}

/** Anchors a box of a given height at the bottom of a container. */
export function bottom(box: Box, height: number, gap = 0): Box {
  return { x: box.x, y: box.y + box.h - height - gap, w: box.w, h: height };
}

export function alignCenter(box: Box, width: number): Box {
  return { x: box.x + (box.w - width) / 2, y: box.y, w: width, h: box.h };
}

export function textById(layout: SceneLayout, id: string): TextBox | undefined {
  const box = layout.boxes.find((b) => b.id === id);
  return box && box.kind === "text" ? box : undefined;
}

export function requireText(layout: SceneLayout, id: string): TextBox {
  const box = textById(layout, id);
  if (!box) throw new Error(`Missing text box "${id}" in scene "${layout.sceneId}"`);
  return box;
}

/** Splits `[accent]` markers into coloured segments. */
export function parseAccents(input: string): { text: string; accent: boolean }[] {
  const segments: { text: string; accent: boolean }[] = [];
  const pattern = /\[([^\]]+)\]/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(input)) !== null) {
    if (match.index > last) {
      segments.push({ text: input.slice(last, match.index), accent: false });
    }
    segments.push({ text: match[1] ?? "", accent: true });
    last = match.index + match[0].length;
  }
  if (last < input.length) segments.push({ text: input.slice(last), accent: false });
  return segments.length > 0 ? segments : [{ text: input, accent: false }];
}

export function stripAccents(input: string): string {
  return input.replace(/\[([^\]]+)\]/g, "$1");
}

export function wordCount(input: string): number {
  const clean = stripAccents(input).trim();
  if (clean.length === 0) return 0;
  return clean.split(/\s+/).length;
}

/** Grouped, locale-independent number for video overlays. */
export function formatStat(value: number): string {
  const abs = Math.abs(value);
  const trim = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
  if (abs >= 1_000_000_000) return `${trim(value / 1_000_000_000)} mlrd`;
  if (abs >= 1_000_000) return `${trim(value / 1_000_000)} mln`;
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export const DEFAULT_THEME: Theme = {
  primary: "#111318",
  secondary: "#1C2230",
  accent: "#6E5BFF",
};
