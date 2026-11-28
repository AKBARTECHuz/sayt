import React from "react";
import { z } from "zod";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { enforceContrast, mix, readableOn, withAlpha } from "../color";
import { In, Stage, TextBlock } from "../components";
import {
  bottom,
  inset,
  makeContext,
  requireText,
  sceneLayout,
  shape,
  str,
  text,
  textById,
  twoColumns,
} from "../layout";
import { drift, progress, springIn } from "../motion";
import type { LayoutBox, LayoutInput, SceneComponentProps, SceneLayout, TemplateDefinition } from "../types";

function buildLayout(input: LayoutInput): SceneLayout {
  const ctx = makeContext(input, `quote-${input.sceneIndex + 1}`);
  const base = input.theme.primary;
  const ink = readableOn(base);
  const accent = enforceContrast(input.theme.accent, base);
  const soft = mix(base, ink, 0.6);
  const safe = ctx.safe;
  const scene = input.sceneIndex;
  const wide = ctx.width > ctx.height;
  const quote = str(ctx.content, "quote");
  const author = str(ctx.content, "author");
  const role = str(ctx.content, "role");
  const handle = str(ctx.content, "handle");
  const cardTone = mix(base, ink, 0.06);
  const boxes: LayoutBox[] = [];

  if (wide) {
    const [left, right] = twoColumns(safe, 1.35, 90);
    const card = { x: left.x, y: left.y + left.h * 0.06, w: left.w, h: left.h * 0.88 };
    boxes.push(shape("card", card, { fill: cardTone, radius: 44 }));
    boxes.push(text(ctx, { id: "quoteMark", box: { x: card.x + 44, y: card.y + 26, w: 120, h: 110 }, text: "“", role: "display", color: accent, bg: cardTone, maxFontSize: 150 }));
    const inner = inset(card, { x: 56, y: 0 });
    boxes.push(text(ctx, { id: "quote", box: { x: inner.x, y: inner.y + 150, w: inner.w, h: inner.h - 210 }, text: quote, role: "body", weight: 500, color: ink, bg: cardTone, maxFontSize: 76, lineHeight: 1.28, maxLines: 6 }));
    boxes.push(text(ctx, { id: "author", box: { x: right.x, y: right.y + 120, w: right.w, h: 130 }, text: author, role: "body", weight: 700, color: ink, bg: base, maxFontSize: 64, lineHeight: 1.2, maxLines: 2 }));
    boxes.push(text(ctx, { id: "role", box: { x: right.x, y: right.y + 240, w: right.w, h: 120 }, text: role, role: "body", color: soft, bg: base, maxLines: 2 }));
    boxes.push(text(ctx, { id: "handle", box: bottom(right, 44), text: handle, role: "caption", weight: 600, color: accent, bg: base, align: "right" }));
  } else {
    const card = { x: safe.x, y: safe.y + safe.h * 0.1, w: safe.w, h: safe.h * 0.56 };
    boxes.push(shape("card", card, { fill: cardTone, radius: 44 }));
    boxes.push(text(ctx, { id: "quoteMark", box: { x: card.x + 40, y: card.y + 24, w: 100, h: 90 }, text: "“", role: "display", color: accent, bg: cardTone, maxFontSize: 130 }));
    boxes.push(text(ctx, { id: "quote", box: { x: card.x + 40, y: card.y + 130, w: card.w - 80, h: card.h - 165 }, text: quote, role: "body", weight: 500, color: ink, bg: cardTone, maxFontSize: 84, lineHeight: 1.28, maxLines: 9 }));
    boxes.push(text(ctx, { id: "author", box: { x: safe.x, y: safe.y + safe.h * 0.68, w: safe.w, h: 84 }, text: author, role: "body", weight: 700, color: ink, bg: base, maxFontSize: 64, lineHeight: 1.2, maxLines: 2 }));
    boxes.push(text(ctx, { id: "role", box: { x: safe.x, y: safe.y + safe.h * 0.75, w: safe.w, h: 80 }, text: role, role: "body", color: soft, bg: base, maxLines: 2 }));
    boxes.push(text(ctx, { id: "handle", box: bottom(safe, 40), text: handle, role: "caption", weight: 600, color: accent, bg: base }));
  }

  return sceneLayout(ctx, `quote-${scene + 1}`, base, boxes, { accent, ink, cardTone });
}

