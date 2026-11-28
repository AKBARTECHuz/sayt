import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { mix } from "../color";
import { Stage } from "../components";
import { CtaPlate, RevealText, field, stackTemplate, textBox } from "../kit";
import type { LayoutContext } from "../layout";
import { springIn } from "../motion";
import type { Box, SceneComponentProps } from "../types";

function areas(width: number, height: number): { grid: Box; panel: Box } {
  const wide = width > height;
  if (wide) {
    const panelW = width * 0.42;
    return { grid: { x: 0, y: 0, w: width - panelW, h: height }, panel: { x: width - panelW, y: 0, w: panelW, h: height } };
  }
  const panelH = height * (width === height ? 0.5 : 0.46);
  return { grid: { x: 0, y: 0, w: width, h: height - panelH }, panel: { x: 0, y: height - panelH, w: width, h: panelH } };
}

function region(ctx: LayoutContext): Box {
  const { panel } = areas(ctx.width, ctx.height);
  const pad = ctx.shortSide * 0.06;
  const x = Math.max(ctx.safe.x, panel.x + pad);
  const y = Math.max(ctx.safe.y, panel.y + pad);
  const right = Math.min(ctx.safe.x + ctx.safe.w, panel.x + panel.w - pad);
  const bottomEdge = Math.min(ctx.safe.y + ctx.safe.h, panel.y + panel.h - pad);
  return { x, y, w: right - x, h: bottomEdge - y };
}

type Kind = "circle" | "square" | "quarter" | "triangle" | "half" | "ring";
const KINDS: Kind[] = ["circle", "quarter", "square", "triangle", "half", "ring", "quarter", "circle", "half", "square", "triangle", "ring", "circle", "quarter", "half"];

const GeoShape: React.FC<{ kind: Kind; size: number; color: string; turn: number }> = ({ kind, size, color, turn }) => {
  const common: React.CSSProperties = { position: "absolute", inset: size * 0.1, transform: `rotate(${turn}deg)` };
  if (kind === "circle") return <div style={{ ...common, borderRadius: "50%", background: color }} />;
  if (kind === "ring") return <div style={{ ...common, borderRadius: "50%", border: `${size * 0.12}px solid ${color}` }} />;
  if (kind === "square") return <div style={{ ...common, inset: size * 0.16, background: color }} />;
  if (kind === "quarter") return <div style={{ ...common, borderTopLeftRadius: "100%", background: color }} />;
  if (kind === "half") return <div style={{ ...common, top: size * 0.35, borderRadius: `${size}px ${size}px 0 0`, background: color }} />;
  return <div style={{ ...common, background: color, clipPath: "polygon(50% 0, 100% 100%, 0 100%)" }} />;
};

