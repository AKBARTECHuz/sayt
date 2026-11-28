#!/usr/bin/env node
// Generates apps/web/src/generated/templates.json — the serializable template
// metadata the Next.js server pages read. Server components must not import the
// @freus/templates barrel: it pulls TemplateVideo → @remotion/transitions and
// React client hooks into the RSC graph, which breaks `next build`.
//
// Usage: node scripts/gen-template-data.mjs [--check]
//   --check  exit 1 if the committed JSON is out of date (CI guard)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tsImport } from "tsx/esm/api";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "apps/web/src/generated/templates.json");
const check = process.argv.includes("--check");

const load = (rel) => tsImport(pathToFileURL(path.join(ROOT, rel)).href, import.meta.url);

const { TEMPLATES } = await load("packages/templates/src/registry.ts");
const { transitionFrames } = await load("packages/templates/src/plan.ts");

const meta = TEMPLATES.map((def) => ({
  id: def.id,
  name: def.name,
  category: def.category,
  description: def.description,
  tags: def.tags,
  formats: def.supportedFormats,
  defaultDurationSec: def.defaultDurationSec,
  minDurationSec: def.minDurationSec,
  maxDurationSec: def.maxDurationSec,
  scenes: def.scenes,
  fields: def.editableFields,
  demoData: def.demoData,
  stressData: def.stressData,
  thumbnailFrame: def.thumbnailFrame,
  theme: def.defaultTheme,
  renderCost: def.estimate.renderCost,
  transitionFrames: transitionFrames(def.transition),
  catalog: def.catalog,
  media: {
    poster: `/previews/${def.id}.webp`,
    preview: fs.existsSync(path.join(ROOT, `apps/web/public/previews/${def.id}.mp4`))
      ? `/previews/${def.id}.mp4`
      : null,
    hd: fs.existsSync(path.join(ROOT, `apps/web/public/previews/${def.id}-hd.mp4`))
      ? `/previews/${def.id}-hd.mp4`
      : null,
  },
}));

const json = `${JSON.stringify(meta, null, 2)}\n`;

// Round-trip guard: anything that JSON drops (functions, undefined, Dates)
// would silently differ between server meta and the real definition.
const roundTrip = JSON.stringify(JSON.parse(json));
if (roundTrip !== JSON.stringify(meta)) {
  console.error("template meta is not plain JSON (functions/undefined/Date found)");
  process.exit(1);
}

if (check) {
  const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
  if (current !== json) {
    console.error(`${path.relative(ROOT, OUT)} is stale — run: node scripts/gen-template-data.mjs`);
    process.exit(1);
  }
  console.log(`template data up to date (${meta.length} templates)`);
} else {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, json);
  console.log(`wrote ${path.relative(ROOT, OUT)} (${meta.length} templates)`);
}
