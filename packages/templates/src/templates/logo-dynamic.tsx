import React from "react";
import { Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { mix, withAlpha } from "../color";
import { Stage, TextBlock } from "../components";
import { field, stackTemplate, textBox } from "../kit";
import { EASE_IN_OUT, EASE_OUT, progress, springIn } from "../motion";
import type { SceneComponentProps, TextBox } from "../types";

const CHROME = "linear-gradient(180deg, #FFFFFF 0%, #E9ECF2 38%, #A9AFBC 52%, #F4F6FA 70%, #C9CED8 100%)";

/** Sweeping light arcs in the corners (rim-lit discs). */
const Arcs: React.FC<{ width: number; height: number; frame: number; accent: string }> = ({ width, height, frame, accent }) => {
  const short = Math.min(width, height);
  const a = progress(frame, 0, 40, EASE_OUT);
  const disc = (x: number, y: number, r: number, rot: number, delay: number) => {
    const p = progress(frame, delay, 46, EASE_OUT);
    return (
      <div
        style={{
          position: "absolute",
          left: x - r,
          top: y - r,
          width: r * 2,
          height: r * 2,
          borderRadius: "50%",
          transform: `rotate(${(rot + (1 - p) * 40).toFixed(2)}deg) scale(${(0.9 + 0.1 * p).toFixed(3)})`,
          opacity: p,
          background: `radial-gradient(closest-side, ${withAlpha("#FFFFFF", 0.0)} 0%, ${withAlpha("#FFFFFF", 0.0)} 93%, ${withAlpha("#FFFFFF", 0.55)} 97.5%, ${withAlpha("#FFFFFF", 0)} 100%)`,
          boxShadow: `0 0 ${short * 0.04}px ${withAlpha(accent, 0.25)}`,
        }}
      >
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: `conic-gradient(from 200deg, ${withAlpha(accent, 0)} 0deg, ${withAlpha(accent, 0.9)} 40deg, ${withAlpha(accent, 0)} 90deg, ${withAlpha(accent, 0)} 360deg)`, WebkitMaskImage: "radial-gradient(closest-side, transparent 96%, #000 97.5%, transparent 100%)", maskImage: "radial-gradient(closest-side, transparent 96%, #000 97.5%, transparent 100%)" }} />
        <div style={{ position: "absolute", inset: "4%", borderRadius: "50%", background: `radial-gradient(70% 70% at 35% 30%, ${withAlpha("#FFFFFF", 0.08)} 0%, ${withAlpha("#FFFFFF", 0)} 60%)` }} />
      </div>
    );
  };
  return (
    <div style={{ position: "absolute", inset: 0, opacity: a }}>
      {disc(width * 0.02, -short * 0.6, short * 0.88, -20, 0)}
      {disc(width * 1.0, height + short * 0.58, short * 0.95, 160, 6)}
    </div>
  );
};

const Wordmark: React.FC<{ box: TextBox; accent: string; frame: number; fps: number }> = ({ box, accent, frame, fps }) => {
  const words = box.lines.join(" ").split(" ");
  const last = words.length > 1 ? words.length - 1 : -1;
  let index = 0;
  const sweep = interpolate(frame, [14, 56], [-30, 130], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE_IN_OUT });
  return (
    <TextBlock
      box={box}
      renderLine={(line) => (
        <span>
          {line.split(" ").map((word, wi, arr) => {
            const w = index++;
            const p = springIn(frame, fps, { delay: 4 + w * 6, durationInFrames: 24 });
            const isAccent = w === last;
            return (
              <span key={wi} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "bottom", paddingBottom: "0.04em", paddingInline: "0.04em", marginInline: "-0.04em" }}>
                <span style={{ position: "relative", display: "inline-block", transform: `translate3d(0, ${((1 - p) * 105).toFixed(2)}%, 0)` }}>
                  {isAccent ? (
                    // Glow as its own blurred layer: a CSS filter on a
                    // background-clipped span paints a dark box in Chrome.
                    <span aria-hidden style={{ position: "absolute", inset: 0, color: accent, filter: `blur(${(box.fontSize * 0.09).toFixed(1)}px)`, opacity: 0.75 }}>
                      {word}
                    </span>
                  ) : null}
                  <span
                    style={{
                      position: "relative",
                      backgroundImage: isAccent
                        ? `linear-gradient(180deg, ${mix(accent, "#FFFFFF", 0.35)} 0%, ${accent} 60%, ${mix(accent, "#000000", 0.2)} 100%)`
                        : `linear-gradient(100deg, rgba(255,255,255,0) ${sweep - 10}%, rgba(255,255,255,0.95) ${sweep}%, rgba(255,255,255,0) ${sweep + 10}%), ${CHROME}`,
                      WebkitBackgroundClip: "text",
                      backgroundClip: "text",
                      color: "transparent",
                    }}
                  >
                    {word}
                  </span>
                </span>
                {wi < arr.length - 1 ? <span style={{ whiteSpace: "pre" }}> </span> : null}
              </span>
            );
          })}
        </span>
      )}
    />
  );
};

