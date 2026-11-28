import React from "react";
import { z } from "zod";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { enforceContrast, mix, readableOn, withAlpha } from "../color";
import { In, LogoMark, Stage, TextBlock } from "../components";
import {
  bottom,
  makeContext,
  requireText,
  sceneLayout,
  shape,
  str,
  text,
  textById,
} from "../layout";
import { drift, progress, springIn } from "../motion";
import type { LayoutBox, LayoutInput, SceneComponentProps, SceneLayout, TemplateDefinition } from "../types";

function buildLayout(input: LayoutInput): SceneLayout {
  const ctx = makeContext(input, `brand-${input.sceneIndex + 1}`);
  const base = input.theme.primary;
  const ink = readableOn(base);
  const accent = enforceContrast(input.theme.accent, base);
  const soft = mix(base, ink, 0.62);
  const safe = ctx.safe;
  const scene = input.sceneIndex;
  const wide = ctx.width > ctx.height;
  const title = str(ctx.content, "title");
  const subtitle = str(ctx.content, "subtitle");
  const handle = str(ctx.content, "handle");
  const cta = str(ctx.content, "cta");
  const boxes: LayoutBox[] = [];

  if (scene === 0) {
    boxes.push(text(ctx, { id: "title", box: { x: safe.x, y: safe.y + safe.h * (wide ? 0.22 : 0.3), w: safe.w, h: safe.h * (wide ? 0.4 : 0.26) }, text: title, role: "display", color: ink, bg: base, align: "center", verticalAlign: "center", maxLines: 3 }));
    boxes.push(text(ctx, { id: "handle", box: bottom(safe, 40), text: handle, role: "caption", color: soft, bg: base, align: "center", weight: 600 }));
  } else if (scene === 1) {
    boxes.push(text(ctx, { id: "subtitle", box: { x: safe.x + safe.w * 0.06, y: safe.y + safe.h * (wide ? 0.28 : 0.3), w: safe.w * 0.88, h: safe.h * 0.36 }, text: subtitle, role: "body", weight: 500, color: ink, bg: base, align: "center", verticalAlign: "center", maxFontSize: 72, maxLines: 5 }));
    boxes.push(text(ctx, { id: "handle", box: bottom(safe, 40), text: handle, role: "caption", color: soft, bg: base, align: "center", weight: 600 }));
  } else {
    boxes.push(text(ctx, { id: "title", box: { x: safe.x, y: safe.y + safe.h * (wide ? 0.24 : 0.3), w: safe.w, h: safe.h * 0.2 }, text: title, role: "heading", color: ink, bg: base, align: "center", verticalAlign: "bottom", maxLines: 2 }));
    boxes.push(text(ctx, { id: "cta", box: { x: wide ? safe.x + safe.w * 0.3 : safe.x + safe.w * 0.08, y: safe.y + safe.h * (wide ? 0.5 : 0.55), w: wide ? safe.w * 0.4 : safe.w * 0.84, h: 104 }, text: cta, role: "body", weight: 700, color: base, bg: accent, align: "center", maxFontSize: 58 }));
    boxes.push(text(ctx, { id: "handle", box: bottom(safe, 40), text: handle, role: "caption", color: soft, bg: base, align: "center", weight: 600 }));
  }

  const ctaBox = boxes.find((b) => b.id === "cta");
  if (ctaBox) boxes.push(shape("ctaPlate", { x: ctaBox.x, y: ctaBox.y, w: ctaBox.w, h: ctaBox.h }, { fill: accent, radius: 999 }));

  return sceneLayout(ctx, `brand-${scene + 1}`, base, boxes, { accent, ink });
}

const Blob: React.FC<{
  x: number;
  y: number;
  size: number;
  color: string;
  frame: number;
  speed: number;
  amplitude: number;
}> = ({ x, y, size, color, frame, speed, amplitude }) => (
  <div
    style={{
      position: "absolute",
      left: x - size / 2 + drift(frame, speed, amplitude),
      top: y - size / 2 + drift(frame, speed * 0.8, amplitude * 0.7, 1.7),
      width: size,
      height: size,
      borderRadius: "50%",
      background: `radial-gradient(circle, ${withAlpha(color, 0.55)} 0%, ${withAlpha(color, 0)} 68%)`,
    }}
  />
);

