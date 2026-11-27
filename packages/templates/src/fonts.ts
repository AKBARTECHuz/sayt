import type { FontId } from "./types";

export interface FontSpec {
  id: FontId;
  label: string;
  /** CSS family passed to Remotion + Player. */
  family: string;
  /** Extra width factor used by the deterministic text metrics. */
  widthFactor: number;
  headingWeight: number;
  bodyWeight: number;
  /** Display faces get tighter tracking in headings. */
  display: boolean;
}

export const FONTS: Record<FontId, FontSpec> = {
  inter: {
    id: "inter",
    label: "Inter",
    family: "Inter",
    widthFactor: 1.0,
    headingWeight: 800,
    bodyWeight: 400,
    display: false,
  },
  manrope: {
    id: "manrope",
    label: "Manrope",
    family: "Manrope",
    widthFactor: 1.02,
    headingWeight: 800,
    bodyWeight: 500,
    display: false,
  },
  montserrat: {
    id: "montserrat",
    label: "Montserrat",
    family: "Montserrat",
    widthFactor: 1.06,
    headingWeight: 800,
    bodyWeight: 500,
    display: false,
  },
  rubik: {
    id: "rubik",
    label: "Rubik",
    family: "Rubik",
    widthFactor: 1.03,
    headingWeight: 700,
    bodyWeight: 400,
    display: false,
  },
  onest: {
    id: "onest",
    label: "Onest",
    family: "Onest",
    widthFactor: 1.0,
    headingWeight: 800,
    bodyWeight: 400,
    display: false,
  },
  unbounded: {
    id: "unbounded",
    label: "Unbounded",
    family: "Unbounded",
    widthFactor: 1.16,
    headingWeight: 700,
    bodyWeight: 400,
    display: true,
  },
};

export const FONT_IDS: FontId[] = [
  "inter",
  "manrope",
  "montserrat",
  "rubik",
  "onest",
  "unbounded",
];

export function fontFamily(fontId: FontId): string {
  return `"${FONTS[fontId].family}", "Inter", system-ui, sans-serif`;
}
