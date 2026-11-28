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
} from "../layout";
import { EASE_IN_OUT, EASE_OUT, drift, progress } from "../motion";
import type { LayoutBox, LayoutInput, SceneComponentProps, SceneLayout, TemplateDefinition } from "../types";

function buildLayout(input: LayoutInput): SceneLayout {
  const ctx = makeContext(input, `logo-${input.sceneIndex + 1}`);
  const base = input.theme.primary;
  const ink = readableOn(base);
  const accent = enforceContrast(input.theme.accent, base);
  const soft = mix(base, ink, 0.55);
  const safe = ctx.safe;
  const scene = input.sceneIndex;
  const wide = ctx.width > ctx.height;
  const brand = str(ctx.content, "brandName");
  const tagline = str(ctx.content, "tagline");
  const kicker = str(ctx.content, "kicker");
  const handle = str(ctx.content, "handle");
  const boxes: LayoutBox[] = [];

  const centerColumn = { x: safe.x + safe.w * 0.08, w: safe.w * 0.84 };

  if (wide) {
    boxes.push(text(ctx, { id: "kicker", box: { x: centerColumn.x, y: safe.y + safe.h * 0.26, w: centerColumn.w, h: 44 }, text: kicker, role: "caption", uppercase: true, weight: 600, color: soft, bg: base, align: "center" }));
    boxes.push(text(ctx, { id: "brand", box: { x: centerColumn.x, y: safe.y + safe.h * 0.36, w: centerColumn.w, h: safe.h * 0.26 }, text: brand, role: "display", color: ink, bg: base, align: "center", verticalAlign: "center", maxLines: 2 }));
    boxes.push(text(ctx, { id: "tagline", box: { x: centerColumn.x, y: safe.y + safe.h * 0.66, w: centerColumn.w, h: 120 }, text: tagline, role: "body", color: soft, bg: base, align: "center", maxLines: 2 }));
    boxes.push(text(ctx, { id: "handle", box: bottom(safe, 40), text: handle, role: "caption", color: soft, bg: base, align: "center" }));
  } else {
    const narrow = ctx.format === "9:16";
    const top = safe.y + safe.h * (narrow ? 0.3 : 0.24);
    boxes.push(text(ctx, { id: "kicker", box: { x: safe.x, y: safe.y, w: safe.w, h: 42 }, text: kicker, role: "caption", uppercase: true, weight: 600, color: soft, bg: base, align: "center" }));
    boxes.push(text(ctx, { id: "brand", box: { x: safe.x, y: top, w: safe.w, h: safe.h * 0.2 }, text: brand, role: "display", color: ink, bg: base, align: "center", verticalAlign: "center", maxLines: 2 }));
    boxes.push(text(ctx, { id: "tagline", box: { x: safe.x + safe.w * 0.06, y: top + safe.h * 0.24, w: safe.w * 0.88, h: 160 }, text: tagline, role: "body", color: soft, bg: base, align: "center", maxLines: 3 }));
    boxes.push(text(ctx, { id: "handle", box: bottom(safe, 40), text: handle, role: "caption", color: soft, bg: base, align: "center" }));
  }

  const brandBox = boxes.find((b) => b.id === "brand") as { y: number; h: number; fontSize: number } | undefined;
  if (brandBox) {
    const size = Math.min(brandBox.h * 0.5, brandBox.fontSize * 0.9);
    // The mark sits between the kicker and the brand name, never on the kicker.
    const kickerBox = boxes.find((b) => b.id === "kicker") as { y: number; h: number } | undefined;
    const floor = kickerBox ? kickerBox.y + kickerBox.h + 16 : safe.y;
    const y = Math.max(floor, brandBox.y - size * 1.35);
    const fitted = Math.max(0, Math.min(size, brandBox.y - 12 - y));
    if (fitted >= 40) {
      boxes.push(shape("mark", { x: ctx.width / 2 - fitted / 2, y, w: fitted, h: fitted }, { fill: accent, radius: fitted * 0.28 }));
    }
  }

  return sceneLayout(ctx, `logo-${scene + 1}`, base, boxes, { accent, ink });
}

