import { measureText } from "./text-metrics";
import type { FontId } from "./types";

export interface FitInput {
  text: string;
  maxWidth: number;
  maxHeight: number;
  maxFontSize: number;
  minFontSize: number;
  lineHeight: number;
  letterSpacing?: number;
  weight?: number;
  fontId?: FontId;
  uppercase?: boolean;
  maxLines?: number;
}

export interface FitResult {
  fontSize: number;
  lines: string[];
  lineHeight: number;
  width: number;
  height: number;
  fits: boolean;
}

interface WrapResult {
  lines: string[];
  widest: number;
  /** True when a single word had to be split by characters. */
  broke: boolean;
}

function wrap(
  text: string,
  fontSize: number,
  maxWidth: number,
  input: FitInput,
): WrapResult {
  const { weight = 400, letterSpacing = 0, uppercase = false, fontId = "inter" } = input;
  const words = text.split(/\s+/).filter((w) => w.length > 0);
  const lines: string[] = [];
  let line = "";
  let widest = 0;
  let broke = false;

  const widthOf = (value: string) =>
    measureText(value, fontSize, { weight, letterSpacing, uppercase, fontId });

  const push = (value: string) => {
    lines.push(value);
    widest = Math.max(widest, widthOf(value));
  };

  for (const word of words) {
    const candidate = line.length === 0 ? word : `${line} ${word}`;
    if (widthOf(candidate) <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line.length > 0) {
      push(line);
      line = "";
    }
    if (widthOf(word) <= maxWidth) {
      line = word;
      continue;
    }
    // A single word wider than the column: break it by characters so it can
    // never bleed past the safe area. fitText only accepts this as a last
    // resort, after every font size down to the minimum has been tried.
    broke = true;
    let chunk = "";
    for (const ch of word) {
      if (widthOf(chunk + ch) > maxWidth && chunk.length > 0) {
        push(chunk);
        chunk = ch;
      } else {
        chunk += ch;
      }
    }
    if (chunk.length > 0) line = chunk;
  }
  if (line.length > 0) push(line);
  return { lines, widest, broke };
}

/**
 * Largest font size (integer px) at which the text fits the box, never below
 * `minFontSize`. `fits: false` means the content is too long even at the
 * minimum size — the layout test treats that as a failure instead of letting
 * the renderer silently clip it.
 */
export function fitText(input: FitInput): FitResult {
  const {
    maxFontSize,
    minFontSize,
    maxHeight,
    lineHeight,
    maxLines = 12,
  } = input;

  const evaluate = (size: number): { result: FitResult; ok: boolean; broke: boolean } => {
    const { lines, widest, broke } = wrap(input.text, size, input.maxWidth, input);
    const height = lines.length * size * lineHeight;
    const ok =
      lines.length <= maxLines && height <= maxHeight + 0.01 && widest <= input.maxWidth + 0.01;
    return {
      result: {
        fontSize: size,
        lines,
        lineHeight,
        width: widest,
        height,
        fits: ok,
      },
      ok,
      broke,
    };
  };

  // Pass 1: shrink the font before ever splitting a word ("14-noyab / r").
  for (let size = Math.floor(maxFontSize); size >= Math.ceil(minFontSize); size -= 1) {
    const { result, ok, broke } = evaluate(size);
    if (ok && !broke) return result;
  }
  // Pass 2: a word is wider than the column even at the minimum size —
  // splitting it is better than bleeding past the safe area.
  for (let size = Math.floor(maxFontSize); size >= Math.ceil(minFontSize); size -= 1) {
    const { result, ok } = evaluate(size);
    if (ok) return result;
  }
  const fallback = evaluate(Math.ceil(minFontSize));
  return { ...fallback.result, fits: false };
}
