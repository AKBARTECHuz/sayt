import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { mix, readableOn, withAlpha } from "../color";
import { Stage } from "../components";
import { CtaPlate, RevealText, field, stackTemplate, textBox } from "../kit";
import type { LayoutContext } from "../layout";
import { springIn } from "../motion";
import type { Box, SceneComponentProps } from "../types";

function stage(width: number, height: number): { product: Box; text: "right" | "bottom" } {
  const wide = width > height;
  if (wide) return { product: { x: width * 0.06, y: height * 0.08, w: width * 0.46, h: height * 0.84 }, text: "right" };
  const square = width === height;
  return { product: { x: width * 0.1, y: height * (square ? 0.05 : 0.12), w: width * 0.8, h: height * (square ? 0.5 : 0.42) }, text: "bottom" };
}

function region(ctx: LayoutContext): Box {
  const s = stage(ctx.width, ctx.height);
  if (s.text === "right") return { x: ctx.width * 0.55, y: ctx.safe.y, w: ctx.safe.x + ctx.safe.w - ctx.width * 0.55, h: ctx.safe.h };
  const top = s.product.y + s.product.h + ctx.shortSide * 0.02;
  return { x: ctx.safe.x, y: top, w: ctx.safe.w, h: ctx.safe.y + ctx.safe.h - top };
}

/** A real CSS 3D box (product package) rotating under a spotlight. */
const ProductBox: React.FC<{ area: Box; frame: number; brand: string; accent: string; secondary: string; primary: string; enter: number }> = ({
  area,
  frame,
  brand,
  accent,
  secondary,
  primary,
  enter,
}) => {
  const h = Math.min(area.h * 0.66, area.w * 0.9);
  const w = h * 0.56;
  const d = h * 0.34;
  const rot = -32 + frame * 0.55;
  const cx = area.x + area.w / 2;
  const cy = area.y + area.h * 0.48;
  const faceText = readableOn(accent);
  const face = (transform: string, bg: string, wpx: number, child?: React.ReactNode): React.ReactNode => (
    <div
      style={{
        position: "absolute",
        left: -wpx / 2,
        top: -h / 2,
        width: wpx,
        height: h,
        transform,
        background: bg,
        backfaceVisibility: "hidden",
        overflow: "hidden",
      }}
    >
      {child}
    </div>
  );
  return (
    <>
      {/* spotlight */}
      <div style={{ position: "absolute", left: cx - area.w * 0.6, top: area.y - area.h * 0.1, width: area.w * 1.2, height: area.h * 1.15, background: `radial-gradient(45% 55% at 50% 40%, ${withAlpha(accent, 0.22)} 0%, ${withAlpha(accent, 0)} 100%)` }} />
      {/* floor reflection + shadow */}
      <div style={{ position: "absolute", left: cx - w * 1.2, top: cy + h * 0.5, width: w * 2.4, height: h * 0.16, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(0,0,0,0.6), rgba(0,0,0,0))" }} />
      <div style={{ position: "absolute", left: cx, top: cy, perspective: h * 4, transform: `translate3d(0, ${((1 - enter) * h * 0.4).toFixed(1)}px, 0)`, opacity: enter }}>
        <div style={{ position: "relative", transformStyle: "preserve-3d", transform: `rotateX(-12deg) rotateY(${rot.toFixed(2)}deg)` }}>
          {face(
            `translateZ(${d / 2}px)`,
            `linear-gradient(165deg, ${mix(accent, "#FFFFFF", 0.15)} 0%, ${accent} 55%, ${mix(accent, "#000000", 0.35)} 100%)`,
            w,
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: w * 0.12 }}>
              <div style={{ width: w * 0.22, height: w * 0.22, borderRadius: "50%", border: `${Math.max(2, w * 0.02)}px solid ${withAlpha(faceText, 0.85)}` }} />
              <div style={{ color: faceText, fontSize: w * 0.2, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 0.95, writingMode: "vertical-rl", transform: "rotate(180deg)", maxHeight: h * 0.62, overflow: "hidden" }}>{brand}</div>
            </div>,
          )}
          {face(`rotateY(180deg) translateZ(${d / 2}px)`, mix(accent, "#000000", 0.45), w)}
          {face(`rotateY(90deg) translateZ(${w / 2}px)`, `linear-gradient(180deg, ${mix(secondary, accent, 0.4)} 0%, ${mix(secondary, "#000000", 0.4)} 100%)`, d)}
          {face(`rotateY(-90deg) translateZ(${w / 2}px)`, `linear-gradient(180deg, ${mix(secondary, accent, 0.25)} 0%, ${mix(primary, "#000000", 0.2)} 100%)`, d)}
          <div style={{ position: "absolute", left: -w / 2, top: -d / 2, width: w, height: d, transform: `rotateX(90deg) translateZ(${h / 2}px)`, background: mix(accent, "#FFFFFF", 0.35) }} />
        </div>
      </div>
    </>
  );
};