const LogoScene: React.FC<SceneComponentProps> = ({ layout, content, theme, logo, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const accent = String(layout.meta?.accent ?? theme.accent);
  const ink = String(layout.meta?.ink ?? "#111111");
  const brand = requireText(layout, "brand");
  const kicker = requireText(layout, "kicker");
  const tagline = requireText(layout, "tagline");
  const handle = requireText(layout, "handle");
  const mark = layout.boxes.find((b) => b.kind === "shape" && b.id === "mark");
  const wide = width > height;

  const lineDraw = progress(frame, 2, 26, EASE_IN_OUT);
  const mask = progress(frame, 10, 24, EASE_OUT);
  const markScale = progress(frame, 12, 18, EASE_OUT);

  return (
    <Stage layout={layout}>
      {/* Hairline grid — quiet structure, never decorative noise. */}
      <div style={{ position: "absolute", inset: 0 }}>
        {[-2, -1, 0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: `calc(50% + ${i * height * 0.055}px)`,
              height: 1,
              background: withAlpha(ink, i === 0 ? 0.12 : 0.06),
              transform: `scaleX(${lineDraw})`,
              transformOrigin: "center",
            }}
          />
        ))}
        <div
          style={{
            position: "absolute",
            left: width / 2,
            top: 0,
            bottom: 0,
            width: 1,
            background: withAlpha(ink, 0.06),
            transform: `scaleY(${lineDraw})`,
            transformOrigin: "center",
          }}
        />
      </div>

      <div
        style={{
          position: "absolute",
          width: "60%",
          height: "60%",
          left: "20%",
          top: "20%",
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withAlpha(accent, 0.16)} 0%, ${withAlpha(accent, 0)} 65%)`,
          transform: `translate3d(${drift(frame, 0.25, 20)}px, ${drift(frame, 0.18, 14, 1.4)}px, 0)`,
          opacity: lineDraw,
        }}
      />

      <In delay={6} distance={10}>
        <TextBlock box={kicker} />
      </In>

      {mark ? (
        <div
          style={{
            position: "absolute",
            left: mark.x,
            top: mark.y,
            width: mark.w,
            height: mark.h,
            transform: `scale(${0.6 + markScale * 0.4}) rotate(${(1 - markScale) * -8}deg)`,
            opacity: markScale,
            borderRadius: (mark as { radius?: number }).radius ?? 20,
            background: accent,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: readableOn(accent, "#0F0F12"),
            fontSize: mark.w * 0.44,
            fontWeight: 800,
          }}
        >
          {logo ? <img src={logo} alt="" style={{ width: "70%", height: "70%", objectFit: "contain" }} /> : String(content.brandName ?? "F").slice(0, 1).toUpperCase()}
        </div>
      ) : null}

      <div
        style={{
          position: "absolute",
          left: brand.x,
          top: brand.y,
          width: brand.w,
          height: brand.h,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            clipPath: `inset(0 ${((1 - mask) * 100).toFixed(1)}% 0 0)`,
            transform: `translate3d(${(1 - mask) * -10}px, 0, 0)`,
            whiteSpace: "nowrap",
          }}
        >
          <div
            style={{
              color: brand.color,
              fontSize: brand.fontSize,
              fontWeight: brand.weight,
              letterSpacing: brand.letterSpacing,
              lineHeight: brand.lineHeight,
            }}
          >
            {brand.lines.join(" ")}
          </div>
        </div>
      </div>

      {sceneIndex >= 1 ? (
        <In delay={sceneIndex === 1 ? 22 : 4} distance={14}>
          <TextBlock box={tagline} />
        </In>
      ) : null}

      <In delay={sceneIndex === 2 ? 10 : 26} distance={8}>
        <div style={{ position: "absolute", left: handle.x, top: handle.y, width: handle.w, display: "flex", justifyContent: "center" }}>
          <LogoMark logo={null} fallback={String(content.handle ?? "")} color={handle.color} height={26} weight={600} letterSpacing={0.04} />
        </div>
      </In>

      {wide ? null : (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: height * 0.5 - 40,
            width: 1,
            height: 80,
            background: withAlpha(accent, 0.4),
            transform: "translateX(-50%)",
            opacity: 0,
          }}
        />
      )}
    </Stage>
  );
};

const contentSchema = z
  .object({
    brandName: z.string().min(1).max(48),
    tagline: z.string().min(1).max(110),
    kicker: z.string().min(1).max(30),
    handle: z.string().min(1).max(30),
  })
  .strict();

export const logoReveal: TemplateDefinition = {
  id: "logo-reveal",
  name: "Chiziqli logo ochilishi",
  category: "Logo animatsiya",
  description:
    "Yupqa chiziqlar chizilib, logo shapkasi yon tomondan ochiladi va tagline paydo boʻladi. Yorugʻ fon, minimal va sokin.",
  tags: ["logo", "intro", "minimal", "yorugʻ"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  fps: 30,
  defaultDurationSec: 9.5,
  minDurationSec: 6,
  maxDurationSec: 18,
  scenes: [
    { id: "logo-1", label: "1-sahna — chiziqlar", defaultSec: 3 },
    { id: "logo-2", label: "2-sahna — logo", defaultSec: 2.1 },
    { id: "logo-3", label: "3-sahna — shior", defaultSec: 5.1 },
  ],
  editableFields: [
    { key: "brandName", label: "Brend nomi", type: "text", role: "display", maxLength: 48, required: true },
    { key: "tagline", label: "Shior", type: "text", role: "body", maxLength: 110, required: true },
    { key: "kicker", label: "Yuqori yorliq", type: "text", role: "caption", maxLength: 30, required: true },
    { key: "handle", label: "Havola / manzil", type: "text", role: "caption", maxLength: 30, required: true },
  ],
  schema: contentSchema,
  demoData: {
    brandName: "Nord Studio",
    tagline: "Aniq gʻoyalar, toza ijro. Har bir detal oʻylangan.",
    kicker: "Brend uslubi",
    handle: "nord.studio",
  },
  stressData: {
    brandName: "Oʻzbekiston Studio",
    tagline: "Ўзбекистон, ғалаба — uzoq tagline matni bilan tekshiriladi va sigʻishi shart.",
    kicker: "Identity system 2026",
    handle: "studio.uz/freus",
  },
  thumbnailFrame: 64,
  defaultTheme: { primary: "#F2EFE8", secondary: "#E4DFD4", accent: "#E4572E" },
  estimate: { renderCost: "unmeasured" },
  layout: buildLayout,
  sceneTexts: (content) => [
    [str(content, "kicker"), str(content, "brandName")],
    [str(content, "brandName")],
    [str(content, "tagline"), str(content, "handle")],
  ],
  Scene: LogoScene,
  transition: "fade",
  catalog: {
    categories: ["popular", "logo", "intro-outro"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "inter",
    presets: ["Chiziq chizish", "Niqobli ochilish", "Shior paydo boʻlishi"],
  },
};
