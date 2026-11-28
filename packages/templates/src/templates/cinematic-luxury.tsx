import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { mix, withAlpha } from "../color";
import { Stage } from "../components";
import { RevealText, field, particles, stackTemplate, textBox } from "../kit";
import type { LayoutContext } from "../layout";
import { EASE_OUT, progress } from "../motion";
import type { Box, SceneComponentProps } from "../types";

const BAR = 0.115;

function region(ctx: LayoutContext): Box {
  const top = Math.max(ctx.safe.y, Math.ceil(ctx.height * (BAR + 0.03)));
  const bottomEdge = Math.min(ctx.safe.y + ctx.safe.h, Math.floor(ctx.height * (1 - BAR - 0.03)));
  return { x: ctx.safe.x, y: top, w: ctx.safe.w, h: bottomEdge - top };
}

const Scene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex, sceneDurationInFrames }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const short = Math.min(width, height);
  const gold = String(layout.meta?.accent ?? theme.accent);
  const bars = sceneIndex === 0 ? progress(frame, 0, 26, EASE_OUT) : 1;
  const push = interpolate(frame, [0, sceneDurationInFrames], [1, 1.07]);
  const sweep = interpolate(frame, [8, Math.min(sceneDurationInFrames, 80)], [-40, 140], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const dust = particles(46, 11 + sceneIndex);
  const line = progress(frame, 10, 34, EASE_OUT);

  return (
    <Stage layout={layout}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${push.toFixed(4)})` }}>
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(80% 60% at 50% ${sceneIndex === 1 ? 40 : 55}%, ${mix(theme.primary, gold, 0.22)} 0%, ${theme.primary} 60%, #000000 100%)` }} />
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(40% 30% at 50% 52%, ${withAlpha(gold, 0.18)} 0%, ${withAlpha(gold, 0)} 100%)` }} />
        {dust.map((d, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: (d.x * width + Math.sin(frame / 40 + i) * 12),
              top: ((d.y + frame * 0.0009 * (0.4 + d.s)) % 1) * height,
              width: 1.5 + d.r * 3,
              height: 1.5 + d.r * 3,
              borderRadius: "50%",
              background: withAlpha(gold, 0.15 + d.r * 0.35),
              filter: d.s > 0.7 ? "blur(1.5px)" : undefined,
            }}
          />
        ))}
      </div>

      {/* thin gold rules growing from the centre */}
      <div style={{ position: "absolute", left: width / 2, top: height * (BAR + 0.035), width: width * 0.22 * line, height: 1, background: withAlpha(gold, 0.7) }} />
      <div style={{ position: "absolute", right: width / 2, top: height * (BAR + 0.035), width: width * 0.22 * line, height: 1, background: withAlpha(gold, 0.7) }} />

      <RevealText box={textBox(layout, "kicker")} reveal="track" delay={6} />
      <div style={{ position: "absolute", inset: 0 }}>
        <RevealText
          box={textBox(layout, "title")}
          reveal="track"
          delay={sceneIndex === 0 ? 14 : 6}
          style={{
            backgroundImage: `linear-gradient(100deg, ${mix(gold, "#FFFFFF", 0.55)} 0%, ${mix(gold, "#FFFFFF", 0.55)} ${sweep - 12}%, #FFFFFF ${sweep}%, ${mix(gold, "#FFFFFF", 0.55)} ${sweep + 12}%, ${mix(gold, "#FFFFFF", 0.55)} 100%)`,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        />
      </div>
      <RevealText box={textBox(layout, "tagline")} reveal="blur" delay={8} stagger={6} />
      <RevealText box={textBox(layout, "credit")} reveal="track" delay={22} />

      {/* letterbox */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: height * BAR * bars, background: "#000000" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: height * BAR * bars, background: "#000000" }} />
      <div style={{ position: "absolute", inset: 0, boxShadow: `inset 0 0 ${short * 0.25}px rgba(0,0,0,0.65)`, pointerEvents: "none" }} />
    </Stage>
  );
};

export const cinematicLuxury = stackTemplate({
  id: "cinematic-luxury",
  name: "Kinematik hashamat",
  category: "Kino sarlavha",
  description:
    "Letterbox chiziqlari ochiladi, oltin chang zarralari suzadi, sarlavha keng tracking'dan yig'ilib keladi va ustidan yorug'lik o'tadi. Premyera, trailer va premium brendlar uchun.",
  tags: ["cinematic", "trailer", "gold", "luxury", "title"],
  scenes: [
    { id: "cinematic-luxury-1", label: "1-sahna — sarlavha", defaultSec: 4 },
    { id: "cinematic-luxury-2", label: "2-sahna — shior", defaultSec: 4 },
    { id: "cinematic-luxury-3", label: "3-sahna — premyera", defaultSec: 3.6 },
  ],
  fields: [
    field("kicker", "Yuqori yozuv", "caption", 30),
    field("title", "Sarlavha", "display", 26),
    field("tagline", "Shior", "heading", 64),
    field("credit", "Premyera / sana", "caption", 32),
  ],
  demo: {
    kicker: "FREUS Studio taqdim etadi",
    title: "Oltin Soat",
    tagline: "Har bir lahza — abadiyatning bir boʻlagi.",
    credit: "Premyera · 2027",
  },
  stress: {
    kicker: "Eng uzun yuqori yozuv matni",
    title: "Ўзбекистон: Олтин Соат",
    tagline: "Uzoq tagline: har bir so'z o'qiladi, oltin nur ostida hech narsa kesilmaydi.",
    credit: "Premyera · 2027-yil, Toshkent",
  },
  thumbnailFrame: 70,
  theme: { primary: "#0A0806", secondary: "#2A1E12", accent: "#D9B26B" },
  transition: "fade",
  palette: (theme) => ({
    base: theme.primary,
    ink: "#FFFFFF",
    soft: mix(theme.primary, "#FFFFFF", 0.72),
    accent: mix(theme.accent, "#FFFFFF", 0.1),
  }),
  stack: {
    region,
    width: { wide: 0.8, tall: 1 },
    scenes: [
      [
        { key: "kicker", role: "caption", uppercase: true, weight: 500, tone: "accent", letterSpacing: 9 },
        { key: "title", role: "display", weight: 300, maxLines: 2, letterSpacing: 4, share: 0.5 },
      ],
      [{ key: "tagline", role: "heading", weight: 300, maxLines: 3, share: 0.6 }],
      [
        { key: "title", role: "heading", weight: 300, maxLines: 2, letterSpacing: 3, share: 0.4 },
        { key: "credit", role: "caption", uppercase: true, tone: "accent", weight: 500, letterSpacing: 7 },
      ],
    ],
  },
  Scene,
  catalog: {
    categories: ["cinematic", "typography", "intro-outro", "premium", "new"],
    tier: "premium",
    version: "1.0.0",
    defaultFontId: "manrope",
    presets: ["Kino chiziqlari", "Harf oraligʻi bilan ochilish", "Oltin nur oʻtishi", "Chang zarralari"],
  },
});
