import type { CatalogCategory } from "@freus/templates";
import type { TemplateMeta } from "./types";

export interface CatalogRow {
  id: CatalogCategory;
  title: string;
  /** Short line under the row title. */
  note: string;
}

/** Home page rows, top to bottom. "Trending" and "Most Popular" are editorial
 * picks until real usage analytics exist — the note says so. */
export const CATALOG_ROWS: CatalogRow[] = [
  { id: "trending", title: "Trending Motion", note: "Tahririyat tanlovi · statistika ulanganda avtomatik yangilanadi" },
  { id: "popular", title: "Most Popular", note: "Tahririyat tanlovi · eng koʻp soʻraladigan uslublar" },
  { id: "cinematic", title: "Cinematic Titles", note: "Kino sarlavhalar, trailer va premyera" },
  { id: "logo", title: "Logo Animation", note: "Logo va wordmark ochilishlari" },
  { id: "product", title: "Product Advertisement", note: "Mahsulot reklamasi va e-commerce" },
  { id: "social", title: "Social Media Reels", note: "Reels, Shorts va TikTok ritmi" },
  { id: "typography", title: "Typography Animation", note: "Matn — asosiy qahramon" },
  { id: "3d", title: "3D Motion Design", note: "Chuqurlik, perspektiva va 3D harakat" },
  { id: "business", title: "Business Promotion", note: "Korporativ, statistika va tadbirlar" },
  { id: "tech", title: "Technology & AI", note: "Tech launch, AI va interfeyslar" },
  { id: "intro-outro", title: "Intro & Outro", note: "Kanal va brend kirish/chiqishlari" },
  { id: "new", title: "Recently Added", note: "Eng yangi shablonlar" },
  { id: "premium", title: "Premium Collection", note: "Premium tarifdagi shablonlar" },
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
