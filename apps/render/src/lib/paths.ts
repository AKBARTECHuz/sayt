import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

/** Repository root (apps/render/src/lib → ../../../..). */
export const ROOT = path.resolve(here, "../../../..");
export const OUT = path.join(ROOT, "out");
export const RENDER_DIR = path.join(OUT, "render");
export const THUMB_DIR = path.join(OUT, "thumbnails");
export const SCREENSHOT_DIR = path.join(OUT, "screenshots");
export const ENTRY_POINT = path.join(ROOT, "apps/render/src/entry.tsx");

export function formatSlug(format: string): string {
  return format.replace(":", "x");
}

export function videoPath(templateId: string, format: string): string {
  return path.join(RENDER_DIR, `${templateId}-${formatSlug(format)}.mp4`);
}

export function stillPath(templateId: string, format: string, ext: string): string {
  return path.join(THUMB_DIR, `${templateId}-${formatSlug(format)}.${ext}`);
}

export const PREVIEW_DIR = path.join(OUT, "previews");
export const WEB_PUBLIC = path.join(ROOT, "apps/web/public");
