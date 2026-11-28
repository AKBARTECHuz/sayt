import React from "react";
import { z } from "zod";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { enforceContrast, mix, readableOn, withAlpha } from "../color";
import { In, LogoMark, Stage, TextBlock } from "../components";
import {
  bottom,
  makeContext,
  parseAccents,
  requireText,
  sceneLayout,
  str,
  stripAccents,
  text,
  twoColumns,
} from "../layout";
import { drift, progress, springIn } from "../motion";
import type {
  LayoutInput,
  SceneComponentProps,
  SceneLayout,
  LayoutBox,
  TemplateDefinition,
} from "../types";

const LINES = ["line1", "line2", "line3", "line4"] as const;

function buildLayout(input: LayoutInput): SceneLayout {
  const idx = Math.min(LINES.length - 1, Math.max(0, input.sceneIndex));
  const ctx = makeContext(input, `kinetic-${idx + 1}`);
  const base = input.theme.primary;
  const ink = readableOn(base);
  const accent = enforceContrast(input.theme.accent, base);
  const soft = mix(base, ink, 0.55);
  const safe = ctx.safe;
  const phrase = stripAccents(str(ctx.content, LINES[idx] ?? "line1"));
  const kicker = str(ctx.content, "kicker");
  const brand = str(ctx.content, "brand");
  const index = String(idx + 1).padStart(2, "0");
  const wide = ctx.width > ctx.height;

  const boxes: LayoutBox[] = [];

  if (wide) {
    const [left, right] = twoColumns(safe, 1.5, 76);
    const kickerBox = { x: left.x, y: left.y, w: left.w, h: 54 };
    boxes.push(
      text(ctx, {
        id: "kicker",
        box: kickerBox,
        text: kicker,
        role: "caption",
        color: accent,
        bg: base,
        uppercase: true,
        weight: 700,
        maxFontSize: 39,
      }),
    );
    boxes.push(
      text(ctx, {
        id: "main",
        box: { x: left.x, y: left.y + 110, w: left.w, h: left.h - 110 },
        text: phrase,
        role: "display",
        color: ink,
        bg: base,
        verticalAlign: "center",
        align: "left",
        maxLines: 4,
      }),
    );
    boxes.push(
      text(ctx, {
        id: "index",
        box: { x: right.x, y: right.y + 20, w: right.w, h: 220 },
        text: index,
        role: "display",
        color: accent,
        bg: base,
        align: "right",
        maxFontSize: 210,
      }),
    );
    boxes.push(
      text(ctx, {
        id: "brand",
        box: bottom(right, 52, 0),
        text: brand,
        role: "caption",
        color: soft,
        bg: base,
        align: "right",
        weight: 600,
      }),
    );
  } else {
    const narrow = ctx.format === "9:16";
    const topH = 50;
    boxes.push(
      text(ctx, {
        id: "kicker",
        box: { x: safe.x, y: safe.y, w: safe.w, h: topH },
        text: kicker,
        role: "caption",
        color: accent,
        bg: base,
        uppercase: true,
        weight: 700,
        maxFontSize: 39,
      }),
    );
    const mainY = safe.y + safe.h * (narrow ? 0.26 : 0.2);
    const mainH = safe.h * (narrow ? 0.46 : 0.5);
    boxes.push(
      text(ctx, {
        id: "main",
        box: { x: safe.x, y: mainY, w: safe.w, h: mainH },
        text: phrase,
        role: "display",
        color: ink,
        bg: base,
        verticalAlign: "center",
        align: "left",
        maxLines: 5,
      }),
    );
    const footer = bottom(safe, 52);
    boxes.push(
      text(ctx, {
        id: "index",
        box: { x: safe.x, y: footer.y, w: 180, h: 52 },
        text: `${index} / ${String(LINES.length).padStart(2, "0")}`,
        role: "caption",
        color: soft,
        bg: base,
        weight: 600,
      }),
    );
    boxes.push(
      text(ctx, {
        id: "brand",
        box: { x: safe.x, y: footer.y, w: safe.w, h: 52 },
        text: brand,
        role: "caption",
        color: ink,
        bg: base,
        align: "right",
        weight: 700,
      }),
    );
  }

  return sceneLayout(ctx, `kinetic-${idx + 1}`, base, boxes, { accent, ink });
}

