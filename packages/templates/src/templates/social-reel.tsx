import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { mix, readableOn, withAlpha } from "../color";
import { Stage, TextBlock } from "../components";
import { CtaPlate, RevealText, field, stackTemplate, textBox } from "../kit";
import { springIn } from "../motion";
import type { SceneComponentProps } from "../types";

const Sticker: React.FC<{ x: number; y: number; size: number; color: string; frame: number; delay: number; kind: number }> = ({ x, y, size, color, frame, delay, kind }) => {
  const { fps } = useVideoConfig();
  const p = springIn(frame, fps, { delay, durationInFrames: 18, damping: 10, stiffness: 180, mass: 0.6 });
  const wobble = Math.sin((frame - delay) / 6) * 6;
  const shape: React.CSSProperties =
    kind === 0
      ? { borderRadius: "50%" }
      : kind === 1
        ? { clipPath: "polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)" }
        : { borderRadius: size * 0.22, transform: "rotate(12deg)" };
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, transform: `scale(${Math.max(0, p).toFixed(3)}) rotate(${wobble.toFixed(2)}deg)` }}>
      <div style={{ position: "absolute", inset: 0, background: color, ...shape, boxShadow: `0 ${size * 0.06}px 0 ${withAlpha("#000000", 0.25)}` }} />
    </div>
  );
};

const Scene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex, sceneDurationInFrames }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const short = Math.min(width, height);
  const accent = theme.accent;
  const story = interpolate(frame, [0, sceneDurationInFrames], [0, 1], { extrapolateRight: "clamp" });
  const subtitle = textBox(layout, "caption");
  // Karaoke-style caption: words light up one after another.
  const words = subtitle ? subtitle.lines.flatMap((line, li) => line.split(" ").map((w) => ({ w, li }))) : [];
  const perWord = Math.max(4, Math.floor((sceneDurationInFrames - 24) / Math.max(1, words.length)));
  const active = Math.floor((frame - 8) / perWord);
  const top = height > width ? height * 0.06 : height * 0.04;

  return (
    <Stage layout={layout}>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(160deg, ${mix(theme.primary, theme.secondary, 0.5)} 0%, ${theme.primary} 65%)` }} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(${withAlpha("#FFFFFF", 0.08)} 2px, transparent 2px)`, backgroundSize: `${short / 18}px ${short / 18}px`, transform: `translateY(${(-frame * 0.6) % (short / 18)}px)` }} />
      {/* story progress */}
      <div style={{ position: "absolute", left: width * 0.05, right: width * 0.05, top, display: "flex", gap: short * 0.01 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ flex: 1, height: short * 0.007, background: withAlpha("#FFFFFF", 0.3), overflow: "hidden" }}>
            <div style={{ width: `${(i < sceneIndex ? 1 : i === sceneIndex ? story : 0) * 100}%`, height: "100%", background: "#FFFFFF" }} />
          </div>
        ))}
      </div>
      <Sticker x={width * 0.84} y={height * 0.22} size={short * 0.16} color={accent} frame={frame} delay={10} kind={sceneIndex % 3} />
      <Sticker x={width * 0.14} y={height * 0.8} size={short * 0.12} color={theme.secondary} frame={frame} delay={16} kind={(sceneIndex + 1) % 3} />
      <Sticker x={width * 0.88} y={height * 0.84} size={short * 0.08} color={mix(accent, "#FFFFFF", 0.4)} frame={frame} delay={22} kind={(sceneIndex + 2) % 3} />

      <RevealText box={textBox(layout, "handle")} reveal="rise" delay={4} />
      <RevealText box={textBox(layout, "title")} reveal="rise" delay={8} stagger={4} />
      {subtitle ? (
        <TextBlock
          box={subtitle}
          renderLine={(line, li) => {
            const before = subtitle.lines.slice(0, li).reduce((n, l) => n + l.split(" ").length, 0);
            return (
              <span>
                {line.split(" ").map((w, wi) => {
                  const idx = before + wi;
                  const on = idx <= active;
                  const pop = springIn(frame, fps, { delay: 8 + idx * perWord, durationInFrames: 8 });
                  return (
                    <span key={wi} style={{ whiteSpace: "pre", display: "inline-block" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "0 0.05em",
                          background: idx === active ? accent : "transparent",
                          color: idx === active ? readableOn(accent) : on ? subtitle.color : withAlpha(subtitle.color, 0.45),
                          transform: `scale(${(idx === active ? 1 + pop * 0.06 : 1).toFixed(3)})`,
                        }}
                      >
                        {w}
                      </span>
                      {wi < line.split(" ").length - 1 ? " " : ""}
                    </span>
                  );
                })}
              </span>
            );
          }}
        />
      ) : null}
      <CtaPlate layout={layout} id="cta" delay={12} radius={999} />
    </Stage>
  );
};

export const socialReel = stackTemplate({
  id: "social-reel",
  name: "Ijtimoiy tarmoq promo",
  category: "Ijtimoiy tarmoq",
  description:
    "Stories uslubidagi progress chiziqlari, sakrovchi stikerlar va so'zma-so'z yonadigan (karaoke) subtitr. Reels, Shorts va TikTok uchun tayyor ritm.",
  tags: ["reels", "stories", "tiktok", "captions", "social"],
  formats: ["9:16", "4:5", "1:1", "16:9"],
  scenes: [
    { id: "social-reel-1", label: "1-sahna — eʼtibor tortish", defaultSec: 3 },
    { id: "social-reel-2", label: "2-sahna — subtitr", defaultSec: 4.4 },
    { id: "social-reel-3", label: "3-sahna — chaqiruv", defaultSec: 3 },
  ],
  fields: [
    field("handle", "Akkaunt", "caption", 22),
    field("title", "Eʼtibor tortuvchi sarlavha", "display", 30),
    field("caption", "Subtitr", "heading", 70),
    field("cta", "Chaqiruv", "body", 22),
  ],
  demo: {
    handle: "@freus.ai",
    title: "3 soniyada e'tibor",
    caption: "Birinchi kadr — eng muhim kadr. Uni kuchli qiling.",
    cta: "Obuna bo'ling",
  },
  stress: {
    handle: "@eng.uzun.akkaunt.nomi",
    title: "Ўзбекистон: 3 сонияда эътибор",
    caption: "Uzoq subtitr: har bir so'z navbat bilan yonadi va hech biri kesilmaydi.",
    cta: "Hoziroq obuna bo'ling",
  },
  thumbnailFrame: 50,
  theme: { primary: "#120A2A", secondary: "#FF3D7F", accent: "#FFD23F" },
  transition: "slide-up",
  palette: (theme) => ({
    base: theme.primary,
    ink: "#FFFFFF",
    soft: mix(theme.primary, "#FFFFFF", 0.82),
    accent: theme.accent,
  }),
  stack: {
    width: { wide: 0.7, tall: 0.92 },
    scenes: [
      [
        { key: "handle", role: "caption", weight: 700, tone: "accent" },
        { key: "title", role: "display", weight: 900, maxLines: 3, share: 0.5 },
      ],
      [{ key: "caption", role: "heading", weight: 800, maxLines: 4, share: 0.62 }],
      [
        { key: "title", role: "heading", weight: 900, maxLines: 3, share: 0.4 },
        { key: "cta", role: "body", cta: true },
      ],
    ],
  },
  Scene,
  catalog: {
    categories: ["social", "trending", "popular", "new"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "rubik",
    presets: ["Stories jarayon chizigʻi", "Soʻzma-soʻz yonuvchi subtitr", "Sakrovchi stikerlar", "Yumaloq tugma"],
  },
});
