#!/usr/bin/env node
// Copies out/thumbnails/*.webp → apps/web/public/thumbnails/ and removes
// stale files there, so the gallery always shows the latest renders.
// Usage: node scripts/sync-thumbnails.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "out/thumbnails");
const DEST = path.join(ROOT, "apps/web/public/thumbnails");

if (!fs.existsSync(SRC)) {
  console.error("out/thumbnails yoʻq — avval: npm run thumbnails");
  process.exit(1);
}

const wanted = fs.readdirSync(SRC).filter((name) => name.endsWith(".webp"));
fs.mkdirSync(DEST, { recursive: true });

let copied = 0;
for (const name of wanted) {
  const from = path.join(SRC, name);
  const to = path.join(DEST, name);
  const same =
    fs.existsSync(to) && Buffer.compare(fs.readFileSync(from), fs.readFileSync(to)) === 0;
  if (!same) {
    fs.copyFileSync(from, to);
    copied += 1;
  }
}

let removed = 0;
for (const name of fs.readdirSync(DEST)) {
  if (!wanted.includes(name)) {
    fs.rmSync(path.join(DEST, name));
    removed += 1;
  }
}

console.log(`thumbnails: ${wanted.length} ta, ${copied} yangilandi, ${removed} eskisi oʻchirildi → apps/web/public/thumbnails`);
