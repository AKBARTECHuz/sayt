/**
 * Message cards for the home ribbon: serious, plain-spoken business ideas,
 * drawn crisply on canvas at high resolution (mipmapped in WebGL).
 */

export interface HeroMessage {
  label: string;
  text: string;
}

export const HERO_MESSAGES: HeroMessage[] = [
  { label: "Strategiya", text: "Birinchi uch soniya mijozning qarorini belgilaydi." },
  { label: "Brend", text: "Brend — bu vaʼda. Video — uning isboti." },
  { label: "Sifat", text: "Sifat tasodif emas. U aniq tizimdan tugʻiladi." },
  { label: "Ishonch", text: "Ishonch toza dizayn va izchil xabardan boshlanadi." },
  { label: "Hikoya", text: "Mahsulotni emas, u hal qiladigan muammoni koʻrsating." },
  { label: "Tezlik", text: "Gʻoyadan tayyor videogacha — soatlar emas, daqiqalar." },
  { label: "Izchillik", text: "Kuchli brendlar har bir kanalda bir xil ovozda gapiradi." },
  { label: "Natija", text: "Aniq maqsad. Toza dizayn. Oʻlchanadigan natija." },
  { label: "Eʼtibor", text: "Eʼtibor — eng qimmat valyuta. Uni harakat bilan qozoning." },
  { label: "Masshtab", text: "Bitta shablon — oʻnlab kampaniya, bir xil sifat." },
  { label: "Auditoriya", text: "Mijozingiz tilida, mijozingiz formatida gapiring." },
  { label: "Kelajak", text: "Bugungi professional video — ertangi sodiq mijoz." },
];

type Variant = "obsidian" | "ivory" | "electric" | "graphite";
const VARIANTS: Variant[] = ["obsidian", "ivory", "electric", "graphite"];

export interface CardFonts {
  sans: string;
  mono: string;
}