const QuoteScene: React.FC<SceneComponentProps> = ({ layout, content, theme, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const accent = String(layout.meta?.accent ?? theme.accent);
  const cardTone = String(layout.meta?.cardTone ?? theme.secondary);
  const quote = requireText(layout, "quote");
  const card = layout.boxes.find((b) => b.kind === "shape" && b.id === "card");
  const appear = springIn(frame, fps, { delay: 4, durationInFrames: 22 });
  const initials = String(content.author ?? "")
    .split(" ")
    .map((part) => part.slice(0, 1))
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <Stage layout={layout}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(90% 60% at 30% 10%, ${withAlpha(accent, 0.16)} 0%, ${withAlpha(accent, 0)} 60%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: width * 0.9,
          height: width * 0.9,
          borderRadius: "50%",
          right: -width * 0.4,
          bottom: -width * 0.4,
          background: `radial-gradient(circle, ${withAlpha(theme.secondary, 0.7)} 0%, ${withAlpha(theme.secondary, 0)} 70%)`,
          transform: `translate3d(0, ${drift(frame, 0.16, 26)}px, 0)`,
        }}
      />

      {card ? (
        <div
          style={{
            position: "absolute",
            left: card.x,
            top: card.y,
            width: card.w,
            height: card.h,
            borderRadius: 44,
            background: cardTone,
            border: `1px solid ${withAlpha(accent, 0.22)}`,
            transform: `translate3d(0, ${(1 - appear) * 36}px, 0)`,
            opacity: Math.min(1, appear * 1.5),
            boxShadow: `0 30px 80px ${withAlpha("#000000", 0.35)}`,
          }}
        />
      ) : null}

      <In delay={2} distance={12}>
        <TextBlock box={requireText(layout, "quoteMark")} />
      </In>

      <TextBlock
        box={quote}
        renderLine={(line, index) => {
          const p = progress(frame, 10 + index * 5, 20);
          return (
            <span
              style={{
                display: "inline-block",
                opacity: p,
                transform: `translate3d(0, ${(1 - p) * 18}px, 0)`,
              }}
            >
              {line}
            </span>
          );
        }}
      />

      {sceneIndex >= 1 ? (
        <>
          <In delay={6} distance={18}>
            <div
              style={{
                position: "absolute",
                left: quote.x,
                top: quote.y + quote.h + 24,
                width: 84,
                height: 84,
                borderRadius: "50%",
                background: accent,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: readableOn(accent, "#111111"),
                fontWeight: 800,
                fontSize: 30,
              }}
            >
              {initials || "Q"}
            </div>
          </In>
          {["author", "role"].map((id) => {
            const box = textById(layout, id);
            return box ? (
              <In key={id} delay={id === "author" ? 8 : 12} distance={14}>
                <TextBlock box={box} />
              </In>
            ) : null;
          })}
        </>
      ) : null}

      <In delay={16} distance={10}>
        <TextBlock box={requireText(layout, "handle")} />
      </In>

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 6,
          display: "flex",
          gap: 6,
          padding: "0 max(18px, env(safe-area-inset-left))",
        }}
      >
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ flex: 1, borderRadius: 99, background: withAlpha(String(layout.meta?.ink ?? "#FFFFFF"), 0.14), overflow: "hidden" }}>
            <div style={{ height: "100%", width: i === sceneIndex ? "100%" : "0%", background: accent }} />
          </div>
        ))}
      </div>
    </Stage>
  );
};

const contentSchema = z
  .object({
    quote: z.string().min(1).max(87),
    author: z.string().min(1).max(64),
    role: z.string().min(1).max(110),
    handle: z.string().min(1).max(30),
  })
  .strict();

export const socialQuote: TemplateDefinition = {
  id: "social-quote",
  name: "Iqtibos kartochkasi",
  category: "Ijtimoiy tarmoq",
  description:
    "Iqtibos yoki maslahat kartochkasi: katta matn, muallif va manzil. Reels va TikTok uchun swipe oʻtishlar bilan.",
  tags: ["iqtibos", "quote", "reels", "maslahat"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  fps: 30,
  defaultDurationSec: 12.4,
  minDurationSec: 6,
  maxDurationSec: 24,
  scenes: [
    { id: "quote-1", label: "1-sahna — iqtibos", defaultSec: 6.9 },
    { id: "quote-2", label: "2-sahna — muallif", defaultSec: 3.6 },
    { id: "quote-3", label: "3-sahna — manzil", defaultSec: 2.7 },
  ],
  editableFields: [
    { key: "quote", label: "Iqtibos matni", type: "text", role: "heading", maxLength: 87, multiline: true, required: true },
    { key: "author", label: "Muallif", type: "text", role: "heading", maxLength: 64, required: true },
    { key: "role", label: "Lavozim / izoh", type: "text", role: "body", maxLength: 110, required: true },
    { key: "handle", label: "Manzil", type: "text", role: "caption", maxLength: 30, required: true },
  ],
  schema: contentSchema,
  demoData: {
    quote:
      "Yaxshi dizayn koʻrinmaydi. U faqat ishlaydi — va odam uni hech qachon oʻylab koʻrmaydi.",
    author: "Dilnoza Karimova",
    role: "Dizayn direktori, FREUS AI",
    handle: "@freus.ai",
  },
  stressData: {
    quote:
      "Ўзбекистон, ғalaba — muvaffaqiyatsizliklar ham saboq boʻladi. Uzoq iqtibos matni bilan kartochka sigʻishini va hech qachon kesilmasligini tekshiramiz.",
    author: "Oʻzbekiston Dizaynerlar Uyushmasi",
    role: "Mustaqil kuzatuv kengashi raisi",
    handle: "@freus.ai/uzbekistan",
  },
  thumbnailFrame: 48,
  defaultTheme: { primary: "#12100E", secondary: "#241E19", accent: "#FFB86B" },
  estimate: { renderCost: "unmeasured" },
  layout: buildLayout,
  sceneTexts: (content) => [
    [str(content, "quote")],
    [str(content, "author"), str(content, "role")],
    [str(content, "handle"), str(content, "author")],
  ],
  Scene: QuoteScene,
  transition: "slide-left",
  catalog: {
    categories: ["social", "typography"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "onest",
    presets: ["Kartochka surilishi", "Iqtibos belgisi", "Muallif"],
  },
};
