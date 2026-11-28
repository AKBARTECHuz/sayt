import React from "react";
import { z } from "zod";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { enforceContrast, mix, readableOn, withAlpha } from "../color";
import { In, Stage, TextBlock } from "../components";
import {
  bottom,
  makeContext,
  requireText,
  sceneLayout,
  shape,
  str,
  text,
  textById,
  twoColumns,
  usedHeight,
} from "../layout";
import { EASE_OUT, drift, progress, springIn } from "../motion";
import type { LayoutBox, LayoutInput, SceneComponentProps, SceneLayout, TemplateDefinition } from "../types";

function buildLayout(input: LayoutInput): SceneLayout {
  const ctx = makeContext(input, `app-${input.sceneIndex + 1}`);
  const base = input.theme.primary;
  const ink = readableOn(base);
  const accent = enforceContrast(input.theme.accent, base);
  const soft = mix(base, ink, 0.6);
  const safe = ctx.safe;
  const scene = input.sceneIndex;
  const wide = ctx.width > ctx.height;
  const square = ctx.format === "1:1";
  const appName = str(ctx.content, "appName");
  const cta = str(ctx.content, "cta");
  const features = [str(ctx.content, "feature1"), str(ctx.content, "feature2"), str(ctx.content, "feature3")];
  const titleKey = ["screenTitle1", "screenTitle2", "screenTitle3"][scene] ?? "screenTitle1";
  const screenTitle = str(ctx.content, titleKey);
  const boxes: LayoutBox[] = [];

  // Features flow top-to-bottom from the real height of the text above them,
  // so a two-line feature can never run into the next one or into the CTA.
  const flowFeatures = (x: number, w: number, top: number, limit: number, maxLines: number) => {
    const gap = Math.round(ctx.shortSide * 0.024);
    let y = top;
    features.forEach((feature, index) => {
      // Share what is left between the remaining features, so short ones
      // leave room for long ones.
      const remaining = features.length - index;
      const budget = Math.max(0, (limit - y - gap * (remaining - 1)) / remaining);
      const box = text(ctx, { id: `feature${index + 1}`, box: { x, y, w, h: budget }, text: feature, role: "body", weight: index === scene ? 600 : 400, color: index === scene ? ink : soft, bg: base, maxLines });
      const used = Math.ceil(usedHeight(box));
      boxes.push({ ...box, h: Math.max(used, 1) });
      y = box.y + used + gap;
    });
  };
  const eyebrowGap = Math.round(ctx.shortSide * 0.06);

  if (wide) {
    const [left, right] = twoColumns(safe, 1, 1.15);
    const ctaBox = bottom(right, 84);
    boxes.push(text(ctx, { id: "appName", box: { x: right.x, y: right.y, w: right.w, h: 50 }, text: appName, role: "caption", uppercase: true, weight: 700, color: accent, bg: base, maxLines: 2 }));
    const title = text(ctx, { id: "screenTitle", box: { x: right.x, y: right.y + 96, w: right.w, h: 250 }, text: screenTitle, role: "body", weight: 700, color: ink, bg: base, maxFontSize: 92, lineHeight: 1.14, maxLines: 3 });
    boxes.push(title);
    flowFeatures(right.x + 42, right.w - 42, title.y + usedHeight(title) + 40, ctaBox.y - 40, 3);
    boxes.push(text(ctx, { id: "cta", box: ctaBox, text: cta, role: "body", weight: 700, color: base, bg: accent, align: "center", maxFontSize: 44, maxLines: 2 }));
    boxes.push(shape("phone", { x: left.x + left.w * 0.18, y: left.y + left.h * 0.04, w: left.w * 0.64, h: left.h * 0.92 }, { fill: withAlpha(ink, 0.07), radius: 64 }));
  } else {
    // Square and portrait: eyebrow on top, phone below it (never under it).
    const phoneTop = safe.y + eyebrowGap;
    const titleY = safe.y + safe.h * (square ? 0.4 : 0.47);
    const phoneBox = square
      ? { x: safe.x + safe.w * 0.3, y: phoneTop, w: safe.w * 0.4, h: titleY - phoneTop - 32 }
      : { x: safe.x + safe.w * 0.26, y: phoneTop, w: safe.w * 0.48, h: titleY - phoneTop - 40 };
    const ctaBox = bottom(safe, 84);
    boxes.push(shape("phone", phoneBox, { fill: withAlpha(ink, 0.07), radius: square ? 48 : 54 }));
    boxes.push(text(ctx, { id: "appName", box: { x: safe.x, y: safe.y, w: safe.w, h: 44 }, text: appName, role: "caption", uppercase: true, weight: 700, color: accent, bg: base, align: "center", maxLines: 1 }));
    const title = text(ctx, { id: "screenTitle", box: { x: safe.x, y: titleY, w: safe.w, h: square ? 160 : 190 }, text: screenTitle, role: "body", weight: 700, color: ink, bg: base, maxFontSize: 92, lineHeight: 1.14, maxLines: square ? 2 : 3 });
    boxes.push(title);
    flowFeatures(safe.x + 40, safe.w - 40, title.y + usedHeight(title) + 24, ctaBox.y - 24, square ? 3 : 2);
    boxes.push(text(ctx, { id: "cta", box: ctaBox, text: cta, role: "body", weight: 700, color: base, bg: accent, align: "center", maxFontSize: square ? 48 : 44, maxLines: 2 }));
  }

  const ctaBox = boxes.find((b) => b.id === "cta");
  if (ctaBox) boxes.push(shape("ctaPlate", { x: ctaBox.x, y: ctaBox.y, w: ctaBox.w, h: ctaBox.h }, { fill: accent, radius: 999 }));

  return sceneLayout(ctx, `app-${scene + 1}`, base, boxes, { accent, ink });
}

