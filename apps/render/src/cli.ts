import fs from "node:fs";
import path from "node:path";
import {
  FORMATS,
  FORMAT_IDS,
  TEMPLATES,
  getTemplate,
  scenePlanSchema,
} from "@freus/templates";
import type { FormatId, RenderProps } from "@freus/templates";
import { PREVIEW_DIR, RENDER_DIR, THUMB_DIR, WEB_PUBLIC, stillPath, videoPath } from "./lib/paths";
import { ensureBrowserLibs } from "./lib/browser-libs";
import { BrowserSession, expectedFrames, planFor, renderPosterStill, renderPreview, renderThumb, renderVideo } from "./lib/pipeline";
import { probeVideo } from "./lib/probe";

interface ManifestEntry {
  file: string;
  templateId: string;
  format: FormatId;
  width: number;
  height: number;
  fps: number;
  durationSec: number;
  frames: number;
  renderSec: number;
  renderedAt: string;
}

const MANIFEST = path.join(RENDER_DIR, "manifest.json");

ensureBrowserLibs();

function flags(argv: string[]): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i] as string;
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      out[key] = next;
      i += 1;
    } else {
      out[key] = true;
    }
  }
  return out;
}

function loadManifest(): Record<string, ManifestEntry> {
  if (!fs.existsSync(MANIFEST)) return {};
  try {
    return JSON.parse(fs.readFileSync(MANIFEST, "utf8")) as Record<string, ManifestEntry>;
  } catch {
    return {};
  }
}

function saveManifest(entries: Record<string, ManifestEntry>): void {
  fs.mkdirSync(RENDER_DIR, { recursive: true });
  fs.writeFileSync(MANIFEST, `${JSON.stringify(Object.values(entries), null, 2)}\n`);
}

function assertFormat(value: unknown): FormatId {
  if (typeof value === "string" && (FORMAT_IDS as string[]).includes(value)) {
    return value as FormatId;
  }
  throw new Error(`--format ${String(value)} qoʻllab-quvvatlanmaydi. Variantlar: ${FORMAT_IDS.join(", ")}`);
}

function readPlan(file: string): Partial<RenderProps> {
  const plan = scenePlanSchema.parse(JSON.parse(fs.readFileSync(file, "utf8")) as unknown);
  return {
    format: plan.format,
    content: plan.content,
    theme: plan.theme,
    fontId: plan.fontId,
    logo: plan.logo,
    sceneDurations: plan.sceneDurations,
  };
}

function listFor(opts: Record<string, string | boolean>) {
  const only = typeof opts.template === "string" ? opts.template.split(",") : null;
  const formats = typeof opts.format === "string" ? [assertFormat(opts.format)] : FORMAT_IDS;
  const templates = TEMPLATES.filter((t) => !only || only.includes(t.id));
  if (templates.length === 0) throw new Error("Shablon topilmadi");
  return { templates, formats };
}

async function renderOne(
  session: BrowserSession,
  defId: string,
  format: FormatId,
  data?: string,
): Promise<void> {
  const def = getTemplate(defId);
  if (!def) throw new Error(`Nomaʼlum shablon: ${defId}`);
  const overrides = data ? readPlan(data) : {};
  const props = planFor(def, format, { ...overrides, templateId: def.id, format });
  const file = videoPath(def.id, format);
  const spec = FORMATS[format];
  const frames = expectedFrames(def, props.sceneDurations);
  console.log(`\n▶ ${def.id} · ${format} · ${frames} kadr (${(frames / def.fps).toFixed(1)}s)`);
  const renderSec = await renderVideo(session, def, props, file);
  const manifest = loadManifest();
  manifest[`${def.id}-${format}`] = {
    file: path.relative(path.dirname(MANIFEST), file),
    templateId: def.id,
    format,
    width: spec.width,
    height: spec.height,
    fps: def.fps,
    durationSec: Number((frames / def.fps).toFixed(3)),
    frames,
    renderSec: Number(renderSec.toFixed(1)),
    renderedAt: new Date().toISOString(),
  };
  saveManifest(manifest);
  console.log(`✔ ${path.relative(process.cwd(), file)}`);
}

