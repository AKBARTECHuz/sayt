import React from "react";
import { z } from "zod";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { enforceContrast, mix, readableOn, withAlpha } from "../color";
import { In, Stage, TextBlock } from "../components";
import {
  bottom,
  makeContext,
  requireText,
  sceneLayout,
  shape,
  str,
  num,
  text,
  twoColumns,
} from "../layout";
import { EASE_OUT, drift, progress, seeded, springIn } from "../motion";
import type { LayoutBox, LayoutInput, SceneComponentProps, SceneLayout, TemplateDefinition } from "../types";

function buildLayout(input: LayoutInput): SceneLayout {
  const ctx = makeContext(input, `promo-${input.sceneIndex + 1}`);
  const base = input.theme.primary;
  const ink = readableOn(base);
  const accent = enforceContrast(input.theme.accent, base);
  const soft = mix(base, ink, 0.6);
  const safe = ctx.safe;
  const wide = ctx.width > ctx.height;
  const scene = input.sceneIndex;
  const headline = str(ctx.content, "headline");
  const subline = str(ctx.content, "subline");
  const badge = str(ctx.content, "badge");
  const cta = str(ctx.content, "cta");
  const code = str(ctx.content, "code");
  const discount = `${num(ctx.content, "discount", 50)}%`;
  const boxes: LayoutBox[] = [];

  if (wide) {
    const [left, right] = twoColumns(safe, 1.1, 80);
    if (scene === 0) {
      boxes.push(text(ctx, { id: "badge", box: { x: left.x, y: left.y, w: left.w, h: 46 }, text: badge, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
      boxes.push(text(ctx, { id: "headline", box: { x: left.x, y: left.y + 120, w: left.w, h: 300 }, text: headline, role: "heading", color: ink, bg: base, verticalAlign: "center" }));
      boxes.push(text(ctx, { id: "number", box: { x: right.x, y: right.y, w: right.w, h: right.h * 0.72 }, text: discount, role: "display", color: accent, bg: base, align: "right", maxFontSize: 380, verticalAlign: "center" }));
      boxes.push(text(ctx, { id: "label", box: bottom(right, 52), text: "chegirma", role: "caption", uppercase: true, weight: 700, color: soft, bg: base, align: "right" }));
    } else if (scene === 1) {
      boxes.push(text(ctx, { id: "subline", box: { x: left.x, y: left.y + 90, w: left.w, h: 380 }, text: subline, role: "heading", color: ink, bg: base, verticalAlign: "center" }));
      boxes.push(text(ctx, { id: "codeLabel", box: bottom(left, 42, 90), text: "promo kod", role: "caption", uppercase: true, color: soft, bg: base }));
      boxes.push(text(ctx, { id: "code", box: bottom(left, 96), text: code, role: "display", color: accent, bg: base, maxFontSize: 150 }));
      boxes.push(text(ctx, { id: "number", box: { x: right.x, y: right.y + 80, w: right.w, h: 320 }, text: discount, role: "display", color: mix(base, ink, 0.22), bg: base, align: "right", maxFontSize: 340 }));
      boxes.push(text(ctx, { id: "badge", box: bottom(right, 48), text: badge, role: "caption", uppercase: true, weight: 700, color: soft, bg: base, align: "right" }));
    } else {
      boxes.push(text(ctx, { id: "badge", box: { x: left.x, y: left.y, w: left.w, h: 46 }, text: badge, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
      boxes.push(text(ctx, { id: "headline", box: { x: left.x, y: left.y + 110, w: left.w, h: 280 }, text: headline, role: "heading", color: ink, bg: base, verticalAlign: "center" }));
      boxes.push(text(ctx, { id: "cta", box: bottom(left, 104), text: cta, role: "body", weight: 700, color: base, bg: accent, align: "center", maxFontSize: 64 }));
      boxes.push(text(ctx, { id: "number", box: { x: right.x, y: right.y, w: right.w, h: right.h * 0.7 }, text: discount, role: "display", color: accent, bg: base, align: "right", maxFontSize: 370, verticalAlign: "center" }));
      boxes.push(text(ctx, { id: "code", box: bottom(right, 90), text: code, role: "caption", weight: 600, color: soft, bg: base, align: "right" }));
    }
  } else {
    if (scene === 0) {
      boxes.push(text(ctx, { id: "badge", box: { x: safe.x, y: safe.y, w: safe.w, h: 46 }, text: badge, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
      boxes.push(text(ctx, { id: "headline", box: { x: safe.x, y: safe.y + safe.h * 0.12, w: safe.w, h: safe.h * 0.18 }, text: headline, role: "heading", color: ink, bg: base, verticalAlign: "center", align: "center" }));
      boxes.push(text(ctx, { id: "number", box: { x: safe.x, y: safe.y + safe.h * 0.34, w: safe.w, h: safe.h * 0.34 }, text: discount, role: "display", color: accent, bg: base, align: "center", verticalAlign: "center", maxFontSize: 380 }));
      boxes.push(text(ctx, { id: "label", box: { x: safe.x, y: safe.y + safe.h * 0.7, w: safe.w, h: 52 }, text: "chegirma", role: "caption", uppercase: true, weight: 700, color: soft, bg: base, align: "center" }));
    } else if (scene === 1) {
      boxes.push(text(ctx, { id: "subline", box: { x: safe.x, y: safe.y + safe.h * 0.18, w: safe.w, h: safe.h * 0.3 }, text: subline, role: "heading", color: ink, bg: base, verticalAlign: "center" }));
      boxes.push(text(ctx, { id: "codeLabel", box: { x: safe.x, y: safe.y + safe.h * 0.62, w: safe.w, h: 42 }, text: "promo kod", role: "caption", uppercase: true, color: soft, bg: base }));
      boxes.push(text(ctx, { id: "code", box: { x: safe.x, y: safe.y + safe.h * 0.68, w: safe.w, h: 160 }, text: code, role: "display", color: accent, bg: base, maxFontSize: 170 }));
      boxes.push(text(ctx, { id: "badge", box: bottom(safe, 46), text: badge, role: "caption", uppercase: true, weight: 700, color: mix(base, ink, 0.72), bg: base }));
    } else {
      boxes.push(text(ctx, { id: "badge", box: { x: safe.x, y: safe.y, w: safe.w, h: 46 }, text: badge, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
      boxes.push(text(ctx, { id: "headline", box: { x: safe.x, y: safe.y + safe.h * 0.14, w: safe.w, h: safe.h * 0.2 }, text: headline, role: "heading", color: ink, bg: base, verticalAlign: "center" }));
      boxes.push(text(ctx, { id: "number", box: { x: safe.x, y: safe.y + safe.h * 0.36, w: safe.w, h: safe.h * 0.22 }, text: discount, role: "display", color: accent, bg: base, align: "center", verticalAlign: "center", maxFontSize: 300 }));
      boxes.push(text(ctx, { id: "code", box: { x: safe.x, y: safe.y + safe.h * 0.6, w: safe.w, h: 56 }, text: code, role: "body", weight: 600, color: soft, bg: base, align: "center" }));
      boxes.push(text(ctx, { id: "cta", box: { x: safe.x + safe.w * 0.05, y: safe.y + safe.h * 0.72, w: safe.w * 0.9, h: 118 }, text: cta, role: "body", weight: 700, color: base, bg: accent, align: "center", maxFontSize: 62 }));
    }
  }

  const ctaBox = boxes.find((b) => b.id === "cta");
  if (ctaBox) {
    const pad = 34;
    boxes.push(shape("ctaPlate", { x: ctaBox.x - pad, y: ctaBox.y - 26, w: ctaBox.w + pad * 2, h: ctaBox.h + 52 }, { fill: accent, radius: 999 }));
  }
  if (scene === 0) {
    const numberBox = boxes.find((b) => b.id === "number") as { x: number; y: number; w: number; h: number; fontSize: number } | undefined;
    if (numberBox) {
      boxes.push(shape("burstCenter", { x: numberBox.x + numberBox.w / 2, y: numberBox.y + numberBox.h / 2, w: 0, h: 0 }, { fill: accent }));
    }
  }

  return sceneLayout(ctx, `promo-${scene + 1}`, base, boxes, { accent, ink });
}

const Burst: React.FC<{ cx: number; cy: number; t: number; color: string; size: number; seed: number }> = ({
  cx,
  cy,
  t,
  color,
  size,
  seed,
}) => {
  const shapes = Array.from({ length: 14 }, (_, i) => {
    const angle = seeded(seed + i) * Math.PI * 2;
    const distance = (0.25 + seeded(seed + i + 40) * 0.75) * size * 1.15 * t;
    const scale = 0.4 + seeded(seed + i + 80) * 0.9;
    const rotate = seeded(seed + i + 120) * 180 * t;
    return { angle, distance, scale, rotate, kind: i % 3, alpha: 0.18 + seeded(seed + i + 160) * 0.5 };
  });
  return (
    <>
      {shapes.map((s, i) => {
        const x = cx + Math.cos(s.angle) * s.distance;
        const y = cy + Math.sin(s.angle) * s.distance;
        const dim = size * 0.075 * s.scale;
        const style: React.CSSProperties = {
          position: "absolute",
          left: x - dim / 2,
          top: y - dim / 2,
          width: dim,
          height: dim,
          opacity: s.alpha * Math.min(1, t * 1.6),
        };
        if (s.kind === 0) {
          return <div key={i} style={{ ...style, border: `3px solid ${withAlpha(color, 0.9)}`, borderRadius: "50%" }} />;
        }
        if (s.kind === 1) {
          return <div key={i} style={{ ...style, background: withAlpha(color, 0.85), transform: `rotate(${s.rotate}deg)` }} />;
        }
        return (
          <div
            key={i}
            style={{
              ...style,
              background: withAlpha(color, 0.8),
              clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)",
              transform: `rotate(${-s.rotate}deg)`,
            }}
          />
        );
      })}
    </>
  );
};

const PromoScene: React.FC<SceneComponentProps> = ({ layout, content, theme, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const accent = String(layout.meta?.accent ?? theme.accent);
  const ink = String(layout.meta?.ink ?? "#FFFFFF");
  const discount = Number(content.discount ?? 50);
  const wide = width > height;
  const center = { x: wide ? width * 0.68 : width * 0.5, y: wide ? height * 0.48 : height * 0.5 };
  const burstScale = interpolate(frame, [0, 26], [0, 1], { extrapolateRight: "clamp", easing: EASE_OUT });

  return (
    <Stage layout={layout}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(120% 90% at ${center.x}px ${center.y}px, ${withAlpha(theme.secondary, 0.9)} 0%, ${withAlpha(theme.primary, 0)} 62%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(115deg, ${withAlpha(accent, 0.16)} 0%, ${withAlpha(accent, 0)} 42%)`,
          transform: `translate3d(${drift(frame, 0.3, 40)}px, 0, 0)`,
        }}
      />
      <Burst cx={center.x} cy={center.y} t={burstScale} color={accent} size={Math.min(width, height)} seed={sceneIndex * 7 + 3} />

      {sceneIndex === 0 ? (
        <>
          <In delay={0}>
            <TextBlock box={requireText(layout, "badge")} />
          </In>
          <In delay={4} distance={20}>
            <TextBlock box={requireText(layout, "headline")} />
          </In>
          <In delay={8} scale={0.92} distance={0}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <div style={{ position: "absolute", inset: 0 }}>
                <CountNumber number={requireText(layout, "number")} value={discount} frame={frame} fps={fps} />
              </div>
            </div>
          </In>
          <In delay={16}>
            <TextBlock box={requireText(layout, "label")} />
          </In>
        </>
      ) : null}

      {sceneIndex === 1 ? (
        <>
          <In delay={0} distance={22}>
            <TextBlock box={requireText(layout, "subline")} />
          </In>
          <In delay={6}>
            <TextBlock box={requireText(layout, "codeLabel")} />
          </In>
          <In delay={9}>
            <TextBlock box={requireText(layout, "code")} />
          </In>
          <TextBlock box={requireText(layout, "number")} />
          <In delay={12}>
            <TextBlock box={requireText(layout, "badge")} />
          </In>
        </>
      ) : null}

      {sceneIndex === 2 ? (
        <>
          <In delay={0}>
            <TextBlock box={requireText(layout, "badge")} />
          </In>
          <In delay={3} distance={20}>
            <TextBlock box={requireText(layout, "headline")} />
          </In>
          <In delay={6}>
            <TextBlock box={requireText(layout, "number")} />
          </In>
          <TextBlock box={requireText(layout, "code")} />
          {(() => {
            const plate = layout.boxes.find((b) => b.id === "ctaPlate");
            const pulse = 1 + Math.sin(frame / 9) * 0.012;
            return (
              <In delay={12} distance={18}>
                <div style={{ position: "absolute", inset: 0 }}>
                  {plate ? (
                    <div
                      style={{
                        position: "absolute",
                        left: plate.x,
                        top: plate.y,
                        width: plate.w,
                        height: plate.h,
                        borderRadius: (plate as { radius?: number }).radius ?? 999,
                        background: accent,
                        transform: `scale(${pulse})`,
                      }}
                    />
                  ) : null}
                  <TextBlock box={requireText(layout, "cta")} />
                </div>
              </In>
            );
          })()}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: height * 0.02, height: 6, display: "flex" }}>
            <div
              style={{
                height: "100%",
                width: `${interpolate(frame, [0, 60], [0, 100], { extrapolateRight: "clamp" })}%`,
                background: withAlpha(ink, 0.35),
              }}
            />
          </div>
        </>
      ) : null}
    </Stage>
  );
};

const CountNumber: React.FC<{ number: ReturnType<typeof requireText>; value: number; frame: number; fps: number }> = ({
  number,
  value,
  frame,
  fps,
}) => {
  const current = Math.round(
    interpolate(frame, [8, 46], [0, value], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE_OUT }),
  );
  const enter = springIn(frame, fps, { delay: 6, durationInFrames: 22 });
  return (
    <div
      style={{
        position: "absolute",
        left: number.x,
        top: number.y,
        width: number.w,
        height: number.h,
        display: "flex",
        alignItems: "center",
        justifyContent: number.align === "center" ? "center" : number.align === "right" ? "flex-end" : "flex-start",
        color: number.color,
        fontSize: number.fontSize,
        lineHeight: number.lineHeight,
        fontWeight: number.weight,
        letterSpacing: number.letterSpacing,
        opacity: Math.min(1, enter * 1.5),
        transform: `scale(${0.94 + enter * 0.06})`,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {current}%
    </div>
  );
};

const contentSchema = z
  .object({
    discount: z.number().min(5).max(90),
    headline: z.string().min(1).max(64),
    subline: z.string().min(1).max(64),
    badge: z.string().min(1).max(30),
    cta: z.string().min(1).max(110),
    code: z.string().min(1).max(30),
  })
  .strict();

export const promoBurst: TemplateDefinition = {
  id: "promo-burst",
  name: "Chegirma portlashi",
  category: "Promo",
  description:
    "Chegirma foizi noldan sanab chiqadi, atrofida tezkor geometrik shakllar portlaydi. Muddati cheklangan belgisi va kuchli chaqiruv bilan.",
  tags: ["chegirma", "sale", "count-up", "shoshilinch"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  fps: 30,
  defaultDurationSec: 13.3,
  minDurationSec: 6,
  maxDurationSec: 20,
  scenes: [
    { id: "promo-1", label: "1-sahna — portlash", defaultSec: 4.5 },
    { id: "promo-2", label: "2-sahna — promo kod", defaultSec: 5.4 },
    { id: "promo-3", label: "3-sahna — chaqiruv", defaultSec: 4.2 },
  ],
  editableFields: [
    { key: "discount", label: "Chegirma foizi", type: "number", min: 5, max: 90, step: 5, required: true, hint: "Faqat raqam: 50" },
    { key: "headline", label: "Sarlavha", type: "text", role: "heading", maxLength: 64, required: true },
    { key: "subline", label: "Tavsif", type: "text", role: "heading", maxLength: 64, required: true },
    { key: "badge", label: "Belgi", type: "text", role: "caption", maxLength: 30, required: true, hint: "Masalan: muddati cheklangan" },
    { key: "cta", label: "Chaqiruv", type: "text", role: "body", maxLength: 110, required: true },
    { key: "code", label: "Promo kod", type: "text", role: "caption", maxLength: 30, required: true },
  ],
  schema: contentSchema,
  demoData: {
    discount: 50,
    headline: "Yozgi chegirma",
    subline: "Barcha kurslarga yarim narx. Faqat bugun.",
    badge: "Muddati cheklangan",
    cta: "Hoziroq buyurtma bering",
    code: "FREUS50",
  },
  stressData: {
    discount: 90,
    headline: "Yillik eng katta chegirma davri",
    subline: "Oʻzbekiston boʻylab barcha shaharlarda amal qiladi — Ўзбекистон",
    badge: "Faqat 24 soat qoldi",
    cta: "Hoziroq roʻyxatdan oʻting",
    code: "SUPER90",
  },
  thumbnailFrame: 56,
  defaultTheme: { primary: "#120810", secondary: "#33102A", accent: "#FF4D6D" },
  estimate: { renderCost: "unmeasured" },
  layout: buildLayout,
  sceneTexts: (content) => [
    [str(content, "headline"), str(content, "badge"), "chegirma"],
    [str(content, "subline"), str(content, "badge"), str(content, "code")],
    [str(content, "headline"), str(content, "cta"), str(content, "code")],
  ],
  Scene: PromoScene,
  transition: "wipe",
  catalog: {
    categories: ["popular", "product", "social"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "montserrat",
    presets: ["Raqam sanogʻi", "Geometrik portlash", "Pulsli tugma"],
  },
};
