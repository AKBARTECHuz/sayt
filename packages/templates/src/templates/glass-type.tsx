import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { mix, withAlpha } from "../color";
import { Stage } from "../components";
import { CtaPlate, RevealText, field, stackTemplate, textBox } from "../kit";
import type { LayoutContext } from "../layout";
import { drift, springIn } from "../motion";
import type { Box, SceneComponentProps } from "../types";

export function panelRect(width: number, height: number): Box {
  const wide = width > height;
  const square = width === height;
  const w = Math.round(width * (wide ? 0.66 : square ? 0.82 : 0.86));
  const h = Math.round(height * (wide ? 0.66 : square ? 0.62 : 0.5));
  return { x: Math.round((width - w) / 2), y: Math.round((height - h) / 2 - (wide || square ? 0 : height * 0.03)), w, h };
}

function region(ctx: LayoutContext): Box {
  const p = panelRect(ctx.width, ctx.height);
  const pad = ctx.shortSide * 0.06;
  return { x: p.x + pad, y: p.y + pad, w: p.w - pad * 2, h: p.h - pad * 2 };
}

const Scene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const short = Math.min(width, height);
  const p = panelRect(width, height);
  const enter = springIn(frame, fps, { durationInFrames: 30 });
  const accent = theme.accent;
  const sweep = interpolate(frame, [10, 70], [-30, 130], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const blobs = [
    { c: accent, x: 0.22, y: 0.28, r: 0.62, sp: 0.35 },
    { c: theme.secondary, x: 0.8, y: 0.7, r: 0.7, sp: 0.28 },
    { c: mix(accent, theme.secondary, 0.5), x: 0.7, y: 0.18, r: 0.45, sp: 0.4 },
    { c: mix(accent, "#FFFFFF", 0.3), x: 0.3, y: 0.85, r: 0.4, sp: 0.32 },
  ];

  return (
    <Stage layout={layout}>
      <div style={{ position: "absolute", inset: 0, background: theme.primary }} />
      {blobs.map((b, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: b.x * width - (b.r * short) / 2 + drift(frame + sceneIndex * 40, b.sp, short * 0.08, i),
            top: b.y * height - (b.r * short) / 2 + drift(frame + sceneIndex * 40, b.sp * 0.8, short * 0.06, i + 2),
            width: b.r * short,
            height: b.r * short,
            borderRadius: "50%",
            background: b.c,
            filter: `blur(${short * 0.06}px)`,
            opacity: 0.9,
          }}
        />
      ))}

      {/* glass panel */}
      <div
        style={{
          position: "absolute",
          left: p.x,
          top: p.y,
          width: p.w,
          height: p.h,
          transform: `perspective(${short * 3}px) rotateX(${((1 - enter) * 14).toFixed(2)}deg) translate3d(0, ${((1 - enter) * 60).toFixed(1)}px, 0)`,
          opacity: enter,
          background: withAlpha(theme.primary, 0.42),
          backdropFilter: "blur(38px) saturate(150%)",
          WebkitBackdropFilter: "blur(38px) saturate(150%)",
          border: `1px solid ${withAlpha("#FFFFFF", 0.28)}`,
          boxShadow: `0 ${short * 0.04}px ${short * 0.1}px ${withAlpha("#000000", 0.35)}, inset 0 1px 0 ${withAlpha("#FFFFFF", 0.35)}`,
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(115deg, rgba(255,255,255,0) ${sweep - 18}%, rgba(255,255,255,0.16) ${sweep}%, rgba(255,255,255,0) ${sweep + 18}%)` }} />
        <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: "45%", background: "linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0))" }} />
      </div>

      <RevealText box={textBox(layout, "kicker")} reveal="blur" delay={10} />
      <RevealText box={textBox(layout, "title")} reveal="blur" delay={14} stagger={5} />
      <RevealText box={textBox(layout, "subtitle")} reveal="blur" delay={10} stagger={5} />
      <CtaPlate layout={layout} id="cta" delay={20} fill={withAlpha("#FFFFFF", 0.92)} />
    </Stage>
  );
};

export const glassType = stackTemplate({
  id: "glass-type",
  name: "Shisha tipografiya",
  category: "Tipografiya",
  description:
    "Yorqin gradient dog'lar ustida muzdek shisha panel 3D burchakdan suzib keladi, ustidan yorug'lik o'tadi, matn blur'dan tiniqlashadi.",
  tags: ["glass", "glassmorphism", "gradient", "typography"],
  scenes: [
    { id: "glass-type-1", label: "1-sahna — sarlavha", defaultSec: 3.6 },
    { id: "glass-type-2", label: "2-sahna — tavsif", defaultSec: 4 },
    { id: "glass-type-3", label: "3-sahna — chaqiruv", defaultSec: 3.4 },
  ],
  fields: [
    field("kicker", "Yuqori yozuv", "caption", 30),
    field("title", "Sarlavha", "display", 32),
    field("subtitle", "Tavsif", "heading", 70),
    field("cta", "Chaqiruv", "body", 22),
  ],
  demo: {
    kicker: "Yangi kolleksiya",
    title: "Shaffof gʻoyalar",
    subtitle: "Dizayn — bu koʻrinmas narsani koʻrinadigan qilish.",
    cta: "Kolleksiyani ko'rish",
  },
  stress: {
    kicker: "Eng uzun yuqori yozuv matni",
    title: "Ўзбекистон: шаффоф гʻоялар",
    subtitle: "Uzoq tavsif: shisha panel ichida har bir so'z o'qiladi va kesilmaydi.",
    cta: "Hoziroq ko'rib chiqing",
  },
  thumbnailFrame: 60,
  theme: { primary: "#0D0B1E", secondary: "#2F5BFF", accent: "#FF4FA3" },
  transition: "slide-up",
  palette: (theme) => ({
    base: theme.primary,
    ink: "#FFFFFF",
    soft: mix(theme.primary, "#FFFFFF", 0.82),
    accent: "#FFFFFF",
  }),
  stack: {
    region,
    width: { wide: 1, tall: 1 },
    scenes: [
      [
        { key: "kicker", role: "caption", uppercase: true, weight: 600, letterSpacing: 3, maxLines: 2, share: 0.16 },
        { key: "title", role: "display", weight: 700, maxLines: 2, share: 0.55 },
      ],
      [{ key: "subtitle", role: "heading", weight: 500, maxLines: 4, share: 0.85 }],
      [
        { key: "title", role: "heading", weight: 700, maxLines: 2, share: 0.42 },
        { key: "cta", role: "body", cta: true },
      ],
    ],
  },
  Scene,
  catalog: {
    categories: ["trending", "typography", "cinematic", "new"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "onest",
    presets: ["Shisha effekti", "3D panel kirishi", "Nur oʻtishi", "Gradient dogʻlar"],
  },
});
