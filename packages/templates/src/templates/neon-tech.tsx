import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { mix, withAlpha } from "../color";
import { Stage } from "../components";
import { CtaPlate, RevealText, field, stackTemplate, textBox } from "../kit";
import { EASE_OUT, progress } from "../motion";
import type { SceneComponentProps, TextBox } from "../types";

const Scene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const short = Math.min(width, height);
  const neon = theme.accent;
  const alt = theme.secondary;
  const travel = (frame * 4) % (height / 10);
  const texts = layout.boxes.filter((b): b is TextBox => b.kind === "text");
  const minY = Math.min(...texts.map((t) => t.y));
  const maxY = Math.max(...texts.map((t) => t.y + t.h));
  const pad = short * 0.04;
  const frameBox = { x: layout.width * 0.08, y: minY - pad, w: layout.width * 0.84, h: maxY - minY + pad * 2 };
  const perimeter = 2 * (frameBox.w + frameBox.h);
  const draw = progress(frame, 0, 34, EASE_OUT);
  const flicker = frame % 47 === 3 || frame % 61 === 5 ? 0.55 : 1;

  return (
    <Stage layout={layout}>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${theme.primary} 0%, ${mix(theme.primary, alt, 0.18)} 58%, ${theme.primary} 100%)` }} />
      {/* horizon glow */}
      <div style={{ position: "absolute", left: 0, right: 0, top: height * 0.56, height: height * 0.08, background: `radial-gradient(60% 100% at 50% 100%, ${withAlpha(alt, 0.55)} 0%, ${withAlpha(alt, 0)} 100%)` }} />
      {/* perspective grid floor */}
      <div style={{ position: "absolute", left: -width * 0.5, right: -width * 0.5, top: height * 0.62, height: height * 0.9, transform: `perspective(${height * 0.7}px) rotateX(72deg)`, transformOrigin: "50% 0%" }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `linear-gradient(${withAlpha(neon, 0.55)} 2px, transparent 2px), linear-gradient(90deg, ${withAlpha(neon, 0.55)} 2px, transparent 2px)`,
            backgroundSize: `${width / 14}px ${height / 10}px`,
            backgroundPosition: `0 ${travel}px`,
          }}
        />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: height * 0.62, height: height * 0.38, background: `linear-gradient(180deg, ${withAlpha(theme.primary, 0.9)} 0%, ${withAlpha(theme.primary, 0)} 45%)` }} />

      {/* neon frame drawn with stroke-dashoffset */}
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, opacity: flicker }}>
        <rect
          x={frameBox.x}
          y={frameBox.y}
          width={frameBox.w}
          height={frameBox.h}
          fill={withAlpha(theme.primary, 0.72)}
          stroke={neon}
          strokeWidth={3}
          strokeDasharray={perimeter}
          strokeDashoffset={perimeter * (1 - draw)}
          style={{ filter: `drop-shadow(0 0 ${short * 0.01}px ${neon}) drop-shadow(0 0 ${short * 0.025}px ${withAlpha(neon, 0.6)})` }}
        />
        {[0, 1, 2, 3].map((i) => {
          const cx = i % 2 === 0 ? frameBox.x : frameBox.x + frameBox.w;
          const cy = i < 2 ? frameBox.y : frameBox.y + frameBox.h;
          return <circle key={i} cx={cx} cy={cy} r={short * 0.006} fill={alt} opacity={draw} />;
        })}
      </svg>

      <RevealText box={textBox(layout, "kicker")} reveal="type" delay={10} style={{ textShadow: `0 0 ${short * 0.012}px ${withAlpha(neon, 0.8)}` }} />
      <RevealText box={textBox(layout, "title")} reveal="glitch" delay={16} stagger={4} style={{ textShadow: `0 0 ${short * 0.018}px ${withAlpha(neon, 0.55)}` }} />
      <RevealText box={textBox(layout, "subtitle")} reveal="type" delay={8} stagger={10} />
      <CtaPlate layout={layout} id="cta" delay={18} fill={neon} style={{ boxShadow: `0 0 ${short * 0.03}px ${withAlpha(neon, 0.8)}` }} />

      {/* scanlines */}
      <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0 2px, transparent 2px 5px)", opacity: interpolate(frame % 90, [0, 45, 90], [0.6, 0.85, 0.6]), pointerEvents: "none" }} />
    </Stage>
  );
};

export const neonTech = stackTemplate({
  id: "neon-tech",
  name: "Neon texnologiya",
  category: "Texnologiya",
  description:
    "Perspektiv neon pol oldinga oqadi, ufq porlaydi, neon ramka chizilib chiqadi va sarlavha glitch bilan paydo bo'ladi. Gaming, tech launch va kiber mavzular uchun.",
  tags: ["neon", "synthwave", "glitch", "tech", "gaming"],
  scenes: [
    { id: "neon-tech-1", label: "1-sahna — sarlavha", defaultSec: 3.6 },
    { id: "neon-tech-2", label: "2-sahna — tavsif", defaultSec: 4 },
    { id: "neon-tech-3", label: "3-sahna — chaqiruv", defaultSec: 3.4 },
  ],
  fields: [
    field("kicker", "Tizim yozuvi", "caption", 28),
    field("title", "Sarlavha", "display", 24),
    field("subtitle", "Tavsif", "body", 80),
    field("cta", "Chaqiruv", "body", 20),
  ],
  demo: {
    kicker: "> tizim ishga tushdi",
    title: "NEON PULS",
    subtitle: "Kelajak tezligida ishlaydigan avlod platformasi bilan tanishing.",
    cta: "Kirish",
  },
  stress: {
    kicker: "> eng uzun tizim yozuvi matni",
    title: "ЎЗБЕК НЕОН ПУЛЬС",
    subtitle: "Uzoq tavsif: neon ramka ichida har bir so'z aniq va to'liq o'qiladi.",
    cta: "Hoziroq kirish",
  },
  thumbnailFrame: 60,
  theme: { primary: "#05030D", secondary: "#FF2BD6", accent: "#22E5FF" },
  transition: "wipe",
  palette: (theme) => ({
    base: theme.primary,
    ink: "#FFFFFF",
    soft: mix(theme.primary, "#FFFFFF", 0.8),
    accent: theme.accent,
  }),
  stack: {
    width: { wide: 0.72, tall: 0.78 },
    region: (ctx) => ({ x: ctx.safe.x, y: ctx.safe.y, w: ctx.safe.w, h: ctx.safe.h * (ctx.width > ctx.height ? 0.62 : 0.6) }),
    scenes: [
      [
        { key: "kicker", role: "caption", tone: "accent", weight: 500 },
        { key: "title", role: "display", weight: 800, maxLines: 2, share: 0.5 },
      ],
      [{ key: "subtitle", role: "body", weight: 500, maxLines: 4, share: 0.6, maxFontSize: 58 }],
      [
        { key: "title", role: "heading", weight: 800, maxLines: 2, share: 0.36 },
        { key: "cta", role: "body", cta: true },
      ],
    ],
  },
  Scene,
  catalog: {
    categories: ["tech", "trending", "intro-outro", "new"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "unbounded",
    presets: ["Neon pol", "Neon chiziq", "Glitch ochilish", "Ekran chiziqlari"],
  },
});
