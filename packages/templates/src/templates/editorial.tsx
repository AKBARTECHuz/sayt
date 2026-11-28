import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { mix, withAlpha } from "../color";
import { Stage } from "../components";
import { CtaPlate, RevealText, field, stackTemplate, textBox } from "../kit";
import type { LayoutContext } from "../layout";
import { EASE_IN_OUT, EASE_OUT, progress } from "../motion";
import type { Box, SceneComponentProps } from "../types";

function split(width: number, height: number, safe: Box): { text: Box; art: Box } {
  const wide = width > height;
  if (wide) {
    const textW = safe.w * 0.56;
    return { text: { x: safe.x, y: safe.y + safe.h * 0.1, w: textW, h: safe.h * 0.9 }, art: { x: safe.x + textW + safe.w * 0.05, y: safe.y, w: safe.w - textW - safe.w * 0.05, h: safe.h } };
  }
  const artH = safe.h * (width === height ? 0.38 : 0.4);
  return { art: { x: safe.x, y: safe.y + safe.h * 0.06, w: safe.w, h: artH }, text: { x: safe.x, y: safe.y + safe.h * 0.06 + artH + safe.h * 0.04, w: safe.w, h: safe.h - artH - safe.h * 0.1 } };
}

const region = (ctx: LayoutContext): Box => split(ctx.width, ctx.height, ctx.safe).text;

const Scene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex, content }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const short = Math.min(width, height);
  const ink = "#111111";
  const safeTop = layout.boxes.length ? Math.min(...layout.boxes.map((b) => b.y)) : height * 0.1;
  const { art } = split(width, height, { x: width * (width > height ? 0.05 : 0.06), y: height * (height > width ? 0.12 : 0.05), w: width * (width > height ? 0.9 : 0.88), h: height * (height > width ? 0.68 : 0.9) });
  const rule = progress(frame, 0, 26, EASE_OUT);
  const wipe = (delay: number) => progress(frame, delay, 24, EASE_IN_OUT);
  const issue = String(content.issue ?? "");
  // Abstract "photographs": colour fields with grain stripes, wiped in.
  const blocks =
    sceneIndex === 1
      ? [
          { x: 0, y: 0, w: 1, h: 0.58, c: theme.accent, d: 4 },
          { x: 0, y: 0.62, w: 0.48, h: 0.38, c: theme.secondary, d: 10 },
          { x: 0.52, y: 0.62, w: 0.48, h: 0.38, c: mix(theme.accent, ink, 0.6), d: 14 },
        ]
      : [
          { x: 0, y: 0, w: 0.62, h: 1, c: theme.secondary, d: 4 },
          { x: 0.66, y: 0, w: 0.34, h: 0.48, c: theme.accent, d: 10 },
          { x: 0.66, y: 0.52, w: 0.34, h: 0.48, c: mix(theme.secondary, "#FFFFFF", 0.5), d: 14 },
        ];
  return (
    <Stage layout={layout}>
      <div style={{ position: "absolute", inset: 0, background: theme.primary }} />
      {/* masthead rules */}
      <div style={{ position: "absolute", left: width * 0.05, top: height * (height > width ? 0.09 : 0.035), width: width * 0.9 * rule, height: 2, background: ink }} />
      <div style={{ position: "absolute", left: width * 0.05, top: height * (height > width ? 0.09 : 0.035) + short * 0.012, fontSize: short * 0.022, letterSpacing: "0.2em", fontWeight: 700, color: ink, opacity: rule, textTransform: "uppercase" }}>
        {issue}
      </div>
      <div style={{ position: "absolute", right: width * 0.05, top: height * (height > width ? 0.09 : 0.035) + short * 0.012, fontSize: short * 0.022, letterSpacing: "0.2em", fontWeight: 700, color: ink, opacity: rule }}>
        {`0${sceneIndex + 1} / 03`}
      </div>
      {blocks.map((b, i) => {
        const p = wipe(b.d);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: art.x + b.x * art.w,
              top: art.y + b.y * art.h,
              width: b.w * art.w,
              height: b.h * art.h,
              background: b.c,
              clipPath: `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`,
              overflow: "hidden",
            }}
          >
            <div style={{ position: "absolute", inset: 0, backgroundImage: `repeating-linear-gradient(135deg, ${withAlpha("#FFFFFF", 0.07)} 0 2px, transparent 2px 9px)`, transform: `scale(${(1.12 - p * 0.12).toFixed(3)})` }} />
            <div style={{ position: "absolute", left: "8%", bottom: "8%", width: "30%", height: 2, background: withAlpha("#FFFFFF", 0.8) }} />
          </div>
        );
      })}
      {/* column rule beside text */}
      <div style={{ position: "absolute", left: layout.width > layout.height ? art.x - short * 0.025 : width * 0.05, top: layout.width > layout.height ? safeTop : art.y + art.h + short * 0.02, width: layout.width > layout.height ? 1 : width * 0.9 * rule, height: layout.width > layout.height ? art.h * rule : 1, background: withAlpha(ink, 0.35) }} />
      <RevealText box={textBox(layout, "kicker")} reveal="mask" delay={8} />
      <RevealText box={textBox(layout, "title")} reveal="mask" delay={12} stagger={4} />
      <RevealText box={textBox(layout, "body")} reveal="mask" delay={8} stagger={3} />
      <RevealText box={textBox(layout, "byline")} reveal="mask" delay={20} />
      <CtaPlate layout={layout} id="cta" delay={18} fill={ink} />
    </Stage>
  );
};