const PhoneScreen: React.FC<{
  box: { x: number; y: number; w: number; h: number };
  accent: string;
  ink: string;
  scene: number;
  frame: number;
  title: string;
}> = ({ box, accent, ink, scene, frame, title }) => {
  const pad = box.w * 0.07;
  const innerW = box.w - pad * 2;
  const appear = progress(frame, 8, 22, EASE_OUT);
  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y + drift(frame, 0.5, 6),
        width: box.w,
        height: box.h,
        borderRadius: box.w * 0.13,
        border: `3px solid ${withAlpha(ink, 0.55)}`,
        background: mix("#000000", accent, 0.06),
        padding: pad,
        overflow: "hidden",
        boxShadow: `0 ${box.w * 0.06}px ${box.w * 0.16}px ${withAlpha("#000000", 0.5)}`,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: box.h * 0.018,
          left: "50%",
          transform: "translateX(-50%)",
          width: box.w * 0.3,
          height: box.h * 0.012,
          borderRadius: 99,
          background: withAlpha(ink, 0.5),
        }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: box.h * 0.04 }}>
        <div style={{ color: withAlpha(ink, 0.9), fontSize: box.w * 0.055, fontWeight: 700 }}>{title}</div>
        <div style={{ width: box.w * 0.09, height: box.w * 0.09, borderRadius: 99, background: withAlpha(accent, 0.9) }} />
      </div>

      {scene === 0 ? (
        <>
          <div style={{ display: "flex", gap: pad * 0.4, marginTop: pad * 0.5 }}>
            {[0, 1].map((i) => (
              <div key={i} style={{ flex: 1, height: box.h * 0.13, borderRadius: box.w * 0.05, background: withAlpha(ink, 0.1), padding: box.w * 0.035 }}>
                <div style={{ height: box.h * 0.012, width: "50%", borderRadius: 99, background: withAlpha(ink, 0.3) }} />
                <div style={{ height: box.h * 0.02, width: "70%", borderRadius: 99, background: withAlpha(i === 0 ? accent : ink, 0.9), marginTop: box.h * 0.02 }} />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: innerW * 0.04, height: box.h * 0.34, marginTop: box.h * 0.04 }}>
            {[0.4, 0.62, 0.5, 0.85, 0.7, 0.95].map((value, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: `${value * Math.min(1, appear * 1.2 + i * 0.05) * 100}%`,
                  borderRadius: box.w * 0.02,
                  background: i === 5 ? accent : withAlpha(ink, 0.22),
                }}
              />
            ))}
          </div>
        </>
      ) : null}

      {scene === 1 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: pad * 0.4, marginTop: pad * 0.5 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: pad * 0.4,
                opacity: Math.min(1, appear * 1.5 - i * 0.12),
                transform: `translateY(${(1 - Math.min(1, appear * 1.5 - i * 0.12)) * 12}px)`,
              }}
            >
              <div style={{ width: box.w * 0.1, height: box.w * 0.1, borderRadius: 99, background: withAlpha(i === 1 ? accent : ink, 0.35) }} />
              <div style={{ flex: 1 }}>
                <div style={{ height: box.h * 0.012, width: `${70 - i * 6}%`, borderRadius: 99, background: withAlpha(ink, 0.55) }} />
                <div style={{ height: box.h * 0.01, width: `${45 + i * 5}%`, borderRadius: 99, background: withAlpha(ink, 0.25), marginTop: box.h * 0.012 }} />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {scene === 2 ? (
        <>
          <div style={{ marginTop: pad * 0.6, color: accent, fontSize: box.w * 0.16, fontWeight: 800, letterSpacing: "-0.03em" }}>
            +38%
          </div>
          <div style={{ color: withAlpha(ink, 0.6), fontSize: box.w * 0.045, marginTop: box.w * 0.01 }}>oylik oʻsish</div>
          <div style={{ height: box.h * 0.16, borderRadius: box.w * 0.04, background: withAlpha(ink, 0.08), marginTop: pad * 0.6, position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${60 * appear}%`, background: withAlpha(accent, 0.85) }} />
          </div>
          <div style={{ marginTop: pad * 0.6, height: box.h * 0.09, borderRadius: 999, background: accent }} />
        </>
      ) : null}
    </div>
  );
};

const AppScene: React.FC<SceneComponentProps> = ({ layout, content, theme, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = String(layout.meta?.accent ?? theme.accent);
  const ink = String(layout.meta?.ink ?? "#FFFFFF");
  const phone = layout.boxes.find((b) => b.kind === "shape" && b.id === "phone");
  const title = requireText(layout, "screenTitle");
  const enter = springIn(frame, fps, { delay: 4, durationInFrames: 24 });
  const sceneTitles = [str(content, "screenTitle1"), str(content, "screenTitle2"), str(content, "screenTitle3")];

  return (
    <Stage layout={layout}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(160deg, ${withAlpha(theme.secondary, 0.9)} 0%, ${withAlpha(theme.primary, 0)} 60%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: "70%",
          height: "70%",
          left: "-10%",
          top: "20%",
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withAlpha(accent, 0.18)} 0%, ${withAlpha(accent, 0)} 70%)`,
          transform: `translate3d(${drift(frame, 0.2, 60)}px, ${drift(frame, 0.16, 30, 1)}px, 0)`,
        }}
      />
      {phone ? (
        <div style={{ opacity: Math.min(1, enter * 1.4) }}>
          <PhoneScreen
            box={phone}
            accent={accent}
            ink={ink}
            scene={sceneIndex}
            frame={frame}
            title={sceneTitles[sceneIndex] ?? ""}
          />
        </div>
      ) : null}
      <TextBlock box={title} />
      {["appName"].map((id) => {
        const box = textById(layout, id);
        return box ? (
          <In key={id} delay={0} distance={12}>
            <TextBlock box={box} />
          </In>
        ) : null;
      })}
      {[1, 2, 3].map((index) => {
        const feature = textById(layout, `feature${index}`);
        if (!feature) return null;
        return (
          <In key={index} delay={8 + index * 3} distance={18}>
            <div style={{ position: "absolute", inset: 0 }}>
              <div
                style={{
                  position: "absolute",
                  left: feature.x - 40,
                  top: feature.y + (feature.fontSize * feature.lineHeight) / 2 - 5,
                  width: 20,
                  height: 10,
                  borderRadius: 99,
                  background: index === sceneIndex + 1 ? accent : withAlpha(ink, 0.22),
                }}
              />
              <TextBlock box={feature} />
            </div>
          </In>
        );
      })}
      {(() => {
        const cta = textById(layout, "cta");
        const plate = layout.boxes.find((b) => b.kind === "shape" && b.id === "ctaPlate");
        if (!cta) return null;
        return (
          <In delay={14} distance={16}>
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
    </Stage>
  );
};

const contentSchema = z
  .object({
    appName: z.string().min(1).max(30),
    screenTitle1: z.string().min(1).max(64),
    screenTitle2: z.string().min(1).max(64),
    screenTitle3: z.string().min(1).max(64),
    feature1: z.string().min(1).max(110),
    feature2: z.string().min(1).max(110),
    feature3: z.string().min(1).max(110),
    cta: z.string().min(1).max(110),
  })
  .strict();

export const appShowcase: TemplateDefinition = {
  id: "app-showcase",
  name: "Ilova namoyishi",
  category: "Mahsulot",
  description:
    "Kod bilan chizilgan neytral telefon ramkasi ichida ekranlar almashadi, yonida faol xususiyat taʼkidlanadi. Dashboard, roʻyxat va oʻsish ekranlari.",
  tags: ["ilova", "telefon", "screens", "saas"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  fps: 30,
  defaultDurationSec: 12.7,
  minDurationSec: 6,
  maxDurationSec: 24,
  scenes: [
    { id: "app-1", label: "1-sahna — boshqaruv paneli", defaultSec: 3.9 },
    { id: "app-2", label: "2-sahna — roʻyxat", defaultSec: 5.1 },
    { id: "app-3", label: "3-sahna — natija", defaultSec: 4.5 },
  ],
  editableFields: [
    { key: "appName", label: "Ilova nomi", type: "text", role: "caption", maxLength: 30, required: true },
    { key: "screenTitle1", label: "1-ekran sarlavhasi", type: "text", role: "heading", maxLength: 64, required: true },
    { key: "screenTitle2", label: "2-ekran sarlavhasi", type: "text", role: "heading", maxLength: 64, required: true },
    { key: "screenTitle3", label: "3-ekran sarlavhasi", type: "text", role: "heading", maxLength: 64, required: true },
    { key: "feature1", label: "1-xususiyat", type: "text", role: "body", maxLength: 110, required: true },
    { key: "feature2", label: "2-xususiyat", type: "text", role: "body", maxLength: 110, required: true },
    { key: "feature3", label: "3-xususiyat", type: "text", role: "body", maxLength: 110, required: true },
    { key: "cta", label: "Chaqiruv", type: "text", role: "body", maxLength: 110, required: true },
  ],
  schema: contentSchema,
  demoData: {
    appName: "FREUS Analytics",
    screenTitle1: "Bugungi koʻrsatkich",
    screenTitle2: "Mijozlar oqimi",
    screenTitle3: "Oylik oʻsish",
    feature1: "Real vaqtda koʻrsatkichlar, kechikishsiz",
    feature2: "Mijozlar tarixi va segmentlar bir joyda",
    feature3: "Avtomatik hisobot har dushanba",
    cta: "Bepul sinab koʻrish",
  },
  stressData: {
    appName: "FREUS Analytics Platform",
    screenTitle1: "Oʻzbekiston bozoridagi koʻrsatkichlar",
    screenTitle2: "Ўзбекистон, ғалаба — mijozlar oqimi",
    screenTitle3: "Eng uzun soʻz: muvaffaqiyatsizliklar",
    feature1: "Real vaqtda koʻrsatkichlar, kechikishsiz ishlaydi",
    feature2: "Mijozlar tarixi va segmentlar bir joyda saqlanadi",
    feature3: "Avtomatik hisobot har dushanba ertalab yuboriladi",
    cta: "Hoziroq bepul sinab koʻring",
  },
  thumbnailFrame: 44,
  defaultTheme: { primary: "#0C0F14", secondary: "#16223A", accent: "#5B8CFF" },
  estimate: { renderCost: "unmeasured" },
  layout: buildLayout,
  sceneTexts: (content) => [
    [str(content, "screenTitle1"), str(content, "feature1")],
    [str(content, "screenTitle2"), str(content, "feature2")],
    [str(content, "screenTitle3"), str(content, "feature3")],
  ],
  Scene: AppScene,
  transition: "slide-left",
  catalog: {
    categories: ["product", "tech", "business"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "inter",
    presets: ["Telefon ramkasi", "Ekran almashinuvi", "Imkoniyatlar roʻyxati"],
  },
};
