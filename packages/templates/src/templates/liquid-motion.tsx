import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { mix, withAlpha } from "../color";
import { Stage } from "../components";
import { CtaPlate, RevealText, field, stackTemplate, textBox } from "../kit";
import { springIn } from "../motion";
import type { SceneComponentProps } from "../types";

/** Organic closed path: a circle whose radius is modulated by sines. */
function blobPath(cx: number, cy: number, r: number, t: number, seed: number, points = 64): string {
  let d = "";
  for (let i = 0; i <= points; i += 1) {
    const a = (i / points) * Math.PI * 2;
    const k =
      1 +
      0.12 * Math.sin(a * 3 + t * 1.3 + seed) +
      0.07 * Math.sin(a * 5 - t * 0.9 + seed * 2) +
      0.04 * Math.sin(a * 7 + t * 1.7 + seed * 3);
    const x = cx + Math.cos(a) * r * k;
    const y = cy + Math.sin(a) * r * k;
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return `${d}Z`;
}

const Scene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const short = Math.min(width, height);
  const t = (frame + sceneIndex * 50) / 30;
  const grow = springIn(frame, fps, { durationInFrames: 36 });
  const a = theme.accent;
  const b = theme.secondary;
  const wide = width > height;
  // Blobs orbit the frame edges so the centre (text) stays calm.
  const blobs = [
    { x: 0.12, y: 0.2, r: 0.36, c1: a, c2: b, s: 1 },
    { x: 0.9, y: 0.78, r: 0.42, c1: b, c2: a, s: 2 },
    { x: wide ? 0.88 : 0.82, y: wide ? 0.12 : 0.1, r: 0.22, c1: mix(a, "#FFFFFF", 0.25), c2: a, s: 3 },
    { x: wide ? 0.1 : 0.15, y: wide ? 0.88 : 0.92, r: 0.26, c1: a, c2: mix(b, "#000000", 0.2), s: 4 },
  ];
  const orbit = (i: number) => ({
    dx: Math.sin(t * 0.6 + i * 1.7) * short * 0.06,
    dy: Math.cos(t * 0.5 + i * 1.3) * short * 0.05,
  });

  return (
    <Stage layout={layout}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(90% 80% at 50% 50%, ${mix(theme.primary, b, 0.12)} 0%, ${theme.primary} 70%)` }} />
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id={`goo-${sceneIndex}`}>
            <feGaussianBlur in="SourceGraphic" stdDeviation={short * 0.018} result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
          </filter>
          {blobs.map((bl, i) => (
            <linearGradient key={i} id={`lg-${sceneIndex}-${i}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={bl.c1} />
              <stop offset="100%" stopColor={bl.c2} />
            </linearGradient>
          ))}
        </defs>
        <g filter={`url(#goo-${sceneIndex})`}>
          {blobs.map((bl, i) => {
            const o = orbit(i);
            return <path key={i} d={blobPath(bl.x * width + o.dx, bl.y * height + o.dy, bl.r * short * grow, t, bl.s)} fill={`url(#lg-${sceneIndex}-${i})`} />;
          })}
          {[0, 1, 2].map((i) => {
            const o = orbit(i + 5);
            return (
              <circle
                key={`d${i}`}
                cx={width * (0.25 + i * 0.25) + o.dx * 2}
                cy={height * (i % 2 === 0 ? 0.08 : 0.94) + o.dy}
                r={short * 0.05 * grow}
                fill={i % 2 ? a : b}
              />
            );
          })}
        </g>
        {blobs.map((bl, i) => {
          const o = orbit(i);
          return (
            <path
              key={`h${i}`}
              d={blobPath(bl.x * width + o.dx - bl.r * short * 0.25, bl.y * height + o.dy - bl.r * short * 0.3, bl.r * short * 0.35 * grow, t, bl.s + 9)}
              fill={withAlpha("#FFFFFF", 0.12)}
            />
          );
        })}
      </svg>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(55% 45% at 50% 50%, ${withAlpha(theme.primary, 0.85)} 0%, ${withAlpha(theme.primary, 0)} 100%)` }} />
      <RevealText box={textBox(layout, "kicker")} reveal="blur" delay={6} />
      <RevealText box={textBox(layout, "title")} reveal="mask" delay={8} stagger={5} />
      <RevealText box={textBox(layout, "subtitle")} reveal="blur" delay={8} stagger={5} />
      <CtaPlate layout={layout} id="cta" delay={18} radius={999} />
    </Stage>
  );
};

export const liquidMotion = stackTemplate({
  id: "liquid-motion",
  name: "Suyuq harakat",
  category: "Promo",
  description:
    "Suyuq gradient shakllar bir-biriga quyilib, cho'zilib harakatlanadi (gooey effekt). Markazdagi matn tinch qoladi — moda, musiqa va lifestyle brendlari uchun.",
  tags: ["liquid", "blob", "gooey", "gradient", "fashion"],
  scenes: [
    { id: "liquid-motion-1", label: "1-sahna — sarlavha", defaultSec: 3.6 },
    { id: "liquid-motion-2", label: "2-sahna — tavsif", defaultSec: 4 },
    { id: "liquid-motion-3", label: "3-sahna — chaqiruv", defaultSec: 3.4 },
  ],
  fields: [
    field("title", "Sarlavha", "display", 28),
    field("kicker", "Yuqori yozuv", "caption", 30),
    field("subtitle", "Tavsif", "heading", 64),
    field("cta", "Chaqiruv", "body", 22),
  ],
  demo: {
    title: "Oqim bilan",
    kicker: "Yozgi kolleksiya · 2027",
    subtitle: "Rang, shakl va harakat — bir nafasda.",
    cta: "Kolleksiya",
  },
  stress: {
    title: "Ўзбекистон оқими",
    kicker: "Eng uzun yuqori yozuv matni",
    subtitle: "Uzoq tavsif: suyuq shakllar orasida har bir so'z aniq o'qiladi.",
    cta: "Hoziroq ko'rib chiqing",
  },
  thumbnailFrame: 60,
  theme: { primary: "#0B0614", secondary: "#6B4BFF", accent: "#FF5C8A" },
  transition: "fade",
  palette: (theme) => ({
    base: theme.primary,
    ink: "#FFFFFF",
    soft: mix(theme.primary, "#FFFFFF", 0.8),
    accent: theme.accent,
  }),
  stack: {
    width: { wide: 0.62, tall: 0.88 },
    scenes: [
      [{ key: "title", role: "display", weight: 800, maxLines: 2, share: 0.5 }],
      [
        { key: "kicker", role: "caption", uppercase: true, tone: "accent", weight: 700 },
        { key: "subtitle", role: "heading", weight: 600, maxLines: 3, share: 0.5 },
      ],
      [
        { key: "title", role: "heading", weight: 800, maxLines: 2, share: 0.32 },
        { key: "cta", role: "body", cta: true },
      ],
    ],
  },
  Scene,
  catalog: {
    categories: ["trending", "social", "3d", "new"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "unbounded",
    presets: ["Suyuq shakllar", "Shakl oʻzgarishi", "Niqobli ochilish", "Yumaloq tugma"],
  },
});
