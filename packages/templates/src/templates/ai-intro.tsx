import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { mix, withAlpha } from "../color";
import { Stage } from "../components";
import { CtaPlate, RevealText, field, particles, stackTemplate, textBox } from "../kit";
import { EASE_IN_OUT, EASE_OUT, progress } from "../motion";
import type { SceneComponentProps } from "../types";

/** Glowing orb behind the wordmark. */
const Orb: React.FC<{ color: string; size: number; x: number; y: number; frame: number }> = ({ color, size, x, y, frame }) => {
  const pulse = 1 + Math.sin(frame / 18) * 0.035;
  return (
    <div
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: "50%",
        transform: `scale(${pulse.toFixed(4)})`,
        background: `radial-gradient(circle, ${withAlpha(color, 0.95)} 0%, ${withAlpha(color, 0.45)} 32%, ${withAlpha(color, 0.08)} 60%, ${withAlpha(color, 0)} 72%)`,
        filter: "blur(6px)",
      }}
    />
  );
};

/** Abstract UI cards orbiting the centre in real 3D. */
const OrbitCards: React.FC<{
  frame: number;
  width: number;
  height: number;
  accent: string;
  secondary: string;
  ink: string;
  count?: number;
  spin?: number;
  enter: number;
}> = ({ frame, width, height, accent, secondary, ink, count = 8, spin = 0.012, enter }) => {
  const short = Math.min(width, height);
  const rx = width * (width > height ? 0.34 : 0.4);
  const rz = short * 0.42;
  const cardW = short * 0.13;
  const cardH = cardW * 1.32;
  return (
    <div style={{ position: "absolute", inset: 0, perspective: short * 2.2, transformStyle: "preserve-3d" }}>
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + frame * spin;
        const x = Math.cos(angle) * rx;
        const z = Math.sin(angle) * rz;
        const y = Math.sin(angle * 2 + i) * short * 0.05 + short * 0.08;
        const depth = (z + rz) / (2 * rz);
        const tint = i % 3 === 0 ? accent : i % 3 === 1 ? secondary : mix(accent, secondary, 0.5);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: width / 2 - cardW / 2,
              top: height / 2 - cardH / 2,
              width: cardW,
              height: cardH,
              opacity: enter * (0.35 + depth * 0.65),
              transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${(-angle * 57.3 + 90).toFixed(1)}deg)`,
              borderRadius: cardW * 0.1,
              overflow: "hidden",
              background: `linear-gradient(160deg, ${withAlpha(tint, 0.95)} 0%, ${withAlpha(mix(tint, "#000000", 0.55), 0.95)} 100%)`,
              boxShadow: `0 ${cardW * 0.12}px ${cardW * 0.3}px ${withAlpha("#000000", 0.35)}`,
              filter: `blur(${((1 - depth) * 2.2).toFixed(2)}px)`,
            }}
          >
            <div style={{ position: "absolute", left: "12%", top: "12%", width: "44%", height: "6%", background: withAlpha(ink, 0.75) }} />
            <div style={{ position: "absolute", left: "12%", top: "24%", width: "70%", height: "4%", background: withAlpha(ink, 0.35) }} />
            <div style={{ position: "absolute", left: "12%", bottom: "12%", width: "76%", height: "38%", background: withAlpha(ink, 0.14) }} />
            <div style={{ position: "absolute", left: "18%", bottom: "18%", width: "14%", height: `${18 + (i % 4) * 5}%`, background: withAlpha(ink, 0.6) }} />
            <div style={{ position: "absolute", left: "40%", bottom: "18%", width: "14%", height: `${10 + (i % 3) * 7}%`, background: withAlpha(ink, 0.45) }} />
            <div style={{ position: "absolute", left: "62%", bottom: "18%", width: "14%", height: `${22 + (i % 2) * 6}%`, background: withAlpha(ink, 0.7) }} />
          </div>
        );
      })}
    </div>
  );
};

const Scene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex, content, sceneDurationInFrames }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const short = Math.min(width, height);
  const accent = String(layout.meta?.accent ?? theme.accent);
  const ink = String(layout.meta?.ink ?? "#FFFFFF");
  const navy = theme.primary;
  const sky = theme.secondary;

  if (sceneIndex === 0) {
    const count = Math.round(interpolate(frame, [4, sceneDurationInFrames - 8], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE_IN_OUT }));
    const cards = progress(frame, 18, 30);
    return (
      <Stage layout={layout}>
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(120% 90% at 50% 45%, ${mix(navy, sky, 0.22)} 0%, ${navy} 62%)` }} />
        <Orb color={accent} size={short * 0.9} x={width / 2} y={height / 2} frame={frame} />
        <OrbitCards frame={frame} width={width} height={height} accent={accent} secondary={sky} ink={ink} enter={cards} />
        <RevealText box={textBox(layout, "brand")} reveal="letters" delay={2} style={{ textShadow: `0 0 ${short * 0.04}px ${withAlpha(accent, 0.55)}` }} />
        <div
          style={{
            position: "absolute",
            left: layout.width * 0.06,
            bottom: layout.height * (layout.height > layout.width ? 0.21 : 0.07),
            fontSize: short * 0.05,
            fontWeight: 500,
            color: withAlpha(ink, 0.8),
            fontVariantNumeric: "tabular-nums",
            letterSpacing: "0.04em",
          }}
        >
          {String(count).padStart(3, "0")}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 2, background: withAlpha(ink, 0.08) }}>
          <div style={{ width: `${count}%`, height: "100%", background: accent }} />
        </div>
      </Stage>
    );
  }

  if (sceneIndex === 1) {
    const sweep = progress(frame, 0, 40, EASE_OUT);
    const dots = particles(70, 7);
    return (
      <Stage layout={layout}>
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${mix(navy, sky, 0.35 + sweep * 0.35)} 0%, ${mix(navy, sky, 0.1 + sweep * 0.2)} 100%)` }} />
        {dots.map((d, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: d.x * width,
              top: ((d.y - frame * (0.0012 + d.s * 0.002)) % 1 + 1) % 1 * height,
              width: 2 + d.r * 3,
              height: 2 + d.r * 3,
              borderRadius: "50%",
              background: withAlpha("#FFFFFF", 0.25 + d.r * 0.45),
            }}
          />
        ))}
        <OrbitCards frame={frame + 60} width={width} height={height} accent={accent} secondary={sky} ink={ink} enter={0.55} spin={0.006} count={10} />
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(70% 55% at 50% 50%, ${withAlpha(navy, 0.72)} 0%, ${withAlpha(navy, 0)} 100%)` }} />
        <RevealText box={textBox(layout, "kicker")} reveal="blur" delay={4} />
        <RevealText box={textBox(layout, "title")} reveal="blur" delay={8} stagger={5} />
        <RevealText box={textBox(layout, "subtitle")} reveal="blur" delay={18} stagger={4} />
      </Stage>
    );
  }

  const rise = progress(frame, 0, 34, EASE_OUT);
  const brand = String(content.brand ?? "");
  return (
    <Stage layout={layout}>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${navy} 0%, ${mix(navy, sky, 0.55)} 100%)` }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: -short * 0.06,
          textAlign: "center",
          fontSize: Math.min(width / Math.max(4, brand.length) * 1.55, height * 0.42),
          fontWeight: 600,
          letterSpacing: "-0.04em",
          lineHeight: 1,
          whiteSpace: "nowrap",
          backgroundImage: `linear-gradient(180deg, ${withAlpha("#FFFFFF", 0.92)} 0%, ${withAlpha(accent, 0.55)} 70%, ${withAlpha(accent, 0)} 100%)`,
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          transform: `translate3d(0, ${((1 - rise) * 30).toFixed(1)}%, 0)`,
          opacity: rise,
        }}
      >
        {brand}
      </div>
      <RevealText box={textBox(layout, "title")} reveal="blur" delay={6} />
      <CtaPlate layout={layout} id="cta" delay={16} fill={accent} />
    </Stage>
  );
};

export const aiIntro = stackTemplate({
  id: "ai-intro",
  name: "AI texnologiya intro",
  category: "Texnologiya",
  description:
    "Porlovchi shar ustida wordmark harflari blur'dan chiqadi, 000→100 loader sanaydi, UI kartochkalar 3D orbitada aylanadi. Keyin osmon fonida sarlavha va pastda ulkan gradient wordmark.",
  tags: ["ai", "intro", "3d", "loader", "wordmark"],
  scenes: [
    { id: "ai-intro-1", label: "1-sahna — brend yozuvi va yuklanish", defaultSec: 3.6 },
    { id: "ai-intro-2", label: "2-sahna — sarlavha", defaultSec: 4.4 },
    { id: "ai-intro-3", label: "3-sahna — yakuniy brend yozuvi", defaultSec: 3.6 },
  ],
  fields: [
    field("brand", "Brend nomi", "display", 14),
    field("kicker", "Yuqori yozuv", "caption", 32),
    field("title", "Sarlavha", "heading", 40),
    field("subtitle", "Tavsif", "body", 90),
    field("cta", "Chaqiruv", "body", 22),
  ],
  demo: {
    brand: "Novara",
    kicker: "Sun'iy intellekt platformasi",
    title: "Gʻoyadan videogacha bir daqiqada",
    subtitle: "Matnni yozing — AI sahnalarni rejalashtiradi, siz esa har bir detalni boshqarasiz.",
    cta: "Bepul sinab ko'rish",
  },
  stress: {
    brand: "Ўзбекистон AI",
    kicker: "Eng uzun yuqori yozuv matni shu",
    title: "Oʻzbekiston uchun eng uzun sarlavha matni",
    subtitle: "Uzoq tavsif: har bir so'z o'qiladi, hech narsa kesilmaydi va xavfsiz hududdan tashqariga chiqmaydi.",
    cta: "Hoziroq bepul boshlang",
  },
  thumbnailFrame: 70,
  theme: { primary: "#050B22", secondary: "#2F6FD6", accent: "#7FD3FF" },
  transition: "fade",
  palette: (theme) => ({
    base: theme.primary,
    ink: "#FFFFFF",
    soft: mix(theme.primary, "#FFFFFF", 0.78),
    accent: theme.accent,
  }),
  stack: {
    scenes: [
      [{ key: "brand", role: "display", weight: 600, maxFontSize: 230, maxLines: 1, letterSpacing: -6 }],
      [
        { key: "kicker", role: "caption", uppercase: true, weight: 600, tone: "accent" },
        { key: "title", role: "heading", weight: 600, maxLines: 3, share: 0.34 },
        { key: "subtitle", role: "body", tone: "soft", maxLines: 4, share: 0.3 },
      ],
      [
        { key: "title", role: "heading", weight: 600, maxLines: 3, share: 0.3 },
        { key: "cta", role: "body", cta: true },
      ],
    ],
    region: (ctx) =>
      ctx.sceneIndex === 2
        ? { x: ctx.safe.x, y: ctx.safe.y, w: ctx.safe.w, h: ctx.safe.h * 0.6 }
        : ctx.safe,
  },
  Scene,
  catalog: {
    categories: ["trending", "tech", "logo", "intro-outro", "3d", "cinematic", "new"],
    tier: "premium",
    version: "1.0.0",
    defaultFontId: "manrope",
    presets: ["Harfma-harf xiralikdan chiqish", "3D orbitadagi kartochkalar", "000→100 yuklanish sanogʻi", "Gradient brend yozuvi"],
  },
});

