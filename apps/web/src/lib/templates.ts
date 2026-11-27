// Pure helpers shared by server and client components.
// No runtime import from @freus/templates here: client bundles stay light and
// the RSC graph never touches TemplateVideo / @remotion/transitions.

export function formatSlug(format: string): string {
  return format.replace(":", "x");
}

export function thumbnailSrc(id: string, format: string): string {
  return `/thumbnails/${id}-${formatSlug(format)}.webp`;
}

export function sceneFramesOf(durations: number[]): number[] {
  return durations.map((sec) => Math.max(1, Math.round(sec * 30)));
}

export function totalFramesOf(durations: number[], overlap: number): number {
  const frames = sceneFramesOf(durations);
  return Math.max(
    1,
    frames.reduce((a, b) => a + b, 0) - overlap * Math.max(0, frames.length - 1),
  );
}

export function formatSeconds(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export const CATEGORY_ORDER = ["Tipografiya", "Promo", "Mahsulot", "Logo reveal", "Korporativ", "Social", "Tadbir"];