const Scene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const { grid, panel } = areas(width, height);
  const wide = width > height;
  const cols = wide ? 4 : 4;
  const rowsN = wide ? 4 : width === height ? 2 : 3;
  const cell = Math.min(grid.w / cols, grid.h / rowsN);
  const offX = grid.x + (grid.w - cell * cols) / 2;
  const offY = grid.y + (grid.h - cell * rowsN) / 2;
  const palette = [theme.accent, theme.secondary, "#111111", mix(theme.accent, "#FFFFFF", 0.45), theme.secondary];
  return (
    <Stage layout={layout}>
      <div style={{ position: "absolute", inset: 0, background: mix(theme.primary, "#FFFFFF", 0.92) }} />
      {Array.from({ length: cols * rowsN }, (_, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const kind = KINDS[(i + sceneIndex * 4) % KINDS.length] as Kind;
        const delay = (c + r) * 3 + (i % 2) * 2;
        const p = springIn(frame, fps, { delay, durationInFrames: 22 });
        const bg = (i + r + sceneIndex) % 3 === 0 ? mix(theme.primary, "#FFFFFF", 0.82) : "transparent";
        const turn = ((i * 90 + sceneIndex * 90) % 360) * (1 - p) + Math.round(i % 4) * 90 + Math.sin((frame + i * 10) / 40) * 6;
        return (
          <div key={i} style={{ position: "absolute", left: offX + c * cell, top: offY + r * cell, width: cell, height: cell, background: bg }}>
            <div style={{ position: "absolute", inset: 0, transform: `scale(${p.toFixed(4)})`, opacity: p }}>
              <GeoShape kind={kind} size={cell} color={palette[(i + sceneIndex) % palette.length] as string} turn={turn} />
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: panel.x, top: panel.y, width: panel.w, height: panel.h, background: theme.primary, transform: `translate3d(${wide ? (1 - springIn(frame, fps, { durationInFrames: 24 })) * panel.w * 0.3 : 0}px, ${wide ? 0 : (1 - springIn(frame, fps, { durationInFrames: 24 })) * panel.h * 0.3}px, 0)` }} />
      <RevealText box={textBox(layout, "kicker")} reveal="rise" delay={10} />
      <RevealText box={textBox(layout, "title")} reveal="mask" delay={12} stagger={4} />
      <RevealText box={textBox(layout, "subtitle")} reveal="rise" delay={8} stagger={4} />
      <CtaPlate layout={layout} id="cta" delay={16} />
    </Stage>
  );
};

export const geoAbstract = stackTemplate({
  id: "geo-abstract",
  name: "Abstrakt geometriya",
  category: "Korporativ",
  description:
    "Bauhaus ruhidagi grid: doira, uchburchak, chorak va halqalar diagonal to'lqin bilan aylanib joyiga tushadi, yonidagi panelda aniq tipografiya.",
  tags: ["geometry", "bauhaus", "grid", "shapes", "brand"],
  scenes: [
    { id: "geo-abstract-1", label: "1-sahna — sarlavha", defaultSec: 3.6 },
    { id: "geo-abstract-2", label: "2-sahna — tavsif", defaultSec: 4 },
    { id: "geo-abstract-3", label: "3-sahna — chaqiruv", defaultSec: 3.4 },
  ],
  fields: [
    field("kicker", "Yuqori yozuv", "caption", 26),
    field("title", "Sarlavha", "heading", 34),
    field("subtitle", "Tavsif", "body", 84),
    field("cta", "Chaqiruv", "body", 20),
  ],
  demo: {
    kicker: "Brend tizimi",
    title: "Shakl — bu xabar",
    subtitle: "Aniq geometriya brendingizni har qanday ekranda tanilarli qiladi.",
    cta: "Batafsil",
  },
  stress: {
    kicker: "Eng uzun yuqori yozuv",
    title: "Ўзбекистон: шакл — бу хабар",
    subtitle: "Uzoq tavsif: panel ichida har bir so'z o'qiladi va geometriya bilan to'qnashmaydi.",
    cta: "Batafsil ko'rish",
  },
  thumbnailFrame: 60,
  theme: { primary: "#14161C", secondary: "#2D5BFF", accent: "#FFB020" },
  transition: "slide-left",
  palette: (theme) => ({
    base: theme.primary,
    ink: "#FFFFFF",
    soft: mix(theme.primary, "#FFFFFF", 0.75),
    accent: theme.accent,
  }),
  stack: {
    region,
    align: "left",
    width: { wide: 1, tall: 1 },
    scenes: [
      [
        { key: "kicker", role: "caption", uppercase: true, weight: 700, tone: "accent" },
        { key: "title", role: "heading", weight: 800, maxLines: 3, share: 0.6 },
      ],
      [{ key: "subtitle", role: "body", weight: 500, maxLines: 5, share: 0.8, maxFontSize: 56 }],
      [
        { key: "title", role: "heading", weight: 800, maxLines: 3, share: 0.62 },
        { key: "cta", role: "body", cta: true },
      ],
    ],
  },
  Scene,
  catalog: {
    categories: ["business", "logo", "3d", "new"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "montserrat",
    presets: ["Bauhaus toʻri", "Diagonal toʻlqin", "Aylanib kirish", "Panel surilishi"],
  },
});
