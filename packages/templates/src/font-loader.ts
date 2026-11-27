import type { FontId } from "./types";

interface AssetModule {
  family: string;
  faces: readonly { range: string; dataUrl: string }[];
}

/**
 * Fonts are vendored from Google Fonts by scripts/vendor-fonts.mjs and lazily
 * imported so a preview only downloads the family it shows. Loading them as
 * FontFace objects (rather than a remote CSS link) also keeps the render
 * offline and byte-identical to the preview.
 */
const ASSETS: Record<FontId, () => Promise<AssetModule>> = {
  inter: () => import("./font-assets/inter"),
  manrope: () => import("./font-assets/manrope"),
  montserrat: () => import("./font-assets/montserrat"),
  rubik: () => import("./font-assets/rubik"),
  onest: () => import("./font-assets/onest"),
  unbounded: () => import("./font-assets/unbounded"),
};

const pending = new Map<FontId, Promise<void>>();
const done = new Set<FontId>();

export function isFontLoaded(fontId: FontId): boolean {
  return done.has(fontId);
}

export function loadTemplateFont(fontId: FontId): Promise<void> {
  if (done.has(fontId)) return Promise.resolve();
  const existing = pending.get(fontId);
  if (existing) return existing;
  const task = (async () => {
    if (typeof document === "undefined" || typeof FontFace === "undefined") {
      done.add(fontId);
      return;
    }
    const module = await ASSETS[fontId]();
    await Promise.all(
      module.faces.map(async (face) => {
        const font = new FontFace(module.family, `url(${face.dataUrl})`, {
          weight: "100 900",
          display: "block",
          unicodeRange: face.range,
        });
        await font.load();
        document.fonts.add(font);
      }),
    );
    done.add(fontId);
  })();
  pending.set(fontId, task);
  return task;
}
