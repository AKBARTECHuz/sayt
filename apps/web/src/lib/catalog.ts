import type { CatalogCategory } from "@freus/templates";
import type { TemplateMeta } from "./types";

export interface CatalogRow {
  id: CatalogCategory;
  title: string;
  /** Short line under the row title. */
  note: string;
}

/** Home page rows, top to bottom. "Trending" and "Eng mashhurlar" are editorial
 * picks until real usage analytics exist — the note says so. */
export const CATALOG_ROWS: CatalogRow[] = [
  { id: "trending", title: "Trenddagilar", note: "Tahririyat tanlovi · statistika ulanganda avtomatik yangilanadi" },
  { id: "popular", title: "Eng mashhurlar", note: "Tahririyat tanlovi · eng koʻp soʻraladigan uslublar" },
  { id: "cinematic", title: "Kino sarlavhalar", note: "Kino sarlavhalar, trailer va premyera" },
  { id: "logo", title: "Logo animatsiya", note: "Logo va wordmark ochilishlari" },
  { id: "product", title: "Mahsulot reklamasi", note: "Mahsulot reklamasi va e-commerce" },
  { id: "social", title: "Ijtimoiy tarmoq videolari", note: "Reels, Shorts va TikTok uchun" },
  { id: "typography", title: "Tipografik animatsiya", note: "Matn — asosiy qahramon" },
  { id: "3d", title: "3D animatsiya", note: "Chuqurlik, perspektiva va 3D harakat" },
  { id: "business", title: "Biznes reklama", note: "Korporativ, statistika va tadbirlar" },
  { id: "tech", title: "Texnologiya va sunʼiy intellekt", note: "Texnologik taqdimotlar va interfeyslar" },
  { id: "intro-outro", title: "Kirish va yakun", note: "Kanal va brend uchun kirish va yakuniy kadrlar" },
  { id: "new", title: "Yangi qoʻshilganlar", note: "Eng yangi shablonlar" },
  { id: "premium", title: "Premium kolleksiya", note: "Premium tarifdagi shablonlar" },
];

export const ROW_BY_ID = new Map(CATALOG_ROWS.map((row) => [row.id, row]));

export function inRow(template: TemplateMeta, row: CatalogCategory): boolean {
  if (row === "premium") return template.catalog.tier === "premium";
  return template.catalog.categories.includes(row);
}

export function templatesForRow(all: TemplateMeta[], row: CatalogCategory): TemplateMeta[] {
  return all.filter((t) => inRow(t, row));
}

export function formatDuration(sec: number): string {
  const total = Math.round(sec);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function searchTemplates(all: TemplateMeta[], query: string): TemplateMeta[] {
  const q = query.trim().toLowerCase();
  if (!q) return all;
  return all.filter((t) => {
    const rows = t.catalog.categories.map((c) => ROW_BY_ID.get(c)?.title ?? c);
    const hay = [t.name, t.category, t.description, ...t.tags, ...t.catalog.presets, ...rows].join(" ").toLowerCase();
    return q.split(/\s+/).every((part) => hay.includes(part));
  });
}

export const FEATURED_ID = "logo-dynamic";

/** Templates on the home ribbon: the first six land in the grid. */
export const RIBBON_IDS = [
  "logo-dynamic",
  "ai-intro",
  "web-showcase",
  "cinematic-luxury",
  "liquid-motion",
  "product-3d",
  "neon-tech",
  "glass-type",
];