/** Ribbon-like letter mark (or the uploaded logo). */
const Mark: React.FC<{ letter: string; logo: string | null; size: number; x: number; y: number; accent: string; frame: number; fps: number }> = ({ letter, logo, size, x, y, accent, frame, fps }) => {
  const p = springIn(frame, fps, { delay: 6, durationInFrames: 30 });
  const spin = (1 - p) * -70;
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, perspective: size * 4 }}>
      <div style={{ position: "absolute", inset: 0, transform: `rotateY(${spin.toFixed(2)}deg) scale(${(0.7 + 0.3 * p).toFixed(3)})`, opacity: Math.min(1, p * 1.5), display: "flex", alignItems: "center", justifyContent: "center" }}>
        {logo ? (
          <Img src={logo} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
        ) : (
          <div style={{ position: "relative", fontSize: size * 0.95, fontWeight: 900, lineHeight: 1, transform: "skewX(-14deg)" }}>
            <span style={{ position: "absolute", left: size * 0.05, top: size * 0.04, color: accent, filter: `blur(${size * 0.02}px)`, opacity: 0.9 }}>{letter}</span>
            <span style={{ position: "relative", backgroundImage: CHROME, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", filter: `drop-shadow(0 0 ${size * 0.05}px ${withAlpha(accent, 0.6)})` }}>{letter}</span>
          </div>
        )}
      </div>
      {/* floor reflection */}
      <div style={{ position: "absolute", left: "10%", right: "10%", top: "100%", height: size * 0.12, background: `radial-gradient(closest-side, ${withAlpha(accent, 0.35)}, rgba(0,0,0,0))`, opacity: p }} />
    </div>
  );
};

const Scene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex, content, logo, sceneDurationInFrames }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const short = Math.min(width, height);
  const accent = theme.accent;
  const brand = String(content.brand ?? "");
  const tagline = textBox(layout, "tagline");
  const word = textBox(layout, "brand");
  const flare = interpolate(frame, [sceneDurationInFrames - 40, sceneDurationInFrames - 10], [-20, 120], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Stage layout={layout}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(70% 60% at 50% 50%, ${mix(theme.primary, accent, 0.07)} 0%, ${theme.primary} 70%)` }} />
      <Arcs width={width} height={height} frame={frame + sceneIndex * 50} accent={accent} />
      {sceneIndex === 0 ? (
        <Mark letter={brand.slice(0, 1)} logo={logo} size={short * 0.42} x={width / 2} y={height / 2} accent={accent} frame={frame} fps={fps} />
      ) : null}
      {sceneIndex === 1 && word ? <Wordmark box={word} accent={accent} frame={frame} fps={fps} /> : null}
      {tagline ? (
        <TextBlock
          box={tagline}
          renderLine={(line) => {
            const p = progress(frame, 24, 40, EASE_OUT);
            return (
              <span style={{ display: "inline-block", opacity: p, letterSpacing: `${(0.18 + (1 - p) * 0.4).toFixed(3)}em` }}>{line}</span>
            );
          }}
        />
      ) : null}
      {/* light streak */}
      <div style={{ position: "absolute", left: 0, right: 0, top: height / 2 - 1, height: 2, background: `linear-gradient(90deg, rgba(255,255,255,0) ${flare - 25}%, ${withAlpha(accent, 0.9)} ${flare}%, rgba(255,255,255,0) ${flare + 25}%)`, filter: `blur(${short * 0.002}px)`, opacity: sceneIndex === 1 ? 0.8 : 0 }} />
    </Stage>
  );
};

export const logoDynamic = stackTemplate({
  id: "logo-dynamic",
  name: "Dinamik logo ochilishi",
  category: "Logo animatsiya",
  description:
    "Qora studiyada yorug'lik yoylari ochiladi, belgi 3D aylanib chrome yuzada paydo bo'ladi, keyin wordmark mask'dan ko'tariladi — oxirgi so'z brend rangida porlaydi, tagline keng tracking bilan yig'iladi.",
  tags: ["logo", "reveal", "chrome", "brand", "intro"],
  scenes: [
    { id: "logo-dynamic-1", label: "1-sahna — belgi", defaultSec: 2.6 },
    { id: "logo-dynamic-2", label: "2-sahna — brend yozuvi", defaultSec: 4.4 },
  ],
  fields: [
    field("brand", "Brend yozuvi (oxirgi soʻz rangli)", "display", 16),
    field("tagline", "Shior", "caption", 32),
  ],
  demo: { brand: "FREUS AI", tagline: "Chegarasiz yarating" },
  stress: { brand: "ЎЗБЕК BRAND AI", tagline: "Eng uzun tagline matni shu yerda" },
  thumbnailFrame: 120,
  theme: { primary: "#030305", secondary: "#111318", accent: "#2F6BFF" },
  transition: "fade",
  minDurationSec: 4,
  palette: (theme) => ({ base: theme.primary, ink: "#FFFFFF", soft: "#D6DAE2", accent: theme.accent }),
  stack: {
    width: { wide: 0.78, tall: 0.92 },
    scenes: [
      [],
      [
        { key: "brand", role: "display", weight: 800, maxLines: 2, share: 0.4, letterSpacing: -2 },
        { key: "tagline", role: "caption", uppercase: true, tone: "soft", weight: 500, letterSpacing: 10, maxLines: 2, share: 0.14 },
      ],
    ],
  },
  Scene,
  catalog: {
    categories: ["logo", "intro-outro", "cinematic", "trending", "new"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "montserrat",
    presets: ["3D belgi aylanishi", "Xrom brend yozuvi", "Yorugʻlik yoylari", "Keng oraliqli shior"],
  },
});
