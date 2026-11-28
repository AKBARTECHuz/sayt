import React from "react";
import { z } from "zod";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { enforceContrast, mix, readableOn, withAlpha } from "../color";
import { In, Stage, TextBlock } from "../components";
import {
  bottom,
  makeContext,
  num,
  requireText,
  sceneLayout,
  shape,
  str,
  text,
  textById,
  twoColumns,
} from "../layout";
import { EASE_OUT, drift, progress, springIn } from "../motion";
import type { LayoutBox, LayoutInput, SceneComponentProps, SceneLayout, TemplateDefinition } from "../types";

function buildLayout(input: LayoutInput): SceneLayout {
  const ctx = makeContext(input, `event-${input.sceneIndex + 1}`);
  const base = input.theme.primary;
  const ink = readableOn(base);
  const accent = enforceContrast(input.theme.accent, base);
  const soft = mix(base, ink, 0.58);
  const safe = ctx.safe;
  const scene = input.sceneIndex;
  const wide = ctx.width > ctx.height;
  const name = str(ctx.content, "eventName");
  const date = str(ctx.content, "dateLabel");
  const time = str(ctx.content, "timeLabel");
  const venue = str(ctx.content, "venue");
  const speakers = [str(ctx.content, "speaker1"), str(ctx.content, "speaker2")];
  const cta = str(ctx.content, "cta");
  const days = num(ctx.content, "daysLeft", 0);
  const boxes: LayoutBox[] = [];

  if (scene === 0) {
    if (wide) {
      const [left, right] = twoColumns(safe, 1, 1.1);
      boxes.push(text(ctx, { id: "name", box: { x: left.x, y: left.y + 40, w: left.w, h: 60 }, text: name, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
      boxes.push(text(ctx, { id: "date", box: { x: left.x, y: left.y + 140, w: left.w, h: left.h * 0.6 }, text: date, role: "display", color: ink, bg: base, verticalAlign: "center", maxLines: 3 }));
      boxes.push(text(ctx, { id: "venue", box: bottom(right, 60), text: venue, role: "body", color: soft, bg: base, align: "right", maxLines: 2 }));
      boxes.push(text(ctx, { id: "time", box: { x: right.x, y: right.y + 170, w: right.w, h: 190 }, text: time, role: "heading", color: accent, bg: base, align: "right", maxLines: 2 }));
      boxes.push(text(ctx, { id: "hint", box: { x: right.x, y: right.y + 60, w: right.w, h: 44 }, text: "sana va vaqt", role: "caption", uppercase: true, color: soft, bg: base, align: "right" }));
    } else {
      boxes.push(text(ctx, { id: "name", box: { x: safe.x, y: safe.y, w: safe.w, h: 46 }, text: name, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
      boxes.push(text(ctx, { id: "date", box: { x: safe.x, y: safe.y + safe.h * 0.14, w: safe.w, h: safe.h * 0.4 }, text: date, role: "display", color: ink, bg: base, verticalAlign: "center", maxLines: 4 }));
      boxes.push(text(ctx, { id: "time", box: { x: safe.x, y: safe.y + safe.h * 0.58, w: safe.w, h: 90 }, text: time, role: "heading", color: accent, bg: base, maxLines: 1 }));
      boxes.push(text(ctx, { id: "venue", box: { x: safe.x, y: safe.y + safe.h * 0.68, w: safe.w * 0.9, h: 110 }, text: venue, role: "body", color: soft, bg: base, maxLines: 2 }));
    }
  } else if (scene === 1) {
    boxes.push(text(ctx, { id: "name", box: { x: safe.x, y: safe.y, w: safe.w, h: 44 }, text: name, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
    boxes.push(text(ctx, { id: "venue", box: { x: safe.x, y: safe.y + safe.h * 0.1, w: safe.w * 0.92, h: safe.h * 0.24 }, text: venue, role: "heading", color: ink, bg: base, maxLines: 2 }));
    boxes.push(text(ctx, { id: "time", box: { x: safe.x, y: safe.y + safe.h * 0.28, w: safe.w, h: 70 }, text: time, role: "body", weight: 600, color: accent, bg: base, maxLines: 1 }));
    if (wide) {
      speakers.forEach((speaker, index) => {
        const [left, right] = twoColumns(safe, 1, 1);
        const col = index === 0 ? left : right;
        const y = safe.y + safe.h * 0.52;
        boxes.push(text(ctx, { id: `speaker${index + 1}`, box: { x: col.x, y, w: col.w * 0.9, h: 300 }, text: speaker, role: "heading", color: ink, bg: base, maxLines: 3 }));
        boxes.push(text(ctx, { id: `speakerTag${index + 1}`, box: { x: col.x, y: y - 54, w: col.w, h: 40 }, text: `maʼruzachi ${index + 1}`, role: "caption", color: soft, bg: base }));
      });
    } else {
      speakers.forEach((speaker, index) => {
        const y = safe.y + safe.h * (0.46 + index * 0.2);
        boxes.push(text(ctx, { id: `speaker${index + 1}`, box: { x: safe.x, y, w: safe.w * 0.92, h: 170 }, text: speaker, role: "heading", color: ink, bg: base, maxLines: 2 }));
        boxes.push(text(ctx, { id: `speakerTag${index + 1}`, box: { x: safe.x, y: y - 44, w: safe.w, h: 36 }, text: `maʼruzachi ${index + 1}`, role: "caption", color: soft, bg: base }));
      });
    }
  } else {
    boxes.push(text(ctx, { id: "name", box: { x: safe.x, y: safe.y, w: safe.w, h: 44 }, text: name, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
    boxes.push(text(ctx, { id: "daysLabel", box: { x: safe.x, y: safe.y + safe.h * 0.12, w: safe.w, h: 44 }, text: "roʻyxatdan oʻtishga qoldi", role: "caption", uppercase: true, color: soft, bg: base }));
    boxes.push(text(ctx, { id: "days", box: { x: safe.x, y: safe.y + safe.h * 0.18, w: safe.w, h: safe.h * 0.26 }, text: String(days), role: "display", color: ink, bg: base, maxFontSize: 340, verticalAlign: "center" }));
    boxes.push(text(ctx, { id: "daysUnit", box: { x: safe.x, y: safe.y + safe.h * 0.46, w: safe.w, h: 60 }, text: "kun", role: "heading", color: accent, bg: base }));
    boxes.push(text(ctx, { id: "cta", box: { x: safe.x, y: safe.y + safe.h * 0.64, w: wide ? safe.w * 0.5 : safe.w, h: 104 }, text: cta, role: "body", weight: 700, color: base, bg: accent, align: "center", maxFontSize: 58 }));
    boxes.push(text(ctx, { id: "venue", box: bottom(safe, 44), text: venue, role: "caption", color: soft, bg: base, maxLines: 1 }));
  }

  const ctaBox = boxes.find((b) => b.id === "cta");
  if (ctaBox) boxes.push(shape("ctaPlate", { x: ctaBox.x, y: ctaBox.y, w: ctaBox.w, h: ctaBox.h }, { fill: accent, radius: 999 }));

  return sceneLayout(ctx, `event-${scene + 1}`, base, boxes, { accent, ink });
}

const EventScene: React.FC<SceneComponentProps> = ({ layout, content, theme, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const accent = String(layout.meta?.accent ?? theme.accent);
  const ink = String(layout.meta?.ink ?? "#FFFFFF");
  const appear = springIn(frame, fps, { delay: 4, durationInFrames: 24 });
  const days = Number(content.daysLeft ?? 0);
  const countdown = Math.max(0, Math.round(interpolate(frame, [6, 40], [days, days], { extrapolateRight: "clamp" })));

  return (
    <Stage layout={layout}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(145deg, ${withAlpha(theme.secondary, 0.95)} 0%, ${withAlpha(theme.primary, 0)} 62%)`,
        }}
      />
      {/* Concentric rings — the venue signal. */}
      <div
        style={{
          position: "absolute",
          left: width * 0.5,
          top: height * 0.42,
          width: 1,
          height: 1,
        }}
      >
        {[0.28, 0.42, 0.56, 0.7].map((scale, index) => (
          <div
            key={index}
            style={{
              position: "absolute",
              left: -width * scale,
              top: -width * scale,
              width: width * scale * 2,
              height: width * scale * 2,
              borderRadius: "50%",
              border: `1px solid ${withAlpha(accent, 0.12 - index * 0.02)}`,
              transform: `scale(${0.9 + appear * 0.1 + drift(frame, 0.1, 0.01, index)})`,
            }}
          />
        ))}
      </div>

      {["name", "time", "venue", "hint", "daysLabel", "daysUnit"].map((id) => {
        const box = textById(layout, id);
        return box ? (
          <In key={id} delay={id === "name" ? 0 : 8} distance={14}>
            <TextBlock box={box} />
          </In>
        ) : null;
      })}

      {sceneIndex === 0 ? (
        <In delay={6} distance={26}>
          <TextBlock box={requireText(layout, "date")} />
        </In>
      ) : null}

      {sceneIndex === 1
        ? [1, 2].map((index) => {
            const speaker = textById(layout, `speaker${index}`);
            const tag = textById(layout, `speakerTag${index}`);
            if (!speaker) return null;
            return (
              <In key={index} delay={6 + index * 6} distance={22}>
                <div style={{ position: "absolute", inset: 0 }}>
                  <div
                    style={{
                      position: "absolute",
                      left: speaker.x - 26,
                      top: speaker.y - 10,
                      width: 4,
                      height: speaker.h * progress(frame, 8 + index * 6, 22),
                      borderRadius: 99,
                      background: accent,
                    }}
                  />
                  {tag ? <TextBlock box={tag} /> : null}
                  <TextBlock box={speaker} />
                </div>
              </In>
            );
          })
        : null}

      {sceneIndex === 2
        ? (() => {
            const daysBox = requireText(layout, "days");
            const cta = textById(layout, "cta");
            const plate = layout.boxes.find((b) => b.kind === "shape" && b.id === "ctaPlate");
            return (
              <>
                <div
                  style={{
                    position: "absolute",
                    left: daysBox.x,
                    top: daysBox.y,
                    width: daysBox.w,
                    height: daysBox.h,
                    display: "flex",
                    alignItems: "center",
                    color: daysBox.color,
                    fontSize: daysBox.fontSize,
                    lineHeight: daysBox.lineHeight,
                    fontWeight: daysBox.weight,
                    letterSpacing: daysBox.letterSpacing,
                    opacity: Math.min(1, appear * 1.4),
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {countdown}
                </div>
                {cta && plate ? (
                  <In delay={12} distance={16}>
                    <div style={{ position: "absolute", inset: 0 }}>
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
                      <TextBlock box={cta} />
                    </div>
                  </In>
                ) : null}
              </>
            );
          })()
        : null}

      <div
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          bottom: 0,
          width: 10,
          background: withAlpha(ink, 0.06),
        }}
      >
        <div style={{ width: "100%", height: `${((sceneIndex + 1) / 3) * 100}%`, background: accent }} />
      </div>
    </Stage>
  );
};

const contentSchema = z
  .object({
    eventName: z.string().min(1).max(30),
    dateLabel: z.string().min(1).max(48),
    timeLabel: z.string().min(1).max(64),
    venue: z.string().min(1).max(110),
    speaker1: z.string().min(1).max(64),
    speaker2: z.string().min(1).max(64),
    cta: z.string().min(1).max(110),
    daysLeft: z.number().min(0).max(365),
  })
  .strict();

export const eventAnnounce: TemplateDefinition = {
  id: "event-announce",
  name: "Tadbir eʼloni",
  category: "Tadbir",
  description:
    "Sana, joy va maʼruzachilar ketma-ket ochiladi, oxirida kunlar sanogʻi va roʻyxatdan oʻtish chaqiruvi. Konferensiya va uchrashuvlar uchun.",
  tags: ["tadbir", "konferensiya", "countdown", "sana"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  fps: 30,
  defaultDurationSec: 10.9,
  minDurationSec: 6,
  maxDurationSec: 24,
  scenes: [
    { id: "event-1", label: "1-sahna — sana", defaultSec: 3 },
    { id: "event-2", label: "2-sahna — joy va maʼruzachilar", defaultSec: 4.5 },
    { id: "event-3", label: "3-sahna — sanoq", defaultSec: 4.2 },
  ],
  editableFields: [
    { key: "eventName", label: "Tadbir nomi", type: "text", role: "caption", maxLength: 30, required: true },
    { key: "dateLabel", label: "Sana", type: "text", role: "display", maxLength: 48, required: true, hint: "Masalan: 14-noyabr" },
    { key: "timeLabel", label: "Vaqt", type: "text", role: "heading", maxLength: 64, required: true },
    { key: "venue", label: "Joy", type: "text", role: "body", maxLength: 110, required: true },
    { key: "speaker1", label: "1-maʼruzachi", type: "text", role: "heading", maxLength: 64, required: true },
    { key: "speaker2", label: "2-maʼruzachi", type: "text", role: "heading", maxLength: 64, required: true },
    { key: "cta", label: "Chaqiruv", type: "text", role: "body", maxLength: 110, required: true },
    { key: "daysLeft", label: "Qolgan kun", type: "number", min: 0, max: 365, step: 1, required: true },
  ],
  schema: contentSchema,
  demoData: {
    eventName: "FREUS Motion Sammiti",
    dateLabel: "14-noyabr",
    timeLabel: "10:00 — 18:00",
    venue: "Toshkent, IT Park — 4-bino, konferens-zal",
    speaker1: "Dilnoza Karimova",
    speaker2: "Rustam Yoʻldoshev",
    cta: "Roʻyxatdan oʻtish",
    daysLeft: 12,
  },
  stressData: {
    eventName: "Motion Design Konferensiyasi",
    dateLabel: "2026-yil 14–16-noyabr",
    timeLabel: "09:30 — 19:00 (GMT+5)",
    venue: "Toshkent, IT Park, 4-bino, katta zal",
    speaker1: "Dilnoza Karimova-Abdullayeva",
    speaker2: "Rustam Yoʻldoshev-Mirzayev",
    cta: "Hoziroq roʻyxatdan oʻting",
    daysLeft: 365,
  },
  thumbnailFrame: 52,
  defaultTheme: { primary: "#0B0A1F", secondary: "#1B1540", accent: "#FF7A45" },
  estimate: { renderCost: "unmeasured" },
  layout: buildLayout,
  sceneTexts: (content) => [
    [str(content, "eventName"), str(content, "dateLabel")],
    [str(content, "venue"), str(content, "speaker1"), str(content, "speaker2")],
    [str(content, "cta"), str(content, "venue")],
  ],
  Scene: EventScene,
  transition: "slide-up",
  catalog: {
    categories: ["business", "social"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "unbounded",
    presets: ["Sana bloki", "Kunlar sanogʻi", "Maʼruzachilar roʻyxati"],
  },
};