const Scene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex, content }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const s = stage(width, height);
  const enter = springIn(frame, fps, { durationInFrames: 34 });
  const accent = theme.accent;
  const floorShift = interpolate(frame, [0, 300], [0, 60]);
  return (
    <Stage layout={layout}>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${mix(theme.primary, theme.secondary, 0.25)} 0%, ${theme.primary} 70%)` }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: height * 0.32,
          background: `repeating-linear-gradient(90deg, ${withAlpha("#FFFFFF", 0.04)} 0 1px, transparent 1px ${width / 18}px)`,
          transform: `perspective(${height}px) rotateX(62deg) translateX(${-floorShift}px)`,
          transformOrigin: "50% 100%",
          opacity: 0.8,
        }}
      />
      <ProductBox area={s.product} frame={frame + sceneIndex * 70} brand={String(content.brand ?? "")} accent={accent} secondary={theme.secondary} primary={theme.primary} enter={sceneIndex === 0 ? enter : 1} />
      <RevealText box={textBox(layout, "collection")} reveal="blur" delay={10} />
      <RevealText box={textBox(layout, "title")} reveal="mask" delay={14} stagger={5} />
      <RevealText box={textBox(layout, "feature")} reveal="blur" delay={6} stagger={5} />
      <RevealText box={textBox(layout, "price")} reveal="rise" delay={4} />
      <CtaPlate layout={layout} id="cta" delay={14} />
    </Stage>
  );
};

export const product3d = stackTemplate({
  id: "product-3d",
  name: "3D mahsulot namoyishi",
  category: "Mahsulot",
  description:
    "Haqiqiy 3D qadoq projektor nuri ostida aylanadi, polda soya va perspektiv chiziqlar. Yonida kolleksiya, nom, xususiyat va narx paydo bo'ladi.",
  tags: ["3d", "product", "packaging", "ecommerce", "ad"],
  scenes: [
    { id: "product-3d-1", label: "1-sahna — mahsulot", defaultSec: 3.8 },
    { id: "product-3d-2", label: "2-sahna — xususiyat", defaultSec: 3.8 },
    { id: "product-3d-3", label: "3-sahna — narx", defaultSec: 3.4 },
  ],
  fields: [
    field("brand", "Qadoqdagi brend", "caption", 12),
    field("collection", "Kolleksiya", "caption", 28),
    field("title", "Mahsulot nomi", "heading", 30),
    field("feature", "Asosiy xususiyat", "heading", 60),
    field("price", "Narx", "heading", 18),
    field("cta", "Chaqiruv", "body", 20),
  ],
  demo: {
    brand: "AURO",
    collection: "Cheklangan nashr",
    title: "Auro sovuq qahva",
    feature: "12 soat sovuq damlangan, shakarsiz.",
    price: "39 000 soʻm",
    cta: "Buyurtma berish",
  },
  stress: {
    brand: "ЎЗБЕК",
    collection: "Eng uzun kolleksiya nomi",
    title: "Ўзбек мевали ичимлик Pro",
    feature: "Uzoq xususiyat: 3D qadoq yonida bu matn ham to'liq o'qiladi.",
    price: "1 299 000 soʻm",
    cta: "Hoziroq buyurtma",
  },
  thumbnailFrame: 60,
  theme: { primary: "#0A0C12", secondary: "#24324F", accent: "#FF7A2F" },
  transition: "fade",
  palette: (theme) => ({
    base: theme.primary,
    ink: "#FFFFFF",
    soft: mix(theme.primary, "#FFFFFF", 0.75),
    accent: theme.accent,
  }),
  stack: {
    region,
    align: "left",
    width: { wide: 1, tall: 1 },
    scenes: [
      [
        { key: "collection", role: "caption", uppercase: true, tone: "accent", weight: 700 },
        { key: "title", role: "heading", weight: 800, maxLines: 3, share: 0.42 },
      ],
      [{ key: "feature", role: "body", weight: 600, maxLines: 4, share: 0.7, maxFontSize: 72, lineHeight: 1.2 }],
      [
        { key: "price", role: "heading", weight: 800, tone: "accent", maxLines: 1, share: 0.2 },
        { key: "cta", role: "body", cta: true },
      ],
    ],
  },
  Scene,
  catalog: {
    categories: ["product", "3d", "popular", "new"],
    tier: "premium",
    version: "1.0.0",
    defaultFontId: "montserrat",
    presets: ["3D qadoq", "Projektor nuri", "Perspektiv pol", "Niqobli ochilish"],
  },
});