export const editorial = stackTemplate({
  id: "editorial",
  name: "Zamonaviy jurnal",
  category: "Tipografiya",
  description:
    "Jurnal sahifasi kabi: masthead chizig'i chiziladi, rangli bloklar wipe bilan ochiladi, katta sarlavha qatorma-qator mask'dan chiqadi. Brend hikoyasi va maqolalar uchun.",
  tags: ["editorial", "magazine", "grid", "typography", "story"],
  scenes: [
    { id: "editorial-1", label: "1-sahna — sarlavha", defaultSec: 3.8 },
    { id: "editorial-2", label: "2-sahna — matn", defaultSec: 4.2 },
    { id: "editorial-3", label: "3-sahna — chaqiruv", defaultSec: 3.4 },
  ],
  fields: [
    field("issue", "Nashr belgisi", "caption", 24),
    field("kicker", "Rukn nomi", "caption", 26),
    field("title", "Sarlavha", "display", 34),
    field("body", "Matn", "body", 96),
    field("byline", "Muallif", "caption", 30),
    field("cta", "Chaqiruv", "body", 20),
  ],
  demo: {
    issue: "FREUS Jurnali",
    kicker: "Dizayn · Intervyu",
    title: "Oddiylik — eng qiyin san'at",
    body: "Yaxshi dizayn koʻzga tashlanmaydi. U ishlaydi, tushunarli boʻladi va qadri oshib boradi.",
    byline: "Muallif: Dilnoza Karimova",
    cta: "Maqolani o'qish",
  },
  stress: {
    issue: "Eng uzun nashr belgisi",
    kicker: "Eng uzun rukn nomi matni",
    title: "Ўзбекистон: оддийлик — энг қийин",
    body: "Uzoq matn: jurnal ustunida har bir so'z o'qiladi, qatorlar kesilmaydi va xavfsiz hududdan chiqmaydi.",
    byline: "Muallif: Eng uzun ism familiya",
    cta: "Maqolani o'qing",
  },
  thumbnailFrame: 60,
  theme: { primary: "#F2EEE6", secondary: "#1F3A5F", accent: "#C8553D" },
  transition: "slide-left",
  palette: (theme) => ({
    base: theme.primary,
    ink: "#111111",
    soft: "#4A4740",
    accent: "#111111",
  }),
  stack: {
    region,
    align: "left",
    width: { wide: 1, tall: 1 },
    anchor: (scene) => (scene === 1 ? "upper" : "lower"),
    scenes: [
      [
        { key: "kicker", role: "caption", uppercase: true, weight: 700, letterSpacing: 4, tone: "soft" },
        { key: "title", role: "display", weight: 800, maxLines: 3, share: 0.62, letterSpacing: -4 },
      ],
      [
        { key: "body", role: "body", weight: 500, maxLines: 6, share: 0.6, maxFontSize: 56 },
        { key: "byline", role: "caption", uppercase: true, weight: 700, tone: "soft", letterSpacing: 3 },
      ],
      [
        { key: "title", role: "heading", weight: 800, maxLines: 3, share: 0.5 },
        { key: "cta", role: "body", cta: true },
      ],
    ],
  },
  Scene,
  catalog: {
    categories: ["typography", "business", "cinematic", "new"],
    tier: "free",
    version: "1.0.0",
    defaultFontId: "onest",
    presets: ["Jurnal sarlavhasi", "Surilib ochiluvchi bloklar", "Qatorma-qator niqob", "Ustunli toʻr"],
  },
});
