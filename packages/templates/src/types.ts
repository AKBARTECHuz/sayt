import { z } from "zod";

export type FormatId = "9:16" | "16:9" | "1:1" | "4:5";
export type Format = FormatId;

/** Minimum font size is a share of the frame's short side. */
export type TextRole = "display" | "heading" | "body" | "caption";

export type FieldType = "text" | "color" | "image" | "number" | "select";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  role?: TextRole;
  maxLength?: number;
  required?: boolean;
  multiline?: boolean;
  placeholder?: string;
  hint?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: FieldOption[];
}

export type TemplateContent = Record<string, string | number>;

export interface Theme {
  primary: string;
  secondary: string;
  accent: string;
}

export type FontId =
  | "inter"
  | "manrope"
  | "montserrat"
  | "rubik"
  | "onest"
  | "unbounded";

/** How energetic the motion feels; "smooth" is the template as designed. */
export type MotionLevel = "subtle" | "smooth" | "dynamic" | "cinematic" | "extreme";

export const MOTION_LEVELS: MotionLevel[] = ["subtle", "smooth", "dynamic", "cinematic", "extreme"];

export interface RenderProps {
  templateId: string;
  format: FormatId;
  content: TemplateContent;
  theme: Theme;
  fontId: FontId;
  logo: string | null;
  sceneDurations: number[];
  motion?: MotionLevel;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TextBox extends Box {
  kind: "text";
  id: string;
  role: TextRole;
  text: string;
  lines: string[];
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  weight: number;
  align: "left" | "center" | "right";
  verticalAlign: "top" | "center" | "bottom";
  color: string;
  bg: string;
  uppercase: boolean;
  fits: boolean;
  safe: true;
}

export interface ShapeBox extends Box {
  kind: "shape";
  id: string;
  fill?: string;
  stroke?: string;
  radius?: number;
}

export type LayoutBox = TextBox | ShapeBox;

export interface SceneLayout {
  sceneId: string;
  width: number;
  height: number;
  backdrop: string;
  tone: "dark" | "light";
  boxes: LayoutBox[];
  meta?: Record<string, number | string | boolean>;
}

export const hexSchema = z
  .string()
  .regex(/^#([0-9a-fA-F]{6})$/, "HEX rang #RRGGBB ko'rinishida bo'lishi kerak");

export const themeSchema = z
  .object({
    primary: hexSchema,
    secondary: hexSchema,
    accent: hexSchema,
  })
  .strict();

export const formatSchema = z.enum(["9:16", "16:9", "1:1", "4:5"]);

export const motionSchema = z.enum(["subtle", "smooth", "dynamic", "cinematic", "extreme"]);

export const fontIdSchema = z.enum([
  "inter",
  "manrope",
  "montserrat",
  "rubik",
  "onest",
  "unbounded",
]);

export interface SceneSpec {
  id: string;
  label: string;
  defaultSec: number;
}

export interface LayoutInput {
  format: FormatId;
  content: TemplateContent;
  theme: Theme;
  sceneIndex: number;
  fontId?: FontId;
}

export interface SceneComponentProps {
  layout: SceneLayout;
  content: TemplateContent;
  theme: Theme;
  logo: string | null;
  fontFamily: string;
  sceneIndex: number;
  sceneDurationInFrames: number;
}

export type TransitionKind = "fade" | "slide-left" | "slide-up" | "wipe";

/** Catalog rows on the home page. A template can sit in several rows. */
export type CatalogCategory =
  | "trending"
  | "popular"
  | "cinematic"
  | "logo"
  | "product"
  | "social"
  | "typography"
  | "3d"
  | "business"
  | "tech"
  | "intro-outro"
  | "premium"
  | "new";

export interface CatalogInfo {
  categories: CatalogCategory[];
  /** Commercial tier shown on the card; enforced later by billing. */
  tier: "free" | "premium";
  /** Template schema/animation version — bump when output changes. */
  version: string;
  /** Font the template was designed with (user can still change it). */
  defaultFontId: FontId;
  /** Motion vocabulary, shown in the template details. */
  presets: string[];
}

export interface TemplateEstimate {
  /** Render cost has not been benchmarked yet — never invent a number. */
  renderCost: "unmeasured";
}

export interface TemplateDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  tags: string[];
  supportedFormats: FormatId[];
  fps: 30;
  defaultDurationSec: number;
  minDurationSec: number;
  maxDurationSec: number;
  scenes: SceneSpec[];
  editableFields: FieldDef[];
  schema: z.ZodType<TemplateContent>;
  demoData: TemplateContent;
  stressData: TemplateContent;
  thumbnailFrame: number;
  /** Palette shipped with the template; every colour is user-overridable. */
  defaultTheme: Theme;
  estimate: TemplateEstimate;
  layout: (input: LayoutInput) => SceneLayout;
  /** Text used per scene — powers the read-time validation. */
  sceneTexts: (content: TemplateContent) => string[][];
  Scene: React.ComponentType<SceneComponentProps>;
  transition: TransitionKind;
  catalog: CatalogInfo;
}
