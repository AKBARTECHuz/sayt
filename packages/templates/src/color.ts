/** Colour utilities: parsing, mixing, contrast and automatic readable text. */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function parseHex(hex: string): Rgb {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    throw new Error(`Invalid HEX colour: ${hex}`);
  }
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

export function toHex({ r, g, b }: Rgb): string {
  const part = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

export function mix(a: string, b: string, t: number): string {
  const ca = parseHex(a);
  const cb = parseHex(b);
  return toHex({
    r: ca.r + (cb.r - ca.r) * t,
    g: ca.g + (cb.g - ca.g) * t,
    b: ca.b + (cb.b - ca.b) * t,
  });
}

export function withAlpha(hex: string, alpha: number): string {
  const { r, g, b } = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function luminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

export const INK = "#0A0A0C";
export const PAPER = "#FFFFFF";

/**
 * Picks the readable ink for a background. Prefers the template's own ink when
 * it already clears 4.5:1, otherwise falls back to near-white / near-black so
 * contrast is never left to chance.
 */
export function readableOn(bg: string, preferred?: string): string {
  if (preferred && contrastRatio(preferred, bg) >= 4.5) return preferred;
  return luminance(bg) > 0.42 ? INK : PAPER;
}

/** Nudges a colour until it clears `target` against `bg`. */
export function enforceContrast(
  color: string,
  bg: string,
  target = 4.5,
): string {
  if (contrastRatio(color, bg) >= target) return color;
  const towards = luminance(bg) > 0.42 ? INK : PAPER;
  for (let t = 0.1; t <= 1.0001; t += 0.1) {
    const candidate = mix(color, towards, t);
    if (contrastRatio(candidate, bg) >= target) return candidate;
  }
  return towards;
}

/** Brand tint that still reads on a dark or light surface. */
export function tintOn(bg: string, brand: string, amount = 0.18): string {
  return mix(bg, brand, amount);
}
