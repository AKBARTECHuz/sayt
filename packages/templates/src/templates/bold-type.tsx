import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { contrastRatio, mix, withAlpha } from "../color";
import { Stage } from "../components";
import { CtaPlate, field, stackTemplate, textBox } from "../kit";
import { springIn } from "../motion";
import type { SceneComponentProps, TextBox, Theme } from "../types";

function sceneColors(theme: Theme, scene: number): { bg: string; ink: string } {
  const pick = (bg: string) => {
    const candidates = ["#0A0A0A", "#FFFFFF", theme.accent];
    let best = "#FFFFFF";
    let ratio = 0;
    for (const c of candidates) {
      const r = contrastRatio(c, bg);
      if (c !== bg && r > ratio) {
        ratio = r;
        best = c;
      }
    }
    return best;
  };
  const bg = scene === 0 ? theme.accent : scene === 1 ? theme.primary : theme.secondary;
  return { bg, ink: scene === 1 ? (contrastRatio(theme.accent, bg) >= 4.5 ? theme.accent : pick(bg)) : pick(bg) };
}

/** Huge word with echo outlines and a punch-in. */
const BigWord: React.FC<{ box: TextBox | undefined; frame: number; fps: number }> = ({ box, frame, fps }) => {
  if (!box) return null;
  const p = springIn(frame, fps, { durationInFrames: 14, damping: 14, stiffness: 160, mass: 0.6 });
  const scale = 1.45 - 0.45 * Math.min(1, p);
  const skew = (1 - Math.min(1, p)) * -12;
  const echoes = [3, 2, 1];
  const block = (opacity: number, offset: number, outline: boolean) => (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y + offset,
        width: box.w,
        height: box.h,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        fontSize: box.fontSize,
        lineHeight: box.lineHeight,
        letterSpacing: box.letterSpacing,
        fontWeight: box.weight,
        textTransform: box.uppercase ? "uppercase" : "none",
        color: outline ? "transparent" : box.color,
        WebkitTextStroke: outline ? `2px ${withAlpha(box.color, 0.6)}` : undefined,
        opacity,
        transform: `scale(${scale.toFixed(4)}) skewX(${skew.toFixed(2)}deg)`,
      }}
    >
      {box.lines.map((line, i) => (
        <div key={i} style={{ whiteSpace: "pre" }}>
          {line}
        </div>
      ))}
    </div>
  );
  const drift = (frame % 120) / 120;
  return (
    <>
      {echoes.map((e) => block(0.5 - e * 0.12, -e * box.fontSize * (0.95 + drift * 0.08), true))}
      {echoes.map((e) => block(0.5 - e * 0.12, e * box.fontSize * (0.95 + drift * 0.08), true))}
      {block(Math.min(1, p * 2), 0, false)}
    </>
  );
};

const Scene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { bg } = sceneColors(theme, sceneIndex);
  const key = sceneIndex === 0 ? "word1" : sceneIndex === 1 ? "word2" : "word3";
  const tag = textBox(layout, "tagline");
  const tagIn = springIn(frame, fps, { delay: 14, durationInFrames: 18 });
  return (
    <Stage layout={layout}>
      <div style={{ position: "absolute", inset: 0, background: bg }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: width * Math.min(1, frame / 6), height: height * 0.012, background: withAlpha(mix(bg, "#000000", 0.4), 0.6) }} />
      <BigWord box={textBox(layout, key)} frame={frame} fps={fps} />
      {tag ? (
        <div style={{ opacity: tagIn, transform: `translate3d(0, ${((1 - tagIn) * 20).toFixed(1)}px, 0)` }}>
          <div style={{ position: "absolute", left: tag.x, top: tag.y, width: tag.w, height: tag.h, display: "flex", justifyContent: "center", alignItems: "center", textAlign: "center", fontSize: tag.fontSize, lineHeight: tag.lineHeight, fontWeight: tag.weight, color: tag.color, letterSpacing: tag.letterSpacing, flexDirection: "column" }}>
            {tag.lines.map((l, i) => (
              <div key={i} style={{ whiteSpace: "pre" }}>
                {l}
              </div>
            ))}
          </div>
        </div>
      ) : null}
      <CtaPlate layout={layout} id="cta" delay={14} />
    </Stage>
  );
};

export const boldType = stackTemplate({
  id: "bold-type",
  name: "Qalin tipografiya",
  category: "Tipografiya",
  description:
    "Har sahnada bitta ulkan so'z: zarb bilan kirib keladi, orqasida kontur aks-sadolari suzadi, fon rangi sahnadan-sahnaga keskin almashadi. Reels va reklama uchun.",
  tags: ["bold", "typography", "punch", "reels", "kinetic"],
  scenes: [
    { id: "bold-type-1", label: "1-sahna — 1-so'z", defaultSec: 2 },
    { id: "bold-type-2", label: "2-sahna — 2-so'z", defaultSec: 2.6 },
    { id: "bold-type-3", label: "3-sahna — 3-soʻz va chaqiruv", defaultSec: 3 },
  ],
  fields: [
    field("word1", "1-so'z", "display", 12),
    field("word2", "2-so'z", "display", 12),
    field("tagline", "Izoh", "body", 48),
    field("word3", "3-so'z", "display", 12),
    field("cta", "Chaqiruv", "body", 20),
  ],
  demo: { word1: "KATTA", word2: "JASUR", tagline: "Shunchaki koʻrinmang — esda qoling.", word3: "SEN", cta: "Boshlash" },
  stress: { word1: "ЎЗБЕКИСТОН", word2: "МУСТАҚИЛЛИК", tagline: "Uzoq izoh: katta so'z ostida ham to'liq o'qiladi.", word3: "ҒАЛАБАЛАР", cta: "Hoziroq boshlash" },
  thumbnailFrame: 40,
  theme: { primary: "#0A0A0A", secondary: "#2445FF", accent: "#FFE14D" },
  transition: "wipe",
  minDurationSec: 4,
  palette: (theme, scene) => {
    const { bg, ink } = sceneColors(theme, scene);
    return { base: bg, ink, soft: ink, accent: ink };
  },
  stack: {
    width: { wide: 1, tall: 1 },
    scenes: [
      [{ key: "word1", role: "display", weight: 900, uppercase: true, maxLines: 1, maxFontSize: 420, share: 0.6, letterSpacing: -8 }],
      [
        { key: "word2", role: "display", weight: 900, uppercase: true, maxLines: 1, maxFontSize: 420, share: 0.5, letterSpacing: -8 },
        { key: "tagline", role: "body", weight: 600, maxLines: 2, share: 0.2 },
      ],
      [
        { key: "word3", role: "display", weight: 900, uppercase: true, maxLines: 1, maxFontSize: 420, share: 0.5, letterSpacing: -8 },
        { key: "cta", role: "body", cta: true },
      ],
    ],
  },
  Scene,
  catalog: {
    categories: ["typography", "social", "trending", "new"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "unbounded",
    presets: ["Zarb bilan kirish", "Kontur aks-sado", "Rang almashinuvi", "Bitta soʻz — bitta sahna"],
  },
});