const accentWordSet = (raw: string): Set<string> => {
  const set = new Set<string>();
  for (const segment of parseAccents(raw)) {
    if (!segment.accent) continue;
    for (const word of segment.text.split(/\s+/)) {
      const clean = word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      if (clean) set.add(clean);
    }
  }
  return set;
};

const KineticScene: React.FC<SceneComponentProps> = ({ layout, content, theme, logo, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const idx = Math.min(LINES.length - 1, Math.max(0, sceneIndex));
  const raw = str(content, LINES[idx] ?? "line1");
  const accents = accentWordSet(raw);
  const accentInk = enforceContrast(theme.accent, layout.backdrop);
  const ink = String(layout.meta?.ink ?? "#FFFFFF");
  const main = requireText(layout, "main");
  const kicker = requireText(layout, "kicker");
  const brand = requireText(layout, "brand");
  const index = requireText(layout, "index");
  const shortSide = Math.min(width, height);
  const ghost = (stripAccents(raw).split(/\s+/).sort((a, b) => b.length - a.length)[0] ?? "").replace(/[.,!?—:;]/g, "");

  let wordCursor = 0;

  return (
    <Stage layout={layout}>
      {/* Ambient brand light — slow, ambient, never competes with the type. */}
      <div
        style={{
          position: "absolute",
          width: shortSide * 0.95,
          height: shortSide * 0.95,
          borderRadius: "50%",
          left: -shortSide * 0.25 + drift(frame, 0.22, shortSide * 0.03),
          top: height * 0.08 + drift(frame, 0.17, shortSide * 0.04, 1.2),
          background: `radial-gradient(circle, ${withAlpha(theme.accent, 0.24)} 0%, ${withAlpha(theme.accent, 0)} 68%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: shortSide * 0.8,
          height: shortSide * 0.8,
          borderRadius: "50%",
          right: -shortSide * 0.2 + drift(frame, 0.19, shortSide * 0.025, 2.1),
          bottom: -shortSide * 0.1 + drift(frame, 0.13, shortSide * 0.03, 0.4),
          background: `radial-gradient(circle, ${withAlpha(theme.secondary, 0.55)} 0%, ${withAlpha(theme.secondary, 0)} 70%)`,
        }}
      />

      {/* Ghost word for depth — decorative, sits behind everything. */}
      <div
        style={{
          position: "absolute",
          left: width > height ? width * 0.34 : -width * 0.06,
          top: height * 0.5,
          transform: `translate3d(${drift(frame, 0.11, 18)}px, -50%, 0)`,
          fontSize: shortSide * 0.52,
          fontWeight: 800,
          letterSpacing: "-0.04em",
          color: withAlpha(ink, 0.05),
          whiteSpace: "nowrap",
          lineHeight: 1,
        }}
      >
        {ghost}
      </div>

      <In delay={0} distance={16}>
        <TextBlock box={kicker} />
      </In>

      <TextBlock
        box={main}
        renderLine={(line, lineIndex) => {
          const words = line.split(" ");
          return (
            <span style={{ display: "inline-flex", alignItems: "baseline", flexWrap: "nowrap" }}>
              {words.map((word, wordIndex) => {
                const delay = 4 + wordCursor * 3;
                wordCursor += 1;
                const clean = word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
                const isAccent = accents.has(clean);
                return (
                  <React.Fragment key={`${lineIndex}-${wordIndex}`}>
                    <span style={{ display: "inline-block", overflow: "hidden" }}>
                      <span
                        style={{
                          display: "inline-block",
                          position: "relative",
                          transform: `translate3d(0, ${(1 - springIn(frame, fps, { delay, durationInFrames: 22 })) * 105}%, 0)`,
                          opacity: progress(frame, delay, 6) === 0 ? 0 : 1,
                          color: isAccent ? accentInk : main.color,
                          willChange: "transform",
                        }}
                      >
                        {word}
                        {isAccent ? (
                          <span
                            style={{
                              position: "absolute",
                              left: 0,
                              bottom: "0.02em",
                              height: "0.055em",
                              width: "100%",
                              background: accentInk,
                              transform: `scaleX(${progress(frame, delay + 8, 14)})`,
                              transformOrigin: "left center",
                            }}
                          />
                        ) : null}
                      </span>
                    </span>
                    {wordIndex < words.length - 1 ? (
                      <span style={{ whiteSpace: "pre" }}> </span>
                    ) : null}
                  </React.Fragment>
                );
              })}
            </span>
          );
        }}
      />

      <In delay={10} distance={12}>
        <TextBlock box={index} />
      </In>

      <In delay={14} distance={10}>
        <div style={{ position: "absolute", left: brand.x, top: brand.y + (brand.h - 34) / 2, width: brand.w, display: "flex", justifyContent: brand.align === "right" ? "flex-end" : "flex-start" }}>
          <LogoMark
            logo={logo}
            fallback={String(content.brand ?? "FREUS AI")}
            color={brand.color}
            height={34}
            weight={700}
          />
        </div>
      </In>

      {/* Scene progress ticks — quiet orientation cue. */}
      <div
        style={{
          position: "absolute",
          right: width > height ? 44 : 28,
          top: "50%",
          transform: "translateY(-50%)",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        {LINES.map((line, i) => (
          <div
            key={line}
            style={{
              width: 3,
              height: i === idx ? 42 : 16,
              borderRadius: 2,
              background: i === idx ? accentInk : withAlpha(ink, 0.22),
              transition: "none",
            }}
          />
        ))}
      </div>
    </Stage>
  );
};

const contentSchema = z
  .object({
    line1: z.string().min(1).max(48),
    line2: z.string().min(1).max(48),
    line3: z.string().min(1).max(48),
    line4: z.string().min(1).max(48),
    kicker: z.string().min(1).max(30),
    brand: z.string().min(1).max(30),
  })
  .strict();

const demoData = {
  line1: "Har bir [kadr] — yangi imkoniyat",
  line2: "Matn [harakatga] aylanadi",
  line3: "Brendingiz [ovozini] topadi",
  line4: "FREUS AI bilan [tez] va aniq",
  kicker: "Motion dizayn",
  brand: "FREUS AI",
};

const stressData = {
  line1: "Oʻzbekiston, gʻalaba — Ўзбекистон [kinetik]",
  line2: "Gʻalaba qozonish uchun harakat qil",
  line3: "Ўзбекистон Республикаси — янги давр",
  line4: "Eng uzun soʻz: muvaffaqiyatsizliklar",
  kicker: "Tipografiya imkoniyati",
  brand: "FREUS AI STUDIO",
};

export const kineticType: TemplateDefinition = {
  id: "kinetic-type",
  name: "Kinetik tipografiya",
  category: "Tipografiya",
  description:
    "Soʻzlar navbatma-navbat mask ochilishi bilan chiqadi, kalit soʻz accent rangda taʼkidlanadi. Katta kontrastli shrift, 4 sahna, ovozsiz ham tushunarli.",
  tags: ["tipografiya", "mask reveal", "reels", "minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  fps: 30,
  defaultDurationSec: 11.6,
  minDurationSec: 8,
  maxDurationSec: 30,
  scenes: [
    { id: "kinetic-1", label: "1-sahna — ochilish", defaultSec: 3.3 },
    { id: "kinetic-2", label: "2-sahna — gʻoya", defaultSec: 3 },
    { id: "kinetic-3", label: "3-sahna — brend", defaultSec: 3 },
    { id: "kinetic-4", label: "4-sahna — chaqiruv", defaultSec: 3.3 },
  ],
  editableFields: [
    { key: "line1", label: "1-sahna matni", type: "text", role: "display", maxLength: 48, required: true, hint: "Accent soʻzni [qavs] ichiga oling" },
    { key: "line2", label: "2-sahna matni", type: "text", role: "display", maxLength: 48, required: true },
    { key: "line3", label: "3-sahna matni", type: "text", role: "display", maxLength: 48, required: true },
    { key: "line4", label: "4-sahna matni", type: "text", role: "display", maxLength: 48, required: true },
    { key: "kicker", label: "Yuqori yorliq", type: "text", role: "caption", maxLength: 30, required: true },
    { key: "brand", label: "Brend nomi", type: "text", role: "caption", maxLength: 30, required: true },
  ],
  schema: contentSchema,
  demoData,
  stressData,
  thumbnailFrame: 52,
  defaultTheme: { primary: "#0A0A0E", secondary: "#1A1530", accent: "#7C5CFF" },
  estimate: { renderCost: "unmeasured" },
  layout: buildLayout,
  sceneTexts: (content) => LINES.map((key) => [str(content, key)]),
  Scene: KineticScene,
  transition: "fade",
  catalog: {
    categories: ["trending", "popular", "typography", "social"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "inter",
    presets: ["Niqobli ochilish", "Soʻzma-soʻz chiqish", "Rangli urgʻu"],
  },
};
