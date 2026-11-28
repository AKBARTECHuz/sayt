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
  str,
  text,
  textById,
  twoColumns,
} from "../layout";
import { drift, progress } from "../motion";
import type { LayoutBox, LayoutInput, SceneComponentProps, SceneLayout, TemplateDefinition } from "../types";

function buildLayout(input: LayoutInput): SceneLayout {
  const ctx = makeContext(input, `corporate-${input.sceneIndex + 1}`);
  const base = input.theme.primary;
  const ink = readableOn(base);
  const accent = enforceContrast(input.theme.accent, base);
  const soft = mix(base, ink, 0.55);
  const safe = ctx.safe;
  const scene = input.sceneIndex;
  const wide = ctx.width > ctx.height;
  const company = str(ctx.content, "companyName");
  const missionTitle = str(ctx.content, "missionTitle");
  const missionText = str(ctx.content, "missionText");
  const values = [str(ctx.content, "value1"), str(ctx.content, "value2"), str(ctx.content, "value3")];
  const url = str(ctx.content, "url");
  const boxes: LayoutBox[] = [];

  if (scene === 0) {
    if (wide) {
      const [left, right] = twoColumns(safe, 1, 0.9);
      boxes.push(text(ctx, { id: "company", box: { x: left.x, y: left.y, w: left.w, h: 46 }, text: company, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
      boxes.push(text(ctx, { id: "missionTitle", box: { x: left.x, y: left.y + 120, w: left.w * 0.94, h: left.h - 140 }, text: missionTitle, role: "heading", color: ink, bg: base, verticalAlign: "center", maxLines: 4 }));
      boxes.push(text(ctx, { id: "missionText", box: { x: right.x, y: right.y + left.h * 0.18, w: right.w * 0.92, h: left.h * 0.5 }, text: missionText, role: "body", weight: 400, color: soft, bg: base, verticalAlign: "center", maxLines: 6 }));
    } else {
      boxes.push(text(ctx, { id: "company", box: { x: safe.x, y: safe.y, w: safe.w, h: 44 }, text: company, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
      boxes.push(text(ctx, { id: "missionTitle", box: { x: safe.x, y: safe.y + safe.h * 0.12, w: safe.w, h: safe.h * 0.26 }, text: missionTitle, role: "heading", color: ink, bg: base, verticalAlign: "center", maxLines: 3 }));
      boxes.push(text(ctx, { id: "missionText", box: { x: safe.x, y: safe.y + safe.h * 0.42, w: safe.w * 0.94, h: safe.h * 0.28 }, text: missionText, role: "body", color: soft, bg: base, maxLines: 8 }));
      boxes.push(text(ctx, { id: "url", box: bottom(safe, 40), text: url, role: "caption", color: soft, bg: base }));
    }
  } else if (scene === 1) {
    boxes.push(text(ctx, { id: "company", box: { x: safe.x, y: safe.y, w: safe.w, h: 44 }, text: company, role: "caption", uppercase: true, weight: 700, color: accent, bg: base }));
    if (wide) {
      const cellW = (safe.w - 80) / 3;
      values.forEach((value, index) => {
        const x = safe.x + index * (cellW + 40);
        boxes.push(text(ctx, { id: `valueNum${index + 1}`, box: { x, y: safe.y + 150, w: cellW, h: 40 }, text: `0${index + 1}`, role: "caption", weight: 700, color: accent, bg: base }));
        boxes.push(text(ctx, { id: `value${index + 1}`, box: { x, y: safe.y + 210, w: cellW, h: safe.h * 0.42 }, text: value, role: "body", weight: 500, color: ink, bg: base, maxLines: 4 }));
      });
    } else {
      values.forEach((value, index) => {
        const y = safe.y + safe.h * (0.14 + index * 0.22);
        boxes.push(text(ctx, { id: `valueNum${index + 1}`, box: { x: safe.x, y, w: 70, h: 36 }, text: `0${index + 1}`, role: "caption", weight: 700, color: accent, bg: base }));
        boxes.push(text(ctx, { id: `value${index + 1}`, box: { x: safe.x + 90, y, w: safe.w - 90, h: safe.h * 0.17 }, text: value, role: "body", weight: 500, color: ink, bg: base, maxLines: 3 }));
      });
    }
  } else {
    boxes.push(text(ctx, { id: "company", box: { x: safe.x, y: safe.y + safe.h * 0.22, w: safe.w, h: safe.h * 0.24 }, text: company, role: "display", color: ink, bg: base, verticalAlign: "center", maxLines: 2 }));
    boxes.push(text(ctx, { id: "missionTitle", box: { x: safe.x, y: safe.y + safe.h * 0.5, w: safe.w * 0.9, h: safe.h * 0.14 }, text: missionTitle, role: "body", color: soft, bg: base, maxLines: 2 }));
    boxes.push(text(ctx, { id: "url", box: bottom(safe, 52), text: url, role: "caption", weight: 600, color: accent, bg: base }));
  }

  return sceneLayout(ctx, `corporate-${scene + 1}`, base, boxes, { accent, ink });
};

const CorporateScene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex }) => {
  const frame = useCurrentFrame();
  const ink = String(layout.meta?.ink ?? "#111111");
  const accent = String(layout.meta?.accent ?? theme.accent);
  const company = requireText(layout, "company");
  const slide = progress(frame, 2, 26);

  return (
    <Stage layout={layout}>
      {/* Editorial grid: hairlines that fade in calmly. */}
      <div style={{ position: "absolute", inset: 0, opacity: 0.5 }}>
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: `${(i + 1) * 14.28}%`,
              height: 1,
              background: withAlpha(ink, 0.07),
              transform: `scaleX(${progress(frame, i * 2, 24)})`,
              transformOrigin: "left",
            }}
          />
        ))}
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${18 + drift(frame, 0.05, 8)}%`,
            width: 1,
            background: withAlpha(accent, 0.25),
            transform: `scaleY(${slide})`,
            transformOrigin: "top",
          }}
        />
      </div>

      <In delay={0} distance={10}>
        <TextBlock box={company} />
      </In>

      {sceneIndex === 0 ? (
        <>
          <In delay={5} distance={26}>
            <TextBlock box={requireText(layout, "missionTitle")} />
          </In>
          <In delay={12} distance={18}>
            <TextBlock box={requireText(layout, "missionText")} />
          </In>
        </>
      ) : null}

      {sceneIndex === 1 ? (
        <>
          {[1, 2, 3].map((index) => {
            const value = textById(layout, `value${index}`);
            const num = textById(layout, `valueNum${index}`);
            if (!value) return null;
            return (
              <In key={index} delay={4 + index * 5} distance={22}>
                <div style={{ position: "absolute", inset: 0 }}>
                  {num ? <TextBlock box={num} /> : null}
                  <TextBlock box={value} />
                  <div
                    style={{
                      position: "absolute",
                      left: value.x,
                      top: value.y - 26,
                      width: value.w * 0.24,
                      height: 3,
                      background: accent,
                      transform: `scaleX(${progress(frame, 8 + index * 5, 20)})`,
                      transformOrigin: "left",
                    }}
                  />
                </div>
              </In>
            );
          })}
        </>
      ) : null}

      {sceneIndex === 2 ? (
        <>
          <In delay={6} distance={16}>
            <TextBlock box={requireText(layout, "missionTitle")} />
          </In>
          <In delay={12} distance={10}>
            <TextBlock box={requireText(layout, "url")} />
          </In>
        </>
      ) : null}
    </Stage>
  );
};

const contentSchema = z
  .object({
    companyName: z.string().min(1).max(30),
    missionTitle: z.string().min(1).max(64),
    missionText: z.string().min(1).max(140),
    value1: z.string().min(1).max(110),
    value2: z.string().min(1).max(110),
    value3: z.string().min(1).max(110),
    url: z.string().min(1).max(30),
  })
  .strict();

export const corporateClean: TemplateDefinition = {
  id: "corporate-clean",
  name: "Minimal korporativ",
  category: "Korporativ",
  description:
    "Split joylashuv, missiya matni va uchta qadriyat. Nozik grid chiziqlar, sokin va ishonchli harakat — investor va hamkorlar uchun.",
  tags: ["korporativ", "missiya", "qadriyatlar", "yorugʻ"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  fps: 30,
  defaultDurationSec: 22.7,
  minDurationSec: 8,
  maxDurationSec: 26,
  scenes: [
    { id: "corporate-1", label: "1-sahna — missiya", defaultSec: 10.8 },
    { id: "corporate-2", label: "2-sahna — qadriyatlar", defaultSec: 9.9 },
    { id: "corporate-3", label: "3-sahna — imzo", defaultSec: 2.7 },
  ],
  editableFields: [
    { key: "companyName", label: "Kompaniya", type: "text", role: "caption", maxLength: 30, required: true },
    { key: "missionTitle", label: "Missiya sarlavhasi", type: "text", role: "heading", maxLength: 64, required: true },
    { key: "missionText", label: "Missiya matni", type: "text", role: "body", maxLength: 140, multiline: true, required: true },
    { key: "value1", label: "1-qadriyat", type: "text", role: "body", maxLength: 110, required: true },
    { key: "value2", label: "2-qadriyat", type: "text", role: "body", maxLength: 110, required: true },
    { key: "value3", label: "3-qadriyat", type: "text", role: "body", maxLength: 110, required: true },
    { key: "url", label: "Havola", type: "text", role: "caption", maxLength: 30, required: true },
  ],
  schema: contentSchema,
  demoData: {
    companyName: "Meridian Group",
    missionTitle: "Har bir qaror uzoq muddatli qiymat yaratadi",
    missionText:
      "Biz investorlar va hamkorlar uchun shaffof, barqaror va oʻlchanadigan natijalar yaratamiz. Har bir loyiha aniq javobgarlik bilan boshlanadi.",
    value1: "Shaffoflik — har bir raqam ochiq va tekshiriladi",
    value2: "Barqarorlik — uzoq muddatli qarorlar ustuvor",
    value3: "Masʼuliyat — natija uchun aniq javobgarlik",
    url: "meridian.uz",
  },
  stressData: {
    companyName: "Oʻzbekiston Meridian Group",
    missionTitle: "Ўзбекистон, ғалаба — uzoq muddatli qiymat yaratadigan qarorlar",
    missionText:
      "Biz investorlar va hamkorlar uchun shaffof, barqaror va oʻlchanadigan natijalar yaratamiz. Har bir loyiha aniq javobgarlik bilan boshlanadi va muvaffaqiyatsizliklar ham tahlil qilinadi.",
    value1: "Shaffoflik — har bir raqam ochiq va mustaqil tekshiruvdan oʻtadi",
    value2: "Barqarorlik — uzoq muddatli qarorlar har doim ustuvor turadi",
    value3: "Masʼuliyat — natija uchun aniq va yozma javobgarlik belgilanadi",
    url: "meridian-group.uz",
  },
  thumbnailFrame: 40,
  defaultTheme: { primary: "#F5F6F8", secondary: "#E5E8EF", accent: "#1F4ED8" },
  estimate: { renderCost: "unmeasured" },
  layout: buildLayout,
  sceneTexts: (content) => [
    [str(content, "missionTitle"), str(content, "missionText")],
    [str(content, "value1"), str(content, "value2"), str(content, "value3")],
    [str(content, "companyName"), str(content, "url")],
  ],
  Scene: CorporateScene,
  transition: "fade",
  catalog: {
    categories: ["business"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "manrope",
    presets: ["Ikki ustunli tartib", "Toʻr chiziqlari", "Sokin kirish"],
  },
};
