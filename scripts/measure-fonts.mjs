import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const bin = execSync("ls -d apps/render/node_modules/.remotion/chrome-headless-shell/*/linux64/chrome-headless-shell-linux64/chrome-headless-shell").toString().trim();
process.env.LD_LIBRARY_PATH = `${process.cwd()}/.deps/lib:${process.env.LD_LIBRARY_PATH ?? ''}`;
const browser = await chromium.launch({ executablePath: path.resolve(bin), args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setContent(`<html><head>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&family=Montserrat:wght@400;500;600;700;800&family=Rubik:wght@400;500;600;700;800&family=Onest:wght@400;500;600;700;800&family=Unbounded:wght@400;500;600;700;800&display=block">
</head><body><canvas id="c"></canvas></body></html>`, { waitUntil: 'networkidle' });
const families = ['Inter','Manrope','Montserrat','Rubik','Onest','Unbounded'];
const samples = [
  'Har bir kadr — yangi imkoniyat',
  'Oʻzbekiston, gʻalaba — Ўзбекистон, ғалаба',
  'MOTION DESIGN',
  'FREUS AI',
  '01 / 04',
  '50%',
];
const result = await page.evaluate(async ({ families, samples }) => {
  await document.fonts.ready;
  const ctx = document.getElementById('c').getContext('2d');
  const out = {};
  for (const family of families) {
    for (const weight of [400, 800]) {
      ctx.font = `${weight} 100px "${family}"`;
      out[`${family}-${weight}`] = samples.map((s) => [s, ctx.measureText(s).width]);
    }
  }
  out.__loaded = [...document.fonts].map(f => f.family + ':' + f.weight + ':' + f.status).slice(0, 12);
  return out;
}, { families, samples });
console.log(JSON.stringify(result, null, 1).slice(0, 4000));
await browser.close();
