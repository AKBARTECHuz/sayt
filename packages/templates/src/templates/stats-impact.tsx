import React from "react";
import { z } from "zod";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { enforceContrast, mix, readableOn, withAlpha } from "../color";
import { In, Stage, TextBlock } from "../components";
import {
  bottom,
  formatStat,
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
import type { Box, LayoutBox, LayoutInput, SceneComponentProps, SceneLayout, TemplateDefinition } from "../types";

const STATS = ["stat1", "stat2", "stat3"] as const;

function buildLayout(input: LayoutInput): SceneLayout {
  const ctx = makeContext(input, `stats-${input.sceneIndex + 1}`);
  const base = input.theme.primary;
  const ink = readableOn(base);
  const accent = enforceContrast(input.theme.accent, base);
  const soft = mix(base, ink, 0.55);
  const safe = ctx.safe;
  const scene = input.sceneIndex;
  const wide = ctx.width > ctx.height;
  const title = str(ctx.content, "title");
  const footnote = str(ctx.content, "footnote");
  const boxes: LayoutBox[] = [];

  if (scene === 0) {
    const hero = `${formatStat(num(ctx.content, "stat1Value", 0))}`;
    if (wide) {
      const [left, right] = twoColumns(safe, 1, 1.2);
      boxes.push(text(ctx, { id: "title", box: { x: left.x, y: left.y, w: left.w, h: 46 }, text: title, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
      boxes.push(text(ctx, { id: "stat1Label", box: { x: left.x, y: left.y + 110, w: left.w * 0.9, h: left.h - 200 }, text: str(ctx.content, "stat1Label"), role: "heading", color: ink, bg: base, verticalAlign: "center", maxLines: 3 }));
      boxes.push(text(ctx, { id: "stat1Value", box: { x: right.x, y: right.y, w: right.w, h: right.h * 0.72 }, text: hero, role: "display", color: accent, bg: base, align: "right", verticalAlign: "center", maxLines: 1, maxFontSize: 360 }));
      boxes.push(text(ctx, { id: "footnote", box: bottom(right, 44), text: footnote, role: "caption", color: soft, bg: base, align: "right" }));
    } else {
      boxes.push(text(ctx, { id: "title", box: { x: safe.x, y: safe.y, w: safe.w, h: 44 }, text: title, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
      boxes.push(text(ctx, { id: "stat1Value", box: { x: safe.x, y: safe.y + safe.h * 0.14, w: safe.w, h: safe.h * 0.3 }, text: hero, role: "display", color: ink, bg: base, verticalAlign: "center", maxLines: 1, maxFontSize: 320 }));
      boxes.push(text(ctx, { id: "stat1Label", box: { x: safe.x, y: safe.y + safe.h * 0.5, w: safe.w * 0.94, h: safe.h * 0.16 }, text: str(ctx.content, "stat1Label"), role: "body", color: soft, bg: base, maxLines: 3 }));
      boxes.push(text(ctx, { id: "footnote", box: bottom(safe, 44), text: footnote, role: "caption", color: soft, bg: base }));
    }
  } else if (scene === 1) {
    boxes.push(text(ctx, { id: "title", box: { x: safe.x, y: safe.y, w: safe.w, h: 44 }, text: title, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
    if (wide) {
      const gap = 44;
      const cellW = (safe.w - gap * 2) / 3;
      STATS.forEach((key, index) => {
        const x = safe.x + index * (cellW + gap);
        const value = `${formatStat(num(ctx.content, `${key}Value`, 0))}`;
        boxes.push(text(ctx, { id: `${key}Value`, box: { x, y: safe.y + 130, w: cellW, h: 170 }, text: value, role: "display", color: ink, bg: base, maxFontSize: 170, maxLines: 1 }));
        boxes.push(text(ctx, { id: `${key}Label`, box: { x, y: safe.y + 320, w: cellW, h: 160 }, text: str(ctx.content, `${key}Label`), role: "body", color: soft, bg: base, maxLines: 3 }));
        boxes.push(shape(`${key}Bar`, { x, y: safe.y + 500, w: cellW, h: 10 }, { fill: withAlpha(accent, 0.85), radius: 99 }));
        boxes.push(shape(`${key}Track`, { x, y: safe.y + 500, w: cellW, h: 10 }, { fill: withAlpha(ink, 0.1), radius: 99 }));
      });
    } else {
      STATS.forEach((key, index) => {
        const y = safe.y + safe.h * (0.14 + index * 0.26);
        const value = `${formatStat(num(ctx.content, `${key}Value`, 0))}`;
        boxes.push(text(ctx, { id: `${key}Value`, box: { x: safe.x, y, w: safe.w, h: 170 }, text: value, role: "display", color: index === 0 ? accent : ink, bg: base, maxFontSize: 190 }));
        boxes.push(text(ctx, { id: `${key}Label`, box: { x: safe.x, y: y + 180, w: safe.w * 0.92, h: 130 }, text: str(ctx.content, `${key}Label`), role: "body", color: soft, bg: base, maxLines: 2 }));
        boxes.push(shape(`${key}Bar`, { x: safe.x, y: y + 296, w: safe.w * 0.86, h: 8 }, { fill: withAlpha(accent, 0.85), radius: 99 }));
        boxes.push(shape(`${key}Track`, { x: safe.x, y: y + 296, w: safe.w * 0.86, h: 8 }, { fill: withAlpha(ink, 0.1), radius: 99 }));
      });
    }
  } else {
    boxes.push(text(ctx, { id: "title", box: { x: safe.x, y: safe.y, w: safe.w, h: 44 }, text: title, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
    if (wide) {
      const [left, right] = twoColumns(safe, 1, 1.2);
      boxes.push(shape("chart", { x: left.x, y: left.y + 90, w: left.w, h: left.h - 160 }, { fill: withAlpha(ink, 0.05), radius: 24 }));
      const first = `${formatStat(num(ctx.content, "stat1Value", 0))}`;
      boxes.push(text(ctx, { id: "bigValue", box: { x: right.x, y: right.y + 70, w: right.w, h: 260 }, text: first, role: "display", color: accent, bg: base, align: "right", verticalAlign: "center", maxLines: 1, maxFontSize: 280 }));
      boxes.push(text(ctx, { id: "stat1Label", box: { x: right.x, y: right.y + 350, w: right.w, h: 140 }, text: str(ctx.content, "stat1Label"), role: "body", color: ink, bg: base, align: "right", maxLines: 3 }));
      boxes.push(text(ctx, { id: "footnote", box: bottom(right, 44), text: footnote, role: "caption", color: soft, bg: base, align: "right" }));
    } else {
      const chart = { x: safe.x, y: safe.y + safe.h * 0.1, w: safe.w, h: safe.h * 0.42 };
      boxes.push(shape("chart", chart, { fill: withAlpha(ink, 0.05), radius: 24 }));
      const first = `${formatStat(num(ctx.content, "stat1Value", 0))}`;
      boxes.push(text(ctx, { id: "bigValue", box: { x: safe.x, y: safe.y + safe.h * 0.56, w: safe.w, h: safe.h * 0.16 }, text: first, role: "display", color: accent, bg: base, maxLines: 1, maxFontSize: 230 }));
      boxes.push(text(ctx, { id: "stat1Label", box: { x: safe.x, y: safe.y + safe.h * 0.74, w: safe.w * 0.9, h: 100 }, text: str(ctx.content, "stat1Label"), role: "body", color: ink, bg: base, maxLines: 2 }));
      boxes.push(text(ctx, { id: "footnote", box: bottom(safe, 40), text: footnote, role: "caption", color: soft, bg: base }));
    }
  }

  return sceneLayout(ctx, `stats-${scene + 1}`, base, boxes, { accent, ink });
}

const CountUp: React.FC<{
  box: ReturnType<typeof requireText>;
  value: number;
  frame: number;
  fps: number;
  delay?: number;
}> = ({ box, value, frame, fps, delay = 4 }) => {
  const target = Math.round(interpolate(frame - delay, [0, 42], [0, value], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE_OUT }));
  const enter = springIn(frame, fps, { delay, durationInFrames: 22 });
  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        display: "flex",
        alignItems: "center",
        justifyContent: box.align === "center" ? "center" : box.align === "right" ? "flex-end" : "flex-start",
        color: box.color,
        fontSize: box.fontSize,
        lineHeight: box.lineHeight,
        fontWeight: box.weight,
        letterSpacing: box.letterSpacing,
        opacity: Math.min(1, enter * 1.4),
        transform: `translate3d(0, ${(1 - enter) * 24}px, 0)`,
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
      }}
    >
      {formatStat(target)}
    </div>
  );
};

const Bars: React.FC<{ box: Box; value: number; frame: number; color: string }> = ({ box, value, frame, color }) => (
  <div
    style={{
      position: "absolute",
      left: box.x,
      top: box.y,
      width: box.w,
      height: box.h,
      display: "flex",
      alignItems: "flex-end",
      gap: box.w * 0.03,
    }}
  >
    {[0.42, 0.58, 0.5, 0.72, 0.66, 0.86, 1].map((ratio, index) => {
      const grow = progress(frame, 8 + index * 3, 20, EASE_OUT);
      const height = box.h * ratio * ((value % 10) / 10 + 0.62) * grow;
      return (
        <div
          key={index}
          style={{
            flex: 1,
            height: `${Math.max(2, height)}px`,
            borderRadius: box.h * 0.02,
            background: index === 6 ? color : withAlpha(color, 0.32),
          }}
        />
      );
    })}
  </div>
);

const StatsScene: React.FC<SceneComponentProps> = ({ layout, content, theme, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const accent = String(layout.meta?.accent ?? theme.accent);
  const ink = String(layout.meta?.ink ?? "#FFFFFF");
  const chart = layout.boxes.find((b) => b.kind === "shape" && b.id === "chart");

  return (
    <Stage layout={layout}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(200deg, ${withAlpha(theme.secondary, 0.85)} 0%, ${withAlpha(theme.primary, 0)} 55%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: "80%",
          height: "60%",
          right: "-20%",
          top: "10%",
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withAlpha(accent, 0.16)} 0%, ${withAlpha(accent, 0)} 70%)`,
          transform: `translate3d(${drift(frame, 0.18, 30)}px, 0, 0)`,
        }}
      />
      {(() => {
        const title = textById(layout, "title");
        return title ? (
          <In delay={0} distance={10}>
            <TextBlock box={title} />
          </In>
        ) : null;
      })()}

      {sceneIndex === 0 ? (
        <>
          <CountUp box={requireText(layout, "stat1Value")} value={Number(content.stat1Value ?? 0)} frame={frame} fps={fps} />
          <In delay={14} distance={18}>
            <TextBlock box={requireText(layout, "stat1Label")} />
          </In>
          <In delay={20} distance={10}>
            <TextBlock box={requireText(layout, "footnote")} />
          </In>
        </>
      ) : null}

      {sceneIndex === 1 ? (
        <>
          {STATS.map((key, index) => {
            const valueBox = textById(layout, `${key}Value`);
            const label = textById(layout, `${key}Label`);
            const bar = layout.boxes.find((b) => b.kind === "shape" && b.id === `${key}Bar`);
            const track = layout.boxes.find((b) => b.kind === "shape" && b.id === `${key}Track`);
            if (!valueBox || !label || !bar) return null;
            const grow = progress(frame, 12 + index * 6, 26, EASE_OUT);
            return (
              <div key={key}>
                <CountUp box={valueBox} value={Number(content[`${key}Value`] ?? 0)} frame={frame} fps={fps} delay={4 + index * 5} />
                <In delay={10 + index * 5} distance={14}>
                  <TextBlock box={label} />
                </In>
                {track ? (
                  <div
                    style={{
                      position: "absolute",
                      left: track.x,
                      top: track.y,
                      width: track.w,
                      height: track.h,
                      borderRadius: 99,
                      background: withAlpha(ink, 0.1),
                    }}
                  />
                ) : null}
                <div
                  style={{
                    position: "absolute",
                    left: bar.x,
                    top: bar.y,
                    width: bar.w * grow,
                    height: bar.h,
                    borderRadius: 99,
                    background: accent,
                  }}
                />
              </div>
            );
          })}
        </>
      ) : null}

      {sceneIndex === 2 && chart ? (
        <>
          <div
            style={{
              position: "absolute",
              left: chart.x,
              top: chart.y,
              width: chart.w,
              height: chart.h,
              borderRadius: 24,
              background: withAlpha(ink, 0.05),
              padding: chart.w * 0.04,
              boxSizing: "border-box",
            }}
          >
            <Bars box={{ x: chart.x + chart.w * 0.04, y: chart.y + chart.h * 0.18, w: chart.w * 0.92, h: chart.h * 0.68 }} value={Number(content.stat1Value ?? 0)} frame={frame} color={accent} />
          </div>
          <CountUp box={requireText(layout, "bigValue")} value={Number(content.stat1Value ?? 0)} frame={frame} fps={fps} delay={6} />
          <In delay={12} distance={16}>
            <TextBlock box={requireText(layout, "stat1Label")} />
          </In>
          <In delay={18} distance={10}>
            <TextBlock box={requireText(layout, "footnote")} />
          </In>
        </>
      ) : null}

      <div
        style={{
          position: "absolute",
          right: width * 0.03,
          top: height * 0.5,
          width: 4,
          height: height * 0.18,
          borderRadius: 99,
          background: withAlpha(ink, 0.12),
        }}
      >
        <div
          style={{
            width: "100%",
            height: `${((sceneIndex + 1) / 3) * 100}%`,
            borderRadius: 99,
            background: accent,
          }}
        />
      </div>
    </Stage>
  );
};

const contentSchema = z
  .object({
    title: z.string().min(1).max(30),
    stat1Value: z.number().min(0),
    stat1Label: z.string().min(1).max(110),
    stat2Value: z.number().min(0),
    stat2Label: z.string().min(1).max(110),
    stat3Value: z.number().min(0),
    stat3Label: z.string().min(1).max(110),
    footnote: z.string().min(1).max(34),
  })
  .strict();

export const statsImpact: TemplateDefinition = {
  id: "stats-impact",
  name: "Raqamlar va natijalar",
  category: "Korporativ",
  description:
    "Raqamlar noldan sanab chiqadi, progress barlar va ustunli diagramma oʻsadi. Natijalarni bir qarashda koʻrsatadigan sokin, ishonchli ritm.",
  tags: ["statistika", "count-up", "diagramma", "hisobot"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  fps: 30,
  defaultDurationSec: 16.6,
  minDurationSec: 7,
  maxDurationSec: 24,
  scenes: [
    { id: "stats-1", label: "1-sahna — asosiy raqam", defaultSec: 4.8 },
    { id: "stats-2", label: "2-sahna — uch koʻrsatkich", defaultSec: 6.6 },
    { id: "stats-3", label: "3-sahna — diagramma", defaultSec: 6 },
  ],
  editableFields: [
    { key: "title", label: "Sarlavha", type: "text", role: "caption", maxLength: 30, required: true },
    { key: "stat1Value", label: "1-raqam", type: "number", min: 0, step: 1, required: true },
    { key: "stat1Label", label: "1-izoh", type: "text", role: "body", maxLength: 110, required: true },
    { key: "stat2Value", label: "2-raqam", type: "number", min: 0, step: 1, required: true },
    { key: "stat2Label", label: "2-izoh", type: "text", role: "body", maxLength: 110, required: true },
    { key: "stat3Value", label: "3-raqam", type: "number", min: 0, step: 1, required: true },
    { key: "stat3Label", label: "3-izoh", type: "text", role: "body", maxLength: 110, required: true },
    { key: "footnote", label: "Izoh satri", type: "text", role: "caption", maxLength: 34, required: true },
  ],
  schema: contentSchema,
  demoData: {
    title: "2026 natijalari",
    stat1Value: 2400000,
    stat1Label: "Yaratilgan videolar soni",
    stat2Value: 98,
    stat2Label: "Mijozlar qaytish darajasi, foizda",
    stat3Value: 12,
    stat3Label: "Oʻrtacha render vaqti, soniyada",
    footnote: "Manba: FREUS AI ichki statistikasi",
  },
  stressData: {
    title: "Ўзбекистон, ғалаба — yillik natijalar",
    stat1Value: 1234567890,
    stat1Label: "Yaratilgan videolar soni butun dunyo boʻylab",
    stat2Value: 999999,
    stat2Label: "Mijozlar qaytish darajasi va muvaffaqiyatsizliklar tahlili",
    stat3Value: 36000,
    stat3Label: "Oʻrtacha render vaqti, soniyada hisoblangan",
    footnote: "Manba: ichki statistika, 2026-yil",
  },
  thumbnailFrame: 60,
  defaultTheme: { primary: "#0A0B0F", secondary: "#14212A", accent: "#2DD4BF" },
  estimate: { renderCost: "unmeasured" },
  layout: buildLayout,
  sceneTexts: (content) => [
    [str(content, "title"), str(content, "stat1Label")],
    [str(content, "stat1Label"), str(content, "stat2Label"), str(content, "stat3Label")],
    [str(content, "title"), str(content, "stat1Label"), str(content, "footnote")],
  ],
  Scene: StatsScene,
  transition: "wipe",
  catalog: {
    categories: ["business", "popular"],
    tier: "premium",
    version: "1.0.0",
    defaultFontId: "inter",
    presets: ["Raqam sanogʻi", "Oʻsuvchi diagramma", "Jarayon chizigʻi"],
  },
};
