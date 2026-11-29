import type { FieldDef, TemplateContent, TemplateDefinition } from "./types";

/*
 * Template registry — currently empty: the site owner adds their own templates.
 *
 * To add one:
 *   1. Create src/templates/<id>.tsx exporting a `TemplateDefinition` (see types.ts).
 *   2. Import it here and add it to RAW_TEMPLATES.
 *   3. Run `npm run gen:templates` (also runs on `npm run build`) to refresh
 *      apps/web/src/generated/templates.json.
 *   4. Optional poster image: apps/web/public/previews/<id>.webp
 * The studio, the AI storyboard API and the renderer pick it up automatically.
 */

/** Trims authored stress strings to each field's limit, word-safe: stress data
 * must represent the worst *allowed* input, not invalid input. */
function clampToLimits(content: TemplateContent, fields: FieldDef[]): TemplateContent {
  const out: TemplateContent = { ...content };
  for (const field of fields) {
    const value = out[field.key];
    if (typeof value !== "string" || !field.maxLength) continue;
    if (value.length <= field.maxLength) continue;
    const cut = value.slice(0, field.maxLength);
    const boundary = cut.lastIndexOf(" ");
    out[field.key] = (boundary > field.maxLength * 0.6 ? cut.slice(0, boundary) : cut).trim();
  }
  return out;
}

const RAW_TEMPLATES: TemplateDefinition[] = [];

export const TEMPLATES: TemplateDefinition[] = RAW_TEMPLATES.map((template) => ({
  ...template,
  stressData: clampToLimits(template.stressData, template.editableFields),
}));

export const TEMPLATE_IDS = TEMPLATES.map((t) => t.id);

export function getTemplate(id: string): TemplateDefinition | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export const CATEGORIES = Array.from(new Set(TEMPLATES.map((t) => t.category)));