/** Resolve the next/font families from the CSS variables and wait for them. */
export async function loadCardFonts(): Promise<CardFonts> {
  const css = getComputedStyle(document.documentElement);
  const sans = css.getPropertyValue("--font-inter-tight").trim() || "Inter, system-ui, sans-serif";
  const mono = css.getPropertyValue("--font-plex-mono").trim() || "ui-monospace, monospace";
  try {
    await Promise.all([
      document.fonts.load(`600 100px ${sans}`, "BIZNES Oʻgʻ"),
      document.fonts.load(`500 40px ${mono}`, "FREUS 01"),
    ]);
  } catch {
    /* fall back to whatever is available */
  }
  return { sans, mono };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Draws one card. Width/height follow the ribbon card (2.1 : 1.32).
 * Layout: mono index + label, a hairline, the statement (fitted, ≤ 3 lines),
 * and the FREUS mark with a quiet signature.
 */
export function drawHeroCard(
  canvas: HTMLCanvasElement,
  message: HeroMessage,
  index: number,
  fonts: CardFonts,
  mark: HTMLImageElement | null,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  const u = W / 1000; // design unit
  const variant = VARIANTS[index % VARIANTS.length] as Variant;
  const pad = 70 * u;

  // ---- background
  const palette = {
    obsidian: { a: "#0d0f14", b: "#040406", ink: "#ffffff", soft: "#8d93a1", accent: "#6f9bff", line: "rgba(255,255,255,0.12)" },
    ivory: { a: "#f4f1ea", b: "#e7e2d8", ink: "#0b0b0c", soft: "#6a655b", accent: "#2f6bff", line: "rgba(11,11,12,0.14)" },
    electric: { a: "#1d4fe0", b: "#0a1a52", ink: "#ffffff", soft: "#c6d4ff", accent: "#ffffff", line: "rgba(255,255,255,0.22)" },
    graphite: { a: "#1b1d23", b: "#0f1014", ink: "#f3f4f7", soft: "#9aa0ac", accent: "#d9b26b", line: "rgba(255,255,255,0.1)" },
  }[variant];
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, palette.a);
  bg.addColorStop(1, palette.b);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  if (variant === "obsidian") {
    const glow = ctx.createRadialGradient(W * 0.88, H * 0.08, 0, W * 0.88, H * 0.08, W * 0.7);
    glow.addColorStop(0, "rgba(47,107,255,0.28)");
    glow.addColorStop(1, "rgba(47,107,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }
  if (variant === "electric") {
    const sheen = ctx.createLinearGradient(0, 0, W, 0);
    sheen.addColorStop(0, "rgba(255,255,255,0)");
    sheen.addColorStop(0.55, "rgba(255,255,255,0.08)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);
  }
  if (variant === "graphite") {
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = Math.max(1, u);
    for (let x = pad; x < W; x += 50 * u) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = pad; y < H; y += 50 * u) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }

  // ---- giant outline index (background accent)
  const num = String(index + 1).padStart(2, "0");
  ctx.save();
  ctx.font = `600 ${360 * u}px ${fonts.sans}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.lineWidth = Math.max(1, 1.6 * u);
  ctx.strokeStyle = palette.line;
  ctx.strokeText(num, W - pad * 0.6, H - pad * 0.35);
  ctx.restore();

  // ---- header: index · label, hairline
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = `500 ${22 * u}px ${fonts.mono}`;
  ctx.fillStyle = palette.accent;
  const head = `${num} · ${message.label.toUpperCase()}`;
  ctx.letterSpacing = `${3 * u}px`;
  ctx.fillText(head, pad, pad);
  ctx.letterSpacing = "0px";
  ctx.fillStyle = palette.line;
  ctx.fillRect(pad, pad + 48 * u, W - pad * 2, Math.max(1, 1.5 * u));

  // ---- statement: fit ≤ 3 lines inside the text box
  const boxW = W - pad * 2;
  const boxTop = pad + 92 * u;
  const boxBottom = H - pad - 70 * u;
  let size = 76 * u;
  let lines: string[] = [];
  for (; size > 34 * u; size -= 2 * u) {
    ctx.font = `600 ${size}px ${fonts.sans}`;
    ctx.letterSpacing = `${-0.03 * size}px`;
    lines = wrap(ctx, message.text, boxW);
    if (lines.length <= 3 && lines.length * size * 1.08 <= boxBottom - boxTop) break;
  }
  const lh = size * 1.08;
  const blockH = lines.length * lh;
  const top = boxTop + (boxBottom - boxTop - blockH) / 2;
  if (variant === "obsidian" || variant === "graphite") {
    const chrome = ctx.createLinearGradient(0, top, 0, top + blockH);
    chrome.addColorStop(0, "#ffffff");
    chrome.addColorStop(0.42, "#e6e9ef");
    chrome.addColorStop(0.56, "#b3b9c5");
    chrome.addColorStop(0.74, "#f1f3f7");
    chrome.addColorStop(1, "#cfd4dd");
    ctx.fillStyle = chrome;
  } else {
    ctx.fillStyle = palette.ink;
  }
  lines.forEach((line, i) => ctx.fillText(line, pad, top + i * lh));
  ctx.letterSpacing = "0px";

  // ---- footer: mark + signature
  const markSize = 40 * u;
  const fy = H - pad - markSize;
  if (mark && mark.complete && mark.naturalWidth) {
    if (variant === "ivory") {
      // On a light card the glass mark sits on a deliberate dark badge.
      const badge = ctx.createRadialGradient(pad + markSize / 2, fy + markSize * 0.35, 0, pad + markSize / 2, fy + markSize / 2, markSize * 0.6);
      badge.addColorStop(0, "#1a1d26");
      badge.addColorStop(1, "#08090c");
      ctx.fillStyle = badge;
      roundRect(ctx, pad, fy, markSize, markSize, markSize / 2);
      ctx.fill();
      const inset = markSize * 0.18;
      ctx.drawImage(mark, pad + inset, fy + inset, markSize - inset * 2, markSize - inset * 2);
    } else {
      ctx.drawImage(mark, pad, fy, markSize, markSize);
    }
  }
  ctx.font = `500 ${19 * u}px ${fonts.mono}`;
  ctx.fillStyle = palette.soft;
  ctx.textBaseline = "middle";
  ctx.letterSpacing = `${2 * u}px`;
  ctx.fillText("FREUS AI — BIZNES UCHUN MOTION VIDEO", pad + markSize + 18 * u, fy + markSize / 2);
  ctx.letterSpacing = "0px";

  // ---- hairline frame
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = Math.max(1, 2 * u);
  roundRect(ctx, u, u, W - 2 * u, H - 2 * u, 14 * u);
  ctx.stroke();
}
