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
  twoColumns,
} from "../layout";
import { drift, progress, springIn } from "../motion";
import type { LayoutBox, LayoutInput, SceneComponentProps, SceneLayout, TemplateDefinition } from "../types";

function buildLayout(input: LayoutInput): SceneLayout {
  const ctx = makeContext(input, `product-${input.sceneIndex + 1}`);
  const base = input.theme.primary;
  const ink = readableOn(base);
  const accent = enforceContrast(input.theme.accent, base);
  const soft = mix(base, ink, 0.58);
  const safe = ctx.safe;
  const scene = input.sceneIndex;
  const wide = ctx.width > ctx.height;
  const name = str(ctx.content, "productName");
  const tagline = str(ctx.content, "tagline");
  const price = str(ctx.content, "price");
  const cta = str(ctx.content, "cta");
  const features = [str(ctx.content, "feature1"), str(ctx.content, "feature2"), str(ctx.content, "feature3")];
  const boxes: LayoutBox[] = [];

  if (wide) {
    const [left, right] = twoColumns(safe, 1, 0.85);
    if (scene === 0) {
      boxes.push(text(ctx, { id: "tagline", box: { x: left.x, y: left.y, w: left.w * 0.86, h: 44 }, text: tagline, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
      boxes.push(text(ctx, { id: "name", box: { x: left.x, y: left.h * 0.34 + left.y, w: left.w * 0.86, h: left.h * 0.36 }, text: name, role: "display", color: ink, bg: base, verticalAlign: "center", maxLines: 3 }));
      boxes.push(text(ctx, { id: "hint", box: bottom(left, 48), text: "Yangi kolleksiya", role: "caption", color: soft, bg: base }));
      boxes.push(shape("product", { x: right.x + right.w * 0.1, y: right.y + right.h * 0.04, w: right.w * 0.8, h: right.h * 0.92 }, { fill: withAlpha(ink, 0.04), radius: 32 }));
    } else if (scene === 1) {
      boxes.push(text(ctx, { id: "name", box: { x: left.x, y: left.y, w: safe.w, h: 180 }, text: name, role: "body", weight: 700, maxFontSize: 118, lineHeight: 1.06, color: ink, bg: base, maxLines: 1 }));
      const centerX = safe.x + safe.w / 2;
      boxes.push(shape("product", { x: centerX - safe.w * 0.16, y: safe.y + safe.h * 0.2, w: safe.w * 0.32, h: safe.h * 0.56 }, { fill: withAlpha(ink, 0.05), radius: 28 }));
      const leftCol = { x: safe.x, y: safe.y + safe.h * 0.24, w: safe.w * 0.29, h: safe.h * 0.5 };
      const rightCol = { x: safe.x + safe.w * 0.71, y: safe.y + safe.h * 0.24, w: safe.w * 0.29, h: safe.h * 0.5 };
      features.forEach((feature, index) => {
        const col = index === 1 ? rightCol : leftCol;
        const rowY = col.y + (index === 0 ? 0 : index === 1 ? col.h * 0.18 : col.h * 0.56);
        boxes.push(text(ctx, { id: `feature${index + 1}`, box: { x: col.x, y: rowY, w: col.w, h: col.h * 0.42 }, text: feature, role: "body", weight: 600, color: ink, bg: base, align: index === 1 ? "left" : "right", verticalAlign: "center" }));
        boxes.push(text(ctx, { id: `featureNum${index + 1}`, box: { x: index === 1 ? col.x : col.x + col.w - 0, y: rowY - 46, w: col.w, h: 40 }, text: `0${index + 1}`, role: "caption", color: accent, bg: base, align: index === 1 ? "left" : "right", weight: 700 }));
      });
    } else {
      const [l2, r2] = twoColumns(safe, 1, 0.8);
      boxes.push(text(ctx, { id: "tagline", box: { x: l2.x, y: l2.y, w: l2.w * 0.9, h: 44 }, text: tagline, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
      boxes.push(text(ctx, { id: "name", box: { x: l2.x, y: l2.y + 90, w: l2.w * 0.9, h: 200 }, text: name, role: "body", weight: 700, maxFontSize: 118, lineHeight: 1.06, color: ink, bg: base, maxLines: 2 }));
      boxes.push(text(ctx, { id: "price", box: { x: l2.x, y: l2.y + 330, w: l2.w * 0.9, h: 200 }, text: price, role: "display", color: ink, bg: base, maxFontSize: 190, verticalAlign: "center" }));
      boxes.push(text(ctx, { id: "cta", box: bottom(l2, 96), text: cta, role: "body", weight: 700, color: base, bg: accent, align: "center", maxFontSize: 60 }));
      boxes.push(shape("product", { x: r2.x + r2.w * 0.12, y: r2.y + r2.h * 0.08, w: r2.w * 0.76, h: r2.h * 0.84 }, { fill: withAlpha(ink, 0.04), radius: 32 }));
    }
  } else {
    if (scene === 0) {
      boxes.push(text(ctx, { id: "tagline", box: { x: safe.x, y: safe.y, w: safe.w, h: 44 }, text: tagline, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
      boxes.push(text(ctx, { id: "name", box: { x: safe.x, y: safe.y + safe.h * 0.6, w: safe.w, h: safe.h * 0.22 }, text: name, role: "display", color: ink, bg: base, verticalAlign: "center", align: "center", maxLines: 2 }));
      boxes.push(text(ctx, { id: "hint", box: bottom(safe, 44), text: "Yangi kolleksiya", role: "caption", color: soft, bg: base, align: "center" }));
      boxes.push(shape("product", { x: safe.x + safe.w * 0.14, y: safe.y + safe.h * 0.1, w: safe.w * 0.72, h: safe.h * 0.46 }, { fill: withAlpha(ink, 0.04), radius: 28 }));
    } else if (scene === 1) {
      boxes.push(text(ctx, { id: "name", box: { x: safe.x, y: safe.y, w: safe.w, h: 70 }, text: name, role: "body", weight: 700, maxFontSize: 118, lineHeight: 1.06, color: ink, bg: base, maxLines: 1 }));
      boxes.push(shape("product", { x: safe.x + safe.w * 0.3, y: safe.y + safe.h * 0.12, w: safe.w * 0.4, h: safe.h * 0.26 }, { fill: withAlpha(ink, 0.05), radius: 24 }));
      features.forEach((feature, index) => {
        const y = safe.y + safe.h * (0.44 + index * 0.16);
        boxes.push(text(ctx, { id: `featureNum${index + 1}`, box: { x: safe.x, y, w: 62, h: 44 }, text: `0${index + 1}`, role: "caption", color: accent, bg: base, weight: 700 }));
        boxes.push(text(ctx, { id: `feature${index + 1}`, box: { x: safe.x + 84, y, w: safe.w - 84, h: 150 }, text: feature, role: "body", weight: 600, color: ink, bg: base, maxLines: 2 }));
      });
    } else {
      boxes.push(shape("product", { x: safe.x + safe.w * 0.24, y: safe.y + safe.h * 0.02, w: safe.w * 0.52, h: safe.h * 0.2 }, { fill: withAlpha(ink, 0.04), radius: 20 }));
      boxes.push(text(ctx, { id: "tagline", box: { x: safe.x, y: safe.y + safe.h * 0.26, w: safe.w, h: 44 }, text: tagline, role: "caption", uppercase: true, weight: 700, color: accent, bg: base, align: "center" }));
      boxes.push(text(ctx, { id: "name", box: { x: safe.x, y: safe.y + safe.h * 0.32, w: safe.w, h: 180 }, text: name, role: "body", weight: 700, maxFontSize: 118, lineHeight: 1.06, color: ink, bg: base, align: "center", maxLines: 1 }));
      boxes.push(text(ctx, { id: "price", box: { x: safe.x, y: safe.y + safe.h * 0.45, w: safe.w, h: safe.h * 0.22 }, text: price, role: "display", color: ink, bg: base, align: "center", verticalAlign: "center", maxFontSize: 250 }));
      boxes.push(text(ctx, { id: "cta", box: { x: safe.x + safe.w * 0.08, y: safe.y + safe.h * 0.74, w: safe.w * 0.84, h: 108 }, text: cta, role: "body", weight: 700, color: base, bg: accent, align: "center", maxFontSize: 58 }));
    }
  }

  const ctaBox = boxes.find((b) => b.id === "cta");
  if (ctaBox) {
    boxes.push(shape("ctaPlate", { x: ctaBox.x, y: ctaBox.y, w: ctaBox.w, h: ctaBox.h }, { fill: accent, radius: 999 }));
  }

  return sceneLayout(ctx, `product-${scene + 1}`, base, boxes, { accent, ink });
}

/** Abstract packshot — drawn in code, no external asset. */
const ProductArt: React.FC<{ box: { x: number; y: number; w: number; h: number }; theme: SceneComponentProps["theme"]; frame: number; label: string }> = ({
  box,
  theme,
  frame,
  label,
}) => {
  const bodyW = box.w * 0.62;
  const bodyH = box.h * 0.78;
  const x = box.x + (box.w - bodyW) / 2;
  const y = box.y + box.h - bodyH - box.h * 0.04;
  const floatY = drift(frame, 0.9, 10);
  const ink = readableOn(theme.primary);
  return (
    <div style={{ position: "absolute", left: x, top: y + floatY, width: bodyW, height: bodyH }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: bodyW * 0.16,
          background: `linear-gradient(150deg, ${mix(theme.primary, theme.accent, 0.9)} 0%, ${mix(theme.primary, theme.secondary, 0.9)} 55%, ${mix(theme.primary, ink, 0.22)} 100%)`,
          boxShadow: `0 ${box.h * 0.04}px ${box.h * 0.1}px ${withAlpha("#000000", 0.35)}`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: bodyH * 0.42,
          height: bodyH * 0.05,
          background: withAlpha(ink, 0.85),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: bodyH * 0.62,
          textAlign: "center",
          color: withAlpha(ink, 0.9),
          fontSize: bodyW * 0.17,
          fontWeight: 700,
          letterSpacing: "-0.02em",
        }}
      >
        {label}
      </div>
      <div
        style={{
          position: "absolute",
          left: bodyW * 0.3,
          top: -bodyH * 0.07,
          width: bodyW * 0.4,
          height: bodyH * 0.09,
          borderRadius: bodyW * 0.06,
          background: mix(theme.primary, ink, 0.7),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: bodyW * 0.08,
          top: bodyH * 0.08,
          width: bodyW * 0.06,
          height: bodyH * 0.8,
          borderRadius: 99,
          background: withAlpha("#FFFFFF", 0.18),
        }}
      />
    </div>
  );
};

const ProductScene: React.FC<SceneComponentProps> = ({ layout, content, theme, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = String(layout.meta?.accent ?? theme.accent);
  const product = layout.boxes.find((b) => b.kind === "shape" && b.id === "product");
  const name = requireText(layout, "name");
  const appear = springIn(frame, fps, { delay: 4, durationInFrames: 24 });

  return (
    <Stage layout={layout}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(70% 50% at 50% 42%, ${withAlpha(accent, 0.22)} 0%, ${withAlpha(accent, 0)} 70%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: "38%",
          background: `linear-gradient(180deg, ${withAlpha(theme.primary, 0)} 0%, ${withAlpha(theme.secondary, 0.8)} 100%)`,
        }}
      />
      {product ? (
        <div style={{ opacity: Math.min(1, appear * 1.4), transform: `scale(${0.96 + appear * 0.04})` }}>
          <ProductArt box={product} theme={theme} frame={frame} label={String(content.productName ?? "FREUS").slice(0, 4).toUpperCase()} />
        </div>
      ) : null}
      {sceneIndex === 1 && product ? (
        <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
          {[1, 2, 3].map((index) => {
            const feature = layout.boxes.find((b) => b.id === `feature${index}` && b.kind === "text");
            if (!feature) return null;
            const p = progress(frame, 10 + index * 4, 18);
            const startX = feature.x < product.x ? feature.x + feature.w : feature.x;
            const startY = feature.y + feature.h / 2;
            const endX = feature.x < product.x ? product.x + product.w * 0.12 : product.x + product.w * 0.88;
            const endY = product.y + product.h * (0.24 + index * 0.24);
            return (
              <g key={index}>
                <line
                  x1={startX}
                  y1={startY}
                  x2={startX + (endX - startX) * p}
                  y2={startY + (endY - startY) * p}
                  stroke={withAlpha(accent, 0.75)}
                  strokeWidth={3}
                />
                <circle cx={endX} cy={endY} r={7 * p} fill={accent} />
              </g>
            );
          })}
        </svg>
      ) : null}

      {["tagline", "hint"].map((id) => {
        const box = layout.boxes.find((b) => b.id === id && b.kind === "text");
        return box ? (
          <In key={id} delay={id === "tagline" ? 0 : 10} distance={14}>
            <TextBlock box={box as never} />
          </In>
        ) : null;
      })}
      <In delay={6} distance={22}>
        <TextBlock box={name} />
      </In>
      {["price", "cta"].map((id) => {
        const box = layout.boxes.find((b) => b.id === id && b.kind === "text");
        return box ? (
          <In key={id} delay={id === "price" ? 8 : 14} distance={18}>
            <TextBlock box={box as never} />
          </In>
        ) : null;
      })}
      {[1, 2, 3].map((index) => {
        const feature = layout.boxes.find((b) => b.id === `feature${index}` && b.kind === "text");
        const num = layout.boxes.find((b) => b.id === `featureNum${index}` && b.kind === "text");
        if (!feature) return null;
        return (
          <In key={index} delay={6 + index * 4} distance={20}>
            <div style={{ position: "absolute", inset: 0 }}>
              <TextBlock box={feature as never} />
              {num ? <TextBlock box={num as never} /> : null}
            </div>
          </In>
        );
      })}
      <In delay={16} distance={10}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: "2%", display: "flex", justifyContent: "center" }}>
          <LogoMark logo={null} fallback="FREUS AI" color={withAlpha(String(layout.meta?.ink ?? "#FFFFFF"), 0.4)} height={24} weight={700} />
        </div>
      </In>
    </Stage>
  );
};

const contentSchema = z
  .object({
    productName: z.string().min(1).max(64),
    tagline: z.string().min(1).max(30),
    feature1: z.string().min(1).max(110),
    feature2: z.string().min(1).max(110),
    feature3: z.string().min(1).max(110),
    price: z.string().min(1).max(110),
    cta: z.string().min(1).max(110),
  })
  .strict();

export const productSpotlight: TemplateDefinition = {
  id: "product-spotlight",
  name: "Mahsulot sahnada",
  category: "Mahsulot",
  description:
    "Mahsulot markazda turadi, unga ingichka chiziqlar bilan bogʻlangan uchta xususiyat ochiladi. Narx va chaqiruv alohida sahnada.",
  tags: ["mahsulot", "callout", "e-commerce", "narx"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  fps: 30,
  defaultDurationSec: 16.8,
  minDurationSec: 6,
  maxDurationSec: 22,
  scenes: [
    { id: "product-1", label: "1-sahna — mahsulot", defaultSec: 3.9 },
    { id: "product-2", label: "2-sahna — xususiyatlar", defaultSec: 8.8 },
    { id: "product-3", label: "3-sahna — narx", defaultSec: 4.8 },
  ],
  editableFields: [
    { key: "productName", label: "Mahsulot nomi", type: "text", role: "heading", maxLength: 64, required: true },
    { key: "tagline", label: "Yorliq", type: "text", role: "caption", maxLength: 30, required: true },
    { key: "feature1", label: "1-xususiyat", type: "text", role: "body", maxLength: 110, required: true },
    { key: "feature2", label: "2-xususiyat", type: "text", role: "body", maxLength: 110, required: true },
    { key: "feature3", label: "3-xususiyat", type: "text", role: "body", maxLength: 110, required: true },
    { key: "price", label: "Narx", type: "text", maxLength: 110, required: true, hint: "Masalan: 249 000 soʻm" },
    { key: "cta", label: "Chaqiruv", type: "text", role: "body", maxLength: 110, required: true },
  ],
  schema: contentSchema,
  demoData: {
    productName: "Aurora Serum",
    tagline: "Yangi kolleksiya",
    feature1: "100% tabiiy tarkib, laboratoriya sinovidan oʻtgan",
    feature2: "Yengil tekstura, tez singadi",
    feature3: "Qayta ishlangan oynali idish",
    price: "249 000 soʻm",
    cta: "Savatga qoʻshish",
  },
  stressData: {
    productName: "Aurora Ultra Nourishing Serum",
    tagline: "Cheklangan nashr — 2026",
    feature1: "Oʻzbekistonda ishlab chiqarilgan, dermatologlar tavsiya qilgan",
    feature2: "Ўзбекистон, ғалаба — namuna matni bilan tekshirilgan",
    feature3: "Qayta ishlangan shisha idish va bambuk qopqoq",
    price: "1 249 000 soʻm",
    cta: "Hoziroq buyurtma bering",
  },
  thumbnailFrame: 40,
  defaultTheme: { primary: "#0B0B10", secondary: "#1B1B24", accent: "#D8FF4F" },
  estimate: { renderCost: "unmeasured" },
  layout: buildLayout,
  sceneTexts: (content) => [
    [str(content, "productName"), str(content, "tagline")],
    [str(content, "productName"), str(content, "feature1"), str(content, "feature2"), str(content, "feature3")],
    [str(content, "productName"), str(content, "price"), str(content, "cta")],
  ],
  Scene: ProductScene,
  transition: "fade",
  catalog: {
    categories: ["popular", "product"],
    tier: "premium",
    version: "1.0.0",
    defaultFontId: "manrope",
    presets: ["Projektor nuri", "Izoh chiziqlari", "Narx yorligʻi"],
  },
};