async function withSession(fn: (session: BrowserSession) => Promise<void>): Promise<void> {
  const session = new BrowserSession();
  try {
    await fn(session);
  } finally {
    await session.close();
  }
}

async function commandRender(args: string[]): Promise<void> {
  const opts = flags(args);
  if (!opts.template) throw new Error("--template <id> talab qilinadi");
  await withSession((session) =>
    renderOne(
      session,
      String(opts.template),
      assertFormat(opts.format ?? "9:16"),
      typeof opts.data === "string" ? opts.data : undefined,
    ),
  );
}

/** Renders every template × format in ONE process with ONE shared browser. */
async function commandRenderAll(args: string[]): Promise<void> {
  const opts = flags(args);
  const { templates, formats } = listFor(opts);
  const resume = opts.resume === true;
  const manifest = loadManifest();
  const started = Date.now();
  const total = templates.length * formats.length;
  const failed: string[] = [];
  let done = 0;
  await withSession(async (session) => {
    for (const def of templates) {
      for (const format of formats) {
        const key = `${def.id}-${format}`;
        done += 1;
        if (resume && manifest[key] && fs.existsSync(videoPath(def.id, format))) {
          console.log(`— ${done}/${total} ${key}: mavjud, oʻtkazib yuborildi (--resume)`);
          continue;
        }
        try {
          await renderOne(session, def.id, format);
        } catch (error) {
          failed.push(key);
          console.error(`✖ ${key}: ${error instanceof Error ? error.message : String(error)}`);
        }
        console.log(`— ${done}/${total}`);
      }
    }
  });
  console.log(`\n${total - failed.length}/${total} video · ${((Date.now() - started) / 60000).toFixed(1)} daqiqa`);
  if (failed.length > 0) {
    console.error(`Muvaffaqiyatsiz: ${failed.join(", ")} — qayta: npm run render:all -- --resume`);
    process.exitCode = 1;
  }
}

