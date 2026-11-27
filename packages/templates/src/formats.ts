import type { Box, FormatId, TextRole } from "./types";

export interface FormatSpec {
  id: FormatId;
  label: string;
  width: number;
  height: number;
  /** Safe-area insets as a share of width/height. */
  insets: { top: number; right: number; bottom: number; left: number };
  aspect: string;
}

export const FORMATS: Record<FormatId, FormatSpec> = {
  "9:16": {
    id: "9:16",
    label: "Vertikal",
    width: 1080,
    height: 1920,
    insets: { top: 0.12, right: 0.06, bottom: 0.2, left: 0.06 },
    aspect: "Reels / TikTok / Stories",
  },
  "16:9": {
    id: "16:9",
    label: "Gorizontal",
    width: 1920,
    height: 1080,
    insets: { top: 0.05, right: 0.05, bottom: 0.05, left: 0.05 },
    aspect: "YouTube / sayt",
  },
  "1:1": {
    id: "1:1",
    label: "Kvadrat",
    width: 1080,
    height: 1080,
    insets: { top: 0.06, right: 0.06, bottom: 0.06, left: 0.06 },
    aspect: "Feed post",
  },
  "4:5": {
    id: "4:5",
    label: "Portret",
    width: 1080,
    height: 1350,
    insets: { top: 0.06, right: 0.06, bottom: 0.06, left: 0.06 },
    aspect: "Instagram feed",
  },
};

export const FORMAT_IDS: FormatId[] = ["9:16", "16:9", "1:1", "4:5"];

export const SHORT_SIDE = 1080;

export function getFormat(format: FormatId): FormatSpec {
  return FORMATS[format];
}

/** Safe rectangle in pixels for a format. Always integer-aligned inward. */
export function safeRect(format: FormatId): Box {
  const spec = FORMATS[format];
  const x = Math.ceil(spec.width * spec.insets.left);
  const y = Math.ceil(spec.height * spec.insets.top);
  const right = Math.floor(spec.width * (1 - spec.insets.right));
  const bottom = Math.floor(spec.height * (1 - spec.insets.bottom));
  return { x, y, w: right - x, h: bottom - y };
}

const MIN_RATIO: Record<TextRole, number> = {
  display: 0.07,
  heading: 0.07,
  body: 0.035,
  caption: 0.035,
};

/** Minimum legible font size (px) for a role, per the motion quality bar. */
export function minFontSize(role: TextRole): number {
  return Math.ceil(SHORT_SIDE * MIN_RATIO[role]);
}

export function minFontRatio(role: TextRole): number {
  return MIN_RATIO[role];
}
