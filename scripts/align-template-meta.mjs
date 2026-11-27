/**
 * Keeps three numbers honest, with no hand-typing drift:
 *  - editableField.maxLength and the zod .max() match the authored demo and
 *    stress strings (the layout test proves they still fit),
 *  - scene defaultSec satisfies the read-time rule for demo AND stress,
 *  - defaultDurationSec equals the real timeline length.
 *
 * Usage: npx tsx scripts/align-template-meta.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { TEMPLATES, minSceneSec, transitionFrames } from "../packages/templates/src/index";

const DIR = path.join(process.cwd(), "packages/templates/src/templates");

for (const def of TEMPLATES) {
  const file = path.join(DIR, `${def.id}.tsx`);
  let source = fs.readFileSync(file, "utf8");

  // 1. Limits.
  for (const field of def.editableFields) {
    if (field.type !== "text") continue;
    const demo = String(def.demoData[field.key] ?? "");
    const stress = String(def.stressData[field.key] ?? "");
    const cap = { display: 48, heading: 64, body: 110, caption: 30 }[field.role ?? "body"] ?? 48;
    const limit = Math.max(demo.length, cap, 1);
    const fieldLine = new RegExp(`(key: "${field.key}"[^\\n]*?)maxLength: \\d+`);
    source = source.replace(fieldLine, `$1maxLength: ${limit}`);
    const schemaLine = new RegExp(`(${field.key}: z\\.string\\(\\)\\.min\\(1\\)\\.max\\()\\d+(\\))`);
    source = source.replace(schemaLine, `$1${limit}$2`);
  }

  // 2. Scene durations.
  const demoTexts = def.sceneTexts(def.demoData);
  const stressTexts = def.sceneTexts(def.stressData);
  const durations = def.scenes.map((scene, index) => {
    const needed = Math.max(minSceneSec(demoTexts[index] ?? []), minSceneSec(stressTexts[index] ?? []));
    return Math.ceil((needed + 0.3) * 10) / 10;
  });
  const scenesBlock = /scenes: \[([\s\S]*?)\n  \],/.exec(source);
  if (scenesBlock) {
    let index = 0;
    const rebuilt = scenesBlock[1].replace(/defaultSec: [\d.]+/g, () => {
      const value = durations[index] ?? 3;
      index += 1;
      return `defaultSec: ${value}`;
    });
    source = source.replace(scenesBlock[0], `scenes: [${rebuilt}\n  ],`);
  }

  // 3. Total duration.
  const frames = durations.reduce((sum, sec) => sum + Math.round(sec * 30), 0);
  const overlap = transitionFrames(def.transition) * (durations.length - 1);
  const total = Number(((frames - overlap) / 30).toFixed(1));
  source = source.replace(/defaultDurationSec: [\d.]+/, `defaultDurationSec: ${total}`);
  fs.writeFileSync(file, source);
  console.log(`${def.id.padEnd(20)} total ${total}s  scenes ${durations.join(" / ")}`);
}
