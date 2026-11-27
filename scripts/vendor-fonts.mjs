/**
 * Downloads the curated Google Fonts as variable woff2 files, embeds them as
 * data URLs, and measures real per-character advance widths with the bundled
 * headless Chrome. Output:
 *   packages/templates/src/font-assets/<id>.ts   font binaries (lazy import)
 *   packages/templates/src/metrics/<id>.ts       advance widths per weight
 *
 * Why: this render environment cannot fetch fonts.gstatic.com through a CSS
 * @font-face (the request is aborted), so a remote font silently collapsed to
 * a fallback and broke layout. Vendored files make preview and MP4 identical
 * and offline-safe.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { execSync } from "node:child_process";

const ROOT = process.cwd();
const FONT_IDS = ["inter", "manrope", "montserrat", "rubik", "onest", "unbounded"];
const FAMILIES = {
  inter: "Inter",
  manrope: "Manrope",
  montserrat: "Montserrat",
  rubik: "Rubik",
  onest: "Onest",
  unbounded: "Unbounded",
};
const WEIGHTS = [400, 500, 600, 700, 800];
const RANGES = {
  inter: "100..900",
  manrope: "200..800",
  montserrat: "100..900",
  rubik: "300..900",
  onest: "100..900",
  unbounded: "200..900",
};
const SUBSETS = new Set(["latin", "latin-ext", "cyrillic", "cyrillic-ext"]);

const CHARS = [
  ..."abcdefghijklmnopqrstuvwxyz",
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  ..."0123456789",
  ...".,:;!?'\"()[]{}/\\-–—…·&@#%+*=<>€$№°©®™",
  ..."ĀāĂăĄąĆćČčĒēĘęĞğĮįŁłŃńŌōŐőŒœŘřŚśŞşŠšŪūŮůŸŹźŻż",
  ..."АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя",
  ..."ўЎқҚғҒҳҲ",
  ..."ʻʼʹ’‘“”",
  " ", "\u00A0",
].filter((c, i, all) => all.indexOf(c) === i);

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function parseFaces(css) {
  const faces = [];
  const blocks = css.split("@font-face").slice(1);
  let subset = "unknown";
  const commentRe = /\/\*\s*([a-z-]+)\s*\*\//g;
  const order = [...css.matchAll(commentRe)].map((m) => m[1]);
  blocks.forEach((block, index) => {
    subset = order[index] ?? "unknown";
    if (!SUBSETS.has(subset)) return;
    const weight = /font-weight:\s*([^;]+);/.exec(block)?.[1]?.trim() ?? "400";
    const range = /unicode-range:\s*([^;]+);/.exec(block)?.[1]?.trim() ?? "";
    const url = /src:\s*url\(([^)]+)\)/.exec(block)?.[1];
    if (url) faces.push({ subset, weight, range, url });
  });
  return faces;
}

async function main() {
  fs.mkdirSync(path.join(ROOT, "packages/templates/src/font-assets"), { recursive: true });
  fs.mkdirSync(path.join(ROOT, "packages/templates/src/metrics"), { recursive: true });

  const collected = {};
  for (const id of FONT_IDS) {
    const family = FAMILIES[id];
    const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${RANGES[id]}&display=block`;
    const css = await fetch(cssUrl, { headers: { "User-Agent": UA } }).then((r) => r.text());
    const faces = parseFaces(css);
    if (faces.length === 0) throw new Error(`no faces for ${family}`);
    const assets = [];
    for (const face of faces) {
      const bytes = Buffer.from(await fetch(face.url).then((r) => r.arrayBuffer()));
      assets.push({
        subset: face.subset,
        weight: face.weight,
        range: face.range,
        dataUrl: `data:font/woff2;base64,${bytes.toString("base64")}`,
      });
      console.log(`${family} ${face.subset} ${weightLabel(face.weight)} ${(bytes.length / 1024).toFixed(0)}KB`);
    }
    collected[id] = { family, assets };
  }

  // Measure real advance widths in the same headless Chrome the renderer uses.
  process.env.LD_LIBRARY_PATH = `${ROOT}/.deps/lib:${process.env.LD_LIBRARY_PATH ?? ""}`;
  const bin = execSync(
    "ls -d apps/render/node_modules/.remotion/chrome-headless-shell/*/linux64/chrome-headless-shell-linux64/chrome-headless-shell",
  )
    .toString()
    .trim();
  const browser = await chromium.launch({ executablePath: path.resolve(ROOT, bin), args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.goto("https://example.com");

  const metrics = await page.evaluate(
    async ({ families, weights, chars, binaries }) => {
      const out = {};
      for (const [id, family] of Object.entries(families)) {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        for (const asset of binaries[id]) {
          const face = new FontFace(family, `url(${asset})`, { weight: "100 900", display: "block" });
          await face.load();
          document.fonts.add(face);
        }
        out[id] = {};
        for (const weight of weights) {
          ctx.font = `${weight} 1000px "${family}"`;
          const table = {};
          for (const ch of chars) {
            table[ch] = Number((ctx.measureText(ch).width / 1000).toFixed(3));
          }
          const sample = "Oʻzbekiston, gʻalaba — Ўзбекистон, ғалаба";
          const composed = [...sample].reduce((sum, ch) => sum + (table[ch] ?? 0.55), 0);
          const measured = ctx.measureText(sample).width / 1000;
          console.log(
            `${family} ${weight}: composed=${composed.toFixed(2)}em measured=${measured.toFixed(2)}em err=${(((composed - measured) / measured) * 100).toFixed(1)}%`,
          );
          out[id][weight] = table;
        }
      }
      return out;
    },
    {
      families: FAMILIES,
      weights: WEIGHTS,
      chars: CHARS,
      binaries: Object.fromEntries(
        FONT_IDS.map((id) => [id, collected[id].assets.map((a) => a.dataUrl)]),
      ),
    },
  );

  await browser.close();

  for (const id of FONT_IDS) {
    const { family, assets } = collected[id];
    const assetFile = `/* Generated by scripts/vendor-fonts.mjs — do not edit. */\n`;
    fs.writeFileSync(
      path.join(ROOT, `packages/templates/src/font-assets/${id}.ts`),
      `${assetFile}export const family = ${JSON.stringify(family)};\nexport const faces = ${JSON.stringify(
        assets.map((a) => ({ range: a.range, dataUrl: a.dataUrl })),
      )} as const;\n`,
    );
    fs.writeFileSync(
      path.join(ROOT, `packages/templates/src/metrics/${id}.ts`),
      `${assetFile}export const advances: Record<number, Record<string, number>> = ${JSON.stringify(
        metrics[id],
      )};\n`,
    );
  }
  console.log("fonts vendored and measured");
}

function weightLabel(weight) {
  return weight;
}

await main();
