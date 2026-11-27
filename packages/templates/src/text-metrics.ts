/**
 * Deterministic text metrics.
 *
 * The advance widths in ./metrics are measured from the exact woff2 files the
 * templates ship (see scripts/vendor-fonts.mjs), so the Player, the renderer
 * and the layout tests agree on every line width. No canvas, no network, no
 * per-run drift.
 */
import { advances as inter } from "./metrics/inter";
import { advances as manrope } from "./metrics/manrope";
import { advances as montserrat } from "./metrics/montserrat";
import { advances as rubik } from "./metrics/rubik";
import { advances as onest } from "./metrics/onest";
import { advances as unbounded } from "./metrics/unbounded";
import type { FontId } from "./types";

type Table = Record<number, Record<string, number>>;

const TABLES: Record<FontId, Table> = {
  inter,
  manrope,
  montserrat,
  rubik,
  onest,
  unbounded,
};

const WEIGHT_KEYS = [400, 500, 600, 700, 800] as const;

/** Small allowance for kerning/ligature differences in the renderer. */
const SAFETY = 1.01;
const FALLBACK_ADVANCE = 0.62;

export interface MeasureOptions {
  weight?: number;
  letterSpacing?: number;
  uppercase?: boolean;
  fontId?: FontId;
}

function pickWeight(weight: number): number {
  let best = WEIGHT_KEYS[0] as number;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const key of WEIGHT_KEYS) {
    const distance = Math.abs(key - weight);
    if (distance < bestDistance) {
      best = key;
      bestDistance = distance;
    }
  }
  return best;
}

export function measureText(
  text: string,
  fontSize: number,
  options: MeasureOptions = {},
): number {
  const {
    weight = 400,
    letterSpacing = 0,
    uppercase = false,
    fontId = "inter",
  } = options;
  if (text.length === 0) return 0;
  const table = TABLES[fontId][pickWeight(weight)] ?? TABLES.inter[400] ?? {};
  const chars = uppercase ? text.toUpperCase() : text;
  let units = 0;
  for (const ch of chars) {
    units += table[ch] ?? FALLBACK_ADVANCE;
  }
  return units * fontSize * SAFETY + letterSpacing * Math.max(0, chars.length - 1);
}

/** Per-character advance in em — used by tests and tooling. */
export function advanceOf(char: string, fontId: FontId, weight = 400): number {
  const table = TABLES[fontId][pickWeight(weight)] ?? {};
  return table[char] ?? FALLBACK_ADVANCE;
}