const BrandScene: React.FC<SceneComponentProps> = ({ layout, content, theme, sceneIndex, logo }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const accent = String(layout.meta?.accent ?? theme.accent);
  const ink = String(layout.meta?.ink ?? "#FFFFFF");
  const title = requireText(layout, "title");
  const appear = springIn(frame, fps, { delay: 4, durationInFrames: 26 });

  return (
    <Stage layout={layout}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(155deg, ${mix(theme.primary, theme.secondary, 0.55)} 0%, ${theme.primary} 58%)`,
        }}
      />
      <Blob x={width * 0.3} y={height * 0.32} size={width * 1.05} color={accent} frame={frame} speed={0.22} amplitude={width * 0.03} />
      <Blob x={width * 0.75} y={height * 0.62} size={width * 0.85} color={theme.secondary} frame={frame} speed={0.17} amplitude={width * 0.035} />
      <Blob x={width * 0.55} y={height * 0.85} size={width * 0.6} color={accent} frame={frame} speed={0.13} amplitude={width * 0.02} />

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: 2,
          background: `linear-gradient(90deg, ${withAlpha(accent, 0)} 0%, ${withAlpha(accent, 0.9)} 50%, ${withAlpha(accent, 0)} 100%)`,
          opacity: 0.7,
        }}
      />

      {sceneIndex === 0 ? (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: videoTop(height) }}>
            <In delay={0} distance={0} duration={18}>
              <div style={{ display: "flex", justifyContent: "center", opacity: appear }}>
                <LogoMark logo={logo} fallback="FREUS AI" color={withAlpha(ink, 0.75)} height={30} weight={700} letterSpacing={0.16} uppercase />
              </div>
            </In>
          </div>
          <TextBlock
            box={title}
            renderLine={(line, index) => (
              <span style={{ display: "block", overflow: "hidden" }}>
                <span
                  style={{
                    display: "inline-block",
                    transform: `translate3d(0, ${(1 - springIn(frame, fps, { delay: 4 + index * 4, durationInFrames: 24 })) * 108}%, 0)`,
                  }}
                >
                  {line}
                </span>
              </span>
            )}
          />
        </>
      ) : null}

      {sceneIndex === 1 ? (
        <>
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: height * 0.26,
              width: width * 0.16,
              height: 2,
              transform: `translateX(-50%) scaleX(${progress(frame, 2, 22)})`,
              background: accent,
            }}
          />
          <In delay={4} distance={22}>
            <TextBlock box={requireText(layout, "subtitle")} />
          </In>
        </>
      ) : null}

      {sceneIndex === 2 ? (
        <>
          <In delay={2} distance={18}>
            <TextBlock box={title} />
          </In>
          {(() => {
            const cta = textById(layout, "cta");
            const plate = layout.boxes.find((b) => b.kind === "shape" && b.id === "ctaPlate");
            if (!cta) return null;
            return (
              <In delay={10} distance={16}>
                <div style={{ position: "absolute", inset: 0 }}>
                  {plate ? (
                    <div
                      style={{
                        position: "absolute",
                        left: plate.x,
                        top: plate.y,
                        width: plate.w,
                        height: plate.h,
                        borderRadius: 999,
                        background: accent,
                      }}
                    />
                  ) : null}
                  <TextBlock box={cta} />
                </div>
              </In>
            );
          })()}
        </>
      ) : null}

      <In delay={sceneIndex === 0 ? 20 : 12} distance={8}>
        <TextBlock box={requireText(layout, "handle")} />
      </In>

      <div
        style={{
          position: "absolute",
          right: width * 0.04,
          bottom: height * 0.04,
          color: withAlpha(ink, 0.28),
          fontSize: Math.min(width, height) * 0.026,
          letterSpacing: "0.18em",
          fontWeight: 600,
        }}
      >
        {String(content.handle ?? "")}
      </div>
    </Stage>
  );
};

function videoTop(height: number): number {
  return height * 0.18;
}

const contentSchema = z
  .object({
    title: z.string().min(1).max(48),
    subtitle: z.string().min(1).max(67),
    handle: z.string().min(1).max(30),
    cta: z.string().min(1).max(110),
  })
  .strict();

export const brandIntro: TemplateDefinition = {
  id: "brand-intro",
  name: "Gradient brend kirish",
  category: "Promo",
  description:
    "Yumshoq harakatlanuvchi gradient ustida sarlavha va subtitle. YouTube intro/outro va reklama roliklari uchun sokin, premium ritm.",
  tags: ["gradient", "intro", "outro", "youtube"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  fps: 30,
  defaultDurationSec: 11.3,
  minDurationSec: 5,
  maxDurationSec: 18,
  scenes: [
    { id: "brand-1", label: "1-sahna — sarlavha", defaultSec: 3 },
    { id: "brand-2", label: "2-sahna — qoʻshimcha sarlavha", defaultSec: 5.1 },
    { id: "brand-3", label: "3-sahna — chaqiruv", defaultSec: 3.9 },
  ],
  editableFields: [
    { key: "title", label: "Sarlavha", type: "text", role: "display", maxLength: 48, required: true },
    { key: "subtitle", label: "Qoʻshimcha sarlavha", type: "text", role: "heading", maxLength: 67, required: true },
    { key: "cta", label: "Chaqiruv", type: "text", role: "body", maxLength: 110, required: true },
    { key: "handle", label: "Manzil", type: "text", role: "caption", maxLength: 30, required: true },
  ],
  schema: contentSchema,
  demoData: {
    title: "Kelajakni bugun yaratamiz",
    subtitle: "FREUS AI — matndan professional motion video yaratadigan platforma.",
    cta: "Bepul boshlash",
    handle: "freus.ai",
  },
  stressData: {
    title: "Ўзбекистон, ғалаба — yangi davr",
    subtitle:
      "Uzoq subtitle: har bir detal tekshiriladi va kesilmaydi — muvaffaqiyatsizliklar ham saboq.",
    cta: "Hoziroq bepul boshlang",
    handle: "freus.ai/uzbekiston",
  },
  thumbnailFrame: 44,
  defaultTheme: { primary: "#08080C", secondary: "#131A33", accent: "#6BE3C9" },
  estimate: { renderCost: "unmeasured" },
  layout: buildLayout,
  sceneTexts: (content) => [
    [str(content, "title")],
    [str(content, "subtitle")],
    [str(content, "title"), str(content, "cta")],
  ],
  Scene: BrandScene,
  transition: "fade",
  catalog: {
    categories: ["popular", "cinematic", "logo", "intro-outro"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "manrope",
    presets: ["Gradient oqimi", "Chiziqli niqob", "Yumaloq tugma"],
  },
};
