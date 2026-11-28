import type { FieldDef, TemplateContent, TemplateDefinition } from "./types";
import { kineticType } from "./templates/kinetic-type";
import { promoBurst } from "./templates/promo-burst";
import { productSpotlight } from "./templates/product-spotlight";
import { appShowcase } from "./templates/app-showcase";
import { logoReveal } from "./templates/logo-reveal";
import { corporateClean } from "./templates/corporate-clean";
import { statsImpact } from "./templates/stats-impact";
import { socialQuote } from "./templates/social-quote";
import { eventAnnounce } from "./templates/event-announce";
import { brandIntro } from "./templates/brand-intro";
import { aiIntro } from "./templates/ai-intro";
import { logoDynamic } from "./templates/logo-dynamic";
import { webShowcase } from "./templates/web-showcase";
import { cinematicLuxury } from "./templates/cinematic-luxury";
import { glassType } from "./templates/glass-type";
import { liquidMotion } from "./templates/liquid-motion";
import { product3d } from "./templates/product-3d";
import { neonTech } from "./templates/neon-tech";
import { editorial } from "./templates/editorial";
import { geoAbstract } from "./templates/geo-abstract";
import { boldType } from "./templates/bold-type";
import { hudInterface } from "./templates/hud-interface";
import { socialReel } from "./templates/social-reel";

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

const RAW_TEMPLATES: TemplateDefinition[] = [
  kineticType,
  promoBurst,
  productSpotlight,
  appShowcase,
  logoReveal,
  corporateClean,
  statsImpact,
  socialQuote,
  eventAnnounce,
  brandIntro,
  logoDynamic,
  aiIntro,
  webShowcase,
  cinematicLuxury,
  glassType,
  liquidMotion,
  product3d,
  neonTech,
  editorial,
  geoAbstract,
  boldType,
  hudInterface,
  socialReel,
];

export const TEMPLATES: TemplateDefinition[] = RAW_TEMPLATES.map((template) => ({
  ...template,
  stressData: clampToLimits(template.stressData, template.editableFields),
}));

export const TEMPLATE_IDS = TEMPLATES.map((t) => t.id);

export function getTemplate(id: string): TemplateDefinition | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export const DEFAULT_TEMPLATE = TEMPLATES[0] as TemplateDefinition;

export const CATEGORIES = Array.from(new Set(TEMPLATES.map((t) => t.category)));
