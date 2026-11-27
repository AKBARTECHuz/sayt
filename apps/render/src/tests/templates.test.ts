/**
 * Layout + schema contract tests. Pure Node — no browser, no renderer.
 *
 * For every template, every format, demo and stress content:
 *  - the content passes its strict zod schema
 *  - every text box sits inside the safe area
 *  - every text fits (never clipped, never below the minimum size)
 *  - text contrast against its own background is at least 4.5:1
 *  - scene durations satisfy the read-time rule
 */
import {
  FORMAT_IDS,
  contrastRatio,
  minFontSize,
  readTimeIssues,
  safeRect,
  TEMPLATES,
  wordCount,
} from "@freus/templates";
import type { FormatId, TemplateDefinition, TextBox } from "@freus/templates";

interface Failure {
  template: string;
  format: FormatId;
  data: string;
  message: string;
}

const failures: Failure[] = [];
let checks = 0;

function fail(template: string, format: FormatId, data: string, message: string): void {
  failures.push({ template, format, data, message });
}

function checkLayout(
  def: TemplateDefinition,
  format: FormatId,
  dataName: string,
  content: Record<string, string | number>,
): void {
  const theme = def.defaultTheme;
  const safe = safeRect(format);
  def.scenes.forEach((scene, sceneIndex) => {
    const layout = def.layout({ format, content, theme, sceneIndex, fontId: "inter" });
    if (layout.width === 0 || layout.height === 0) {
      fail(def.id, format, dataName, `${scene.id}: empty layout`);
      return;
    }
    for (const box of layout.boxes) {
      if (box.kind !== "text") continue;
      const text = box as TextBox;
      checks += 1;
      const where = `${scene.id}/${text.id}`;
      if (text.fits !== true) {
        fail(def.id, format, dataName, `${where}: text does not fit even at ${text.fontSize}px`);
      }
      if (text.fontSize + 0.01 < minFontSize(text.role)) {
        fail(def.id, format, dataName, `${where}: ${text.fontSize}px below the ${text.role} minimum`);
      }
      if (text.lines.length * text.fontSize * text.lineHeight > text.h + 1) {
        fail(def.id, format, dataName, `${where}: ${text.lines.length} lines overflow the box height`);
      }
      const ratio = contrastRatio(text.color, text.bg);
      if (ratio < 4.5) {
        fail(def.id, format, dataName, `${where}: contrast ${ratio.toFixed(2)}:1 < 4.5:1`);
      }
      if (text.x < safe.x - 0.5 || text.y < safe.y - 0.5) {
        fail(def.id, format, dataName, `${where}: starts outside the safe area`);
      }
      if (text.x + text.w > safe.x + safe.w + 0.5 || text.y + text.h > safe.y + safe.h + 0.5) {
        fail(
          def.id,
          format,
          dataName,
          `${where}: ends outside the safe area (${Math.round(text.x + text.w)}×${Math.round(text.y + text.h)} vs ${safe.x + safe.w}×${safe.y + safe.h})`,
        );
      }
      const longest = Math.max(0, ...text.lines.map((line) => line.length));
      if (longest === 0) {
        fail(def.id, format, dataName, `${where}: rendered no characters`);
      }
    }
  });
}

for (const def of TEMPLATES) {
  const defaultDurations = def.scenes.map((scene) => scene.defaultSec);

  for (const [name, content] of [
    ["demo", def.demoData],
    ["stress", def.stressData],
  ] as const) {
    const parsed = def.schema.safeParse(content);
    checks += 1;
    if (!parsed.success) {
      fail(def.id, "9:16", name, `schema: ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
      continue;
    }
    for (const format of FORMAT_IDS) {
      checkLayout(def, format, name, content);
    }
  }

  // Read time only constrains the shipped default timing.
  const issues = readTimeIssues(def, def.demoData, defaultDurations);
  checks += 1;
  for (const issue of issues) {
    fail(def.id, "9:16", "demo", `${issue.sceneId}: ${issue.givenSec}s < ${issue.minSec}s read time`);
  }

  checks += 1;
  const total = defaultDurations.reduce((a, b) => a + b, 0);
  if (total < def.minDurationSec || total > def.maxDurationSec) {
    fail(def.id, "9:16", "demo", `total ${total}s outside ${def.minDurationSec}–${def.maxDurationSec}s`);
  }

  // Every editable field must map to a real content key, and every content key
  // must be editable — no phantom controls, no hidden data.
  checks += 1;
  const fieldKeys = def.editableFields.map((f) => f.key).sort();
  const contentKeys = Object.keys(def.demoData).sort();
  if (JSON.stringify(fieldKeys) !== JSON.stringify(contentKeys)) {
    fail(
      def.id,
      "9:16",
      "demo",
      `editable fields [${fieldKeys.join(", ")}] do not match content keys [${contentKeys.join(", ")}]`,
    );
  }
  for (const field of def.editableFields) {
    if (field.type === "text") {
      checks += 1;
      const value = def.demoData[field.key];
      const stress = def.stressData[field.key];
      if (typeof value !== "string" || typeof stress !== "string") {
        fail(def.id, "9:16", "demo", `${field.key}: expected text`);
        continue;
      }
      if (field.maxLength && value.length > field.maxLength) {
        fail(def.id, "9:16", "demo", `${field.key}: demo text longer than maxLength`);
      }
      if (field.maxLength && stress.length > field.maxLength) {
        fail(def.id, "9:16", "stress", `${field.key}: stress text longer than maxLength`);
      }
      if (field.role && wordCount(value) === 0) {
        fail(def.id, "9:16", "demo", `${field.key}: empty text`);
      }
    }
  }
}

const width = Math.max(...TEMPLATES.map((t) => t.id.length));
if (failures.length === 0) {
  console.log(`\nPASS — ${checks} checks across ${TEMPLATES.length} templates × 4 formats (demo + stress)\n`);
  for (const def of TEMPLATES) {
    console.log(`  ✔ ${def.id.padEnd(width)} ${def.scenes.length} scenes · ${def.editableFields.length} fields`);
  }
} else {
  console.error(`\nFAIL — ${failures.length} of ${checks} checks failed\n`);
  const grouped = new Map<string, Failure[]>();
  for (const failure of failures) {
    const key = `${failure.template} · ${failure.format} · ${failure.data}`;
    const list = grouped.get(key) ?? [];
    list.push(failure);
    grouped.set(key, list);
  }
  for (const [key, list] of grouped) {
    console.error(key);
    for (const item of list) console.error(`   - ${item.message}`);
  }
  process.exitCode = 1;
}
