import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { mix, withAlpha } from "../color";
import { Stage } from "../components";
import { CtaPlate, RevealText, field, stackTemplate, textBox } from "../kit";
import { EASE_OUT, progress } from "../motion";
import type { SceneComponentProps, TextBox } from "../types";

const Ring: React.FC<{ cx: number; cy: number; r: number; width: number; dash: string; color: string; rotate: number; draw: number }> = ({ cx, cy, r, width, dash, color, rotate, draw }) => {
  const circ = 2 * Math.PI * r;
  return (
    <g transform={`rotate(${rotate.toFixed(2)} ${cx} ${cy})`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} opacity={0.9} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={width * 0.4} strokeDasharray={`${circ * draw} ${circ}`} opacity={0.35} />
    </g>
  );
};

const Scene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex, sceneDurationInFrames }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const short = Math.min(width, height);
  const c = theme.accent;
  const cx = width / 2;
  const cy = height / 2;
  const draw = progress(frame, 0, 40, EASE_OUT);
  const sweep = (frame * 3) % 360;
  const texts = layout.boxes.filter((b): b is TextBox => b.kind === "text");
  const minY = Math.min(...texts.map((t) => t.y));
  const maxY = Math.max(...texts.map((t) => t.y + t.h));
  const minX = Math.min(...texts.map((t) => t.x));
  const maxX = Math.max(...texts.map((t) => t.x + t.w));
  const pad = short * 0.035;
  const br = short * 0.04;
  const corners = [
    { x: minX - pad, y: minY - pad, sx: 1, sy: 1 },
    { x: maxX + pad, y: minY - pad, sx: -1, sy: 1 },
    { x: minX - pad, y: maxY + pad, sx: 1, sy: -1 },
    { x: maxX + pad, y: maxY + pad, sx: -1, sy: -1 },
  ];
  const coord = (seed: number) => (Math.sin(frame / 9 + seed) * 50 + 50).toFixed(2).padStart(5, "0");
  const bars = Array.from({ length: 12 }, (_, i) => 0.2 + Math.abs(Math.sin(frame / 8 + i * 0.7)) * 0.8);
  const fadeIn = interpolate(frame, [0, 12], [0, 1], { extrapolateRight: "clamp" });
  const tail = interpolate(frame, [sceneDurationInFrames - 10, sceneDurationInFrames], [1, 0.6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <Stage layout={layout}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(70% 70% at 50% 50%, ${mix(theme.primary, c, 0.12)} 0%, ${theme.primary} 70%)` }} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: `linear-gradient(${withAlpha(c, 0.05)} 1px, transparent 1px), linear-gradient(90deg, ${withAlpha(c, 0.05)} 1px, transparent 1px)`, backgroundSize: `${short / 16}px ${short / 16}px` }} />
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, opacity: fadeIn * tail }}>
        <Ring cx={cx} cy={cy} r={short * 0.44} width={2} dash={`${short * 0.01} ${short * 0.02}`} color={withAlpha(c, 0.5)} rotate={frame * 0.4} draw={draw} />
        <Ring cx={cx} cy={cy} r={short * 0.38} width={short * 0.012} dash={`${short * 0.25} ${short * 0.08} ${short * 0.04} ${short * 0.08}`} color={withAlpha(c, 0.35)} rotate={-frame * 0.7} draw={draw} />
        <Ring cx={cx} cy={cy} r={short * 0.48} width={1} dash={`2 ${short * 0.012}`} color={withAlpha(c, 0.6)} rotate={frame * 0.15} draw={draw} />
        {Array.from({ length: 72 }, (_, i) => {
          const a = (i / 72) * Math.PI * 2;
          const r1 = short * 0.4;
          const r2 = r1 + (i % 6 === 0 ? short * 0.025 : short * 0.012);
          return <line key={i} x1={cx + Math.cos(a) * r1} y1={cy + Math.sin(a) * r1} x2={cx + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2} stroke={withAlpha(c, i % 6 === 0 ? 0.6 : 0.25)} strokeWidth={1.5} opacity={draw} />;
        })}
      </svg>
      {/* radar sweep */}
      <div style={{ position: "absolute", left: cx - short * 0.44, top: cy - short * 0.44, width: short * 0.88, height: short * 0.88, borderRadius: "50%", background: `conic-gradient(from ${sweep}deg, ${withAlpha(c, 0.18)} 0deg, ${withAlpha(c, 0)} 60deg, ${withAlpha(c, 0)} 360deg)`, opacity: fadeIn }} />
      {/* text plate keeps contrast over the rings */}
      <div style={{ position: "absolute", left: minX - pad, top: minY - pad, width: maxX - minX + pad * 2, height: maxY - minY + pad * 2, background: withAlpha(theme.primary, 0.78) }} />
      {corners.map((k, i) => (
        <div key={i} style={{ position: "absolute", left: k.sx > 0 ? k.x : k.x - br, top: k.sy > 0 ? k.y : k.y - br, width: br * draw, height: br * draw, borderLeft: k.sx > 0 ? `2px solid ${c}` : undefined, borderRight: k.sx < 0 ? `2px solid ${c}` : undefined, borderTop: k.sy > 0 ? `2px solid ${c}` : undefined, borderBottom: k.sy < 0 ? `2px solid ${c}` : undefined }} />
      ))}
      {/* telemetry */}
      <div style={{ position: "absolute", left: width * 0.05, top: height * (height > width ? 0.13 : 0.06), color: withAlpha(c, 0.8), fontSize: short * 0.022, fontVariantNumeric: "tabular-nums", letterSpacing: "0.12em", lineHeight: 1.6, opacity: fadeIn }}>
        <div>{`LAT ${coord(1)}`}</div>
        <div>{`LON ${coord(2)}`}</div>
        <div>{`SYS ${String(Math.min(100, Math.round(draw * 100))).padStart(3, "0")}%`}</div>
      </div>
      <div style={{ position: "absolute", right: width * 0.05, bottom: height * (height > width ? 0.22 : 0.07), display: "flex", alignItems: "flex-end", gap: short * 0.006, height: short * 0.07, opacity: fadeIn }}>
        {bars.map((b, i) => (
          <div key={i} style={{ width: short * 0.008, height: `${(b * 100).toFixed(1)}%`, background: withAlpha(c, 0.75) }} />
        ))}
      </div>
      <RevealText box={textBox(layout, "status")} reveal="type" delay={6} />
      <RevealText box={textBox(layout, "title")} reveal="glitch" delay={14} stagger={3} />
      <RevealText box={textBox(layout, "subtitle")} reveal="type" delay={6} stagger={12} />
      <CtaPlate layout={layout} id="cta" delay={16} fill={c} />
    </Stage>
  );
};

export const hudInterface = stackTemplate({
  id: "hud-interface",
  name: "Futuristik interfeys",
  category: "Texnologiya",
  description:
    "Aylanuvchi konsentrik halqalar, radar sweep, telemetriya raqamlari va burchak qavslari ichida sarlavha terilib chiqadi. Tech launch, AI va gaming intro uchun.",
  tags: ["hud", "interface", "sci-fi", "radar", "tech"],
  scenes: [
    { id: "hud-interface-1", label: "1-sahna — sarlavha", defaultSec: 3.6 },
    { id: "hud-interface-2", label: "2-sahna — tavsif", defaultSec: 4 },
    { id: "hud-interface-3", label: "3-sahna — chaqiruv", defaultSec: 3.4 },
  ],
  fields: [
    field("status", "Holat yozuvi", "caption", 26),
    field("title", "Sarlavha", "heading", 26),
    field("subtitle", "Tavsif", "body", 76),
    field("cta", "Chaqiruv", "body", 20),
  ],
  demo: {
    status: "Tizim faol · v2.7",
    title: "ORION AI",
    subtitle: "Real vaqtda tahlil, bashorat va qaror qabul qiluvchi yadro.",
    cta: "Ishga tushirish",
  },
  stress: {
    status: "Eng uzun holat yozuvi",
    title: "ЎЗБЕК ОРИОН AI",
    subtitle: "Uzoq tavsif: halqalar orasida har bir so'z aniq o'qiladi va kesilmaydi.",
    cta: "Hoziroq ishga tushirish",
  },
  thumbnailFrame: 60,
  theme: { primary: "#03080C", secondary: "#0B2733", accent: "#3DF5C8" },
  transition: "fade",
  palette: (theme) => ({
    base: theme.primary,
    ink: "#FFFFFF",
    soft: mix(theme.primary, "#FFFFFF", 0.78),
    accent: theme.accent,
  }),
  stack: {
    width: { wide: 0.52, tall: 0.74 },
    region: (ctx) => {
      const h = ctx.shortSide * 0.62;
      const top = ctx.height / 2 - h / 2;
      return { x: ctx.safe.x, y: Math.max(ctx.safe.y, top), w: ctx.safe.w, h: Math.min(h, ctx.safe.h) };
    },
    scenes: [
      [
        { key: "status", role: "caption", tone: "accent", uppercase: true, weight: 600, letterSpacing: 4 },
        { key: "title", role: "heading", weight: 800, maxLines: 2, share: 0.42, maxFontSize: 140 },
      ],
      [{ key: "subtitle", role: "body", weight: 500, maxLines: 5, share: 0.8, maxFontSize: 52 }],
      [
        { key: "title", role: "heading", weight: 800, maxLines: 2, share: 0.4 },
        { key: "cta", role: "body", cta: true },
      ],
    ],
  },
  Scene,
  catalog: {
    categories: ["tech", "intro-outro", "3d", "premium", "new"],
    tier: "premium",
    version: "1.0.0",
    defaultFontId: "unbounded",
    presets: ["Konsentrik halqalar", "Radar aylanishi", "Yozuv mashinkasi", "Telemetriya"],
  },
});