async function commandThumbnails(args: string[]): Promise<void> {
  const opts = flags(args);
  const { templates, formats } = listFor(opts);
  fs.mkdirSync(THUMB_DIR, { recursive: true });
  const failed: string[] = [];
  let count = 0;
  await withSession(async (session) => {
    for (const def of templates) {
      for (const format of formats) {
        const props = planFor(def, format);
        const webp = stillPath(def.id, format, "webp");
        try {
          await renderThumb(session, def, props, webp, def.thumbnailFrame, "webp");
          count += 1;
          console.log(`✔ ${path.relative(process.cwd(), webp)}`);
        } catch (error) {
          failed.push(`${def.id}-${format}`);
          console.error(`✖ ${def.id} ${format}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    }
  });
  console.log(`\n${count}/${templates.length * formats.length} thumbnail`);
  if (failed.length > 0) process.exitCode = 1;
}

/**
 * Catalog media for the web app, per template (16:9, designed font):
 *   previews/<id>.webp   1280×720 poster at the thumbnail frame (sharp on 2x screens)
 *   previews/<id>.mp4    640×360, muted — only with --video
 *   previews/<id>-hd.mp4 1280×720 — only with --hd (featured hero)
 */
async function commandPreviews(args: string[]): Promise<void> {
  const opts = flags(args);
  const ids = typeof opts.template === "string" ? String(opts.template).split(",") : null;
  const templates = TEMPLATES.filter((t) => !ids || ids.includes(t.id));
  const hd = typeof opts.hd === "string" ? String(opts.hd).split(",") : [];
  const hero = typeof opts.hero === "string" ? String(opts.hero).split(",") : [];
  fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  const failed: string[] = [];
  await withSession(async (session) => {
    for (const def of templates) {
      const format = def.supportedFormats.includes("16:9") ? "16:9" : def.supportedFormats[0]!;
      const props = planFor(def, format, { fontId: def.catalog.defaultFontId });
      try {
        await renderPosterStill(session, def, props, path.join(PREVIEW_DIR, `${def.id}.webp`), def.thumbnailFrame, 2 / 3);
        console.log(`✔ ${def.id}.webp`);
        if (hero.includes(def.id)) {
          await renderPosterStill(session, def, props, path.join(PREVIEW_DIR, `${def.id}-hero.webp`), def.thumbnailFrame, 2 / 3);
          console.log(`✔ ${def.id}-hero.webp`);
        }
        if (opts.video === true) {
          await renderPreview(session, def, props, path.join(PREVIEW_DIR, `${def.id}.mp4`), 1 / 3, 30);
        }
        if (hd.includes(def.id)) {
          await renderPreview(session, def, props, path.join(PREVIEW_DIR, `${def.id}-hd.mp4`), 2 / 3, 27);
        }
      } catch (error) {
        failed.push(def.id);
        console.error(`✖ ${def.id}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  });
  // Sync to the web app.
  const dest = path.join(WEB_PUBLIC, "previews");
  fs.mkdirSync(dest, { recursive: true });
  for (const name of fs.readdirSync(PREVIEW_DIR)) {
    fs.copyFileSync(path.join(PREVIEW_DIR, name), path.join(dest, name));
  }
  console.log(`\n${templates.length - failed.length}/${templates.length} preview → apps/web/public/previews`);
  if (failed.length) process.exitCode = 1;
}

async function commandQa(): Promise<void> {
  const entries = Object.values(loadManifest());
  if (entries.length === 0) {
    console.error("FAIL — render qilingan video yoʻq. Avval npm run render:all ishga tushiring.");
    process.exitCode = 1;
    return;
  }
  const results: { file: string; pass: boolean; notes: string[] }[] = [];
  for (const entry of entries) {
    const file = path.resolve(path.dirname(MANIFEST), entry.file);
    const notes: string[] = [];
    if (!fs.existsSync(file)) {
      results.push({ file: entry.file, pass: false, notes: ["fayl yoʻq"] });
      continue;
    }
    const info = await probeVideo(file);
    if (info.width !== entry.width || info.height !== entry.height) {
      notes.push(`resolution ${info.width}x${info.height} ≠ ${entry.width}x${entry.height}`);
    }
    if (Math.abs(info.fps - entry.fps) > 0.1) notes.push(`fps ${info.fps} ≠ ${entry.fps}`);
    if (!/^(h264|avc1|avc3)$/.test(info.codec)) notes.push(`codec ${info.codec} ≠ h264`);
    if (Math.abs(info.durationSec - entry.durationSec) > 0.35) {
      notes.push(`duration ${info.durationSec.toFixed(2)}s ≠ ${entry.durationSec.toFixed(2)}s`);
    }
    results.push({ file: entry.file, pass: notes.length === 0, notes });
  }
  const width = Math.max(...results.map((r) => r.file.length));
  console.log("\nQA — resolution · 30fps · H.264 · duration\n");
  for (const result of results) {
    console.log(`${result.pass ? "PASS" : "FAIL"}  ${result.file.padEnd(width)}  ${result.notes.join(" | ")}`);
  }
  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} PASS`);
  if (failed.length > 0) process.exitCode = 1;
}

function commandList(): void {
  for (const def of TEMPLATES) {
    console.log(`${def.id.padEnd(20)} ${def.name.padEnd(28)} ${def.category.padEnd(14)} ${def.defaultDurationSec}s`);
  }
}

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);
  switch (command) {
    case "render":
      await commandRender(rest);
      break;
    case "render-all":
      await commandRenderAll(rest);
      break;
    case "thumbnails":
      await commandThumbnails(rest);
      break;
    case "previews":
      await commandPreviews(rest);
      break;
    case "qa":
      await commandQa();
      break;
    case "list":
      commandList();
      break;
    default:
      console.log(
        [
          "FREUS render CLI",
          "",
          "  render --template <id> --format 9:16 [--data plan.json]",
          "  render-all [--format 9:16] [--template id1,id2] [--resume]",
          "  thumbnails [--format 9:16] [--template id1,id2]",
          "  qa",
          "  list",
        ].join("\n"),
      );
      if (command) process.exitCode = 1;
  }
}

void main().catch((error) => {
  console.error(`\n✖ ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
