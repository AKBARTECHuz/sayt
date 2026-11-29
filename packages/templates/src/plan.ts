import { z } from "zod";
import { wordCount } from "./layout";
import { formatSchema, fontIdSchema, motionSchema, themeSchema } from "./types";
import type { RenderProps, TemplateDefinition } from "./types";

export const FPS = 30;
export const SEC_PER_WORD = 0.3;
export const READ_BASE_SEC = 1.2;

export function sceneFrames(durations: number[], fps = FPS): number[] {
  return durations.map((sec) => Math.max(1, Math.round(sec * fps)));
}

export function transitionFrames(kind: TemplateDefinition["transition"]): number {
  return kind === "fade" ? 10 : 12;
}

export function totalFrames(durations: number[], kind: TemplateDefinition["transition"]): number {
  const frames = sceneFrames(durations);
  const sum = frames.reduce((a, b) => a + b, 0);
  const overlap = transitionFrames(kind) * Math.max(0, frames.length - 1);
  return Math.max(1, sum - overlap);
}

export function totalDurationSec(
  durations: number[],
  kind: TemplateDefinition["transition"],
): number {
  return totalFrames(durations, kind) / FPS;
}

/** Minimum readable duration of a scene, in seconds. */
export function minSceneSec(texts: string[]): number {
  const words = texts.reduce((sum, t) => sum + wordCount(t), 0);
  return Number((words * SEC_PER_WORD + READ_BASE_SEC).toFixed(2));
}

export interface ReadTimeIssue {
  sceneId: string;
  label: string;
  minSec: number;
  givenSec: number;
}

export function readTimeIssues(
  def: TemplateDefinition,
  content: Record<string, string | number>,
  durations: number[],
): ReadTimeIssue[] {
  const texts = def.sceneTexts(content);
  const issues: ReadTimeIssue[] = [];
  def.scenes.forEach((scene, index) => {
    const sceneTexts = texts[index] ?? [];
    const needed = minSceneSec(sceneTexts);
    const given = durations[index] ?? 0;
    if (given + 1e-6 < needed) {
      issues.push({
        sceneId: scene.id,
        label: scene.label,
        minSec: needed,
        givenSec: given,
      });
    }
  });
  return issues;
}

export function defaultDurations(def: TemplateDefinition): number[] {
  return def.scenes.map((s) => s.defaultSec);
}

export const renderPropsSchema = z
  .object({
    templateId: z.string().min(1),
    format: formatSchema,
    content: z.record(z.union([z.string(), z.number()])),
    theme: themeSchema,
    fontId: fontIdSchema,
    logo: z.string().nullable(),
    sceneDurations: z.array(z.number().positive()).min(1),
    motion: motionSchema.optional(),
  })
  .strict();

/** The JSON the customizer downloads and apps/render consumes. */
export const scenePlanSchema = renderPropsSchema
  .extend({
    fps: z.literal(FPS),
    renderCost: z.literal("unmeasured"),
  })
  .strict();

export type ScenePlan = z.infer<typeof scenePlanSchema>;

export function assertRenderable(
  def: TemplateDefinition,
  props: RenderProps,
): void {
  if (props.sceneDurations.length !== def.scenes.length) {
    throw new Error(
      `${def.id}: expected ${def.scenes.length} scene durations, got ${props.sceneDurations.length}`,
    );
  }
  const parsed = def.schema.safeParse(props.content);
  if (!parsed.success) {
    throw new Error(
      `${def.id}: content failed validation — ${parsed.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}`,
    );
  }
  const issues = readTimeIssues(def, props.content, props.sceneDurations);
  if (issues.length > 0) {
    throw new Error(
      `${def.id}: scenes below read time — ${issues
        .map((i) => `${i.sceneId} needs ${i.minSec}s, got ${i.givenSec}s`)
        .join("; ")}`,
    );
  }
}
