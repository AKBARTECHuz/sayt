import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { mix, withAlpha } from "../color";
import { Stage } from "../components";
import { CtaPlate, RevealText, field, stackTemplate, textBox } from "../kit";
import type { LayoutContext } from "../layout";
import { EASE_IN_OUT, EASE_OUT, progress, springIn } from "../motion";
import type { Box, SceneComponentProps } from "../types";

/** Laptop screen geometry, shared by layout (text region) and render. */
export function screenRect(width: number, height: number): Box {
  const wide = width > height;
  const w = Math.round(width * (wide ? 0.68 : 0.9));
  const h = Math.round(w * 0.625);
  const x = Math.round((width - w) / 2);
  const y = Math.round(height * (wide ? 0.08 : (height - h * 1.12) / 2 / height));
  return { x, y, w, h };
}

function textRegion(ctx: LayoutContext): Box {
  const s = screenRect(ctx.width, ctx.height);
  const nav = s.h * 0.12;
  return { x: s.x + s.w * 0.07, y: s.y + nav + s.h * 0.04, w: s.w * 0.86, h: s.h - nav - s.h * 0.08 };
}

const Laptop: React.FC<{ width: number; height: number; children: React.ReactNode; tilt: number }> = ({ width, height, children, tilt }) => {
  const s = screenRect(width, height);
  const bezel = s.w * 0.018;
  return (
    <div style={{ position: "absolute", inset: 0, perspective: width * 1.6 }}>
      <div style={{ position: "absolute", inset: 0, transform: `rotateX(${tilt.toFixed(2)}deg)`, transformOrigin: "50% 85%" }}>
        {/* shadow */}
        <div
          style={{
            position: "absolute",
            left: s.x - s.w * 0.06,
            top: s.y + s.h + bezel * 2.4,
            width: s.w * 1.12,
            height: s.h * 0.1,
            borderRadius: "50%",
            background: "radial-gradient(closest-side, rgba(0,0,0,0.35), rgba(0,0,0,0))",
          }}
        />
        {/* lid */}
        <div
          style={{
            position: "absolute",
            left: s.x - bezel,
            top: s.y - bezel,
            width: s.w + bezel * 2,
            height: s.h + bezel * 2,
            borderRadius: bezel * 1.6,
            background: "#0B0B0D",
            boxShadow: "0 1px 0 rgba(255,255,255,0.18) inset, 0 30px 60px rgba(0,0,0,0.25)",
          }}
        />
        <div style={{ position: "absolute", left: s.x, top: s.y, width: s.w, height: s.h, overflow: "hidden", borderRadius: bezel * 0.6 }}>
          {children}
        </div>
        {/* notch */}
        <div style={{ position: "absolute", left: s.x + s.w / 2 - s.w * 0.06, top: s.y - bezel, width: s.w * 0.12, height: bezel * 1.4, borderRadius: `0 0 ${bezel}px ${bezel}px`, background: "#0B0B0D" }} />
        {/* base */}
        <div
          style={{
            position: "absolute",
            left: s.x - s.w * 0.08,
            top: s.y + s.h + bezel,
            width: s.w * 1.16,
            height: bezel * 1.8,
            borderRadius: `0 0 ${bezel * 2}px ${bezel * 2}px`,
            background: "linear-gradient(180deg, #2A2A2E 0%, #121214 100%)",
          }}
        />
      </div>
    </div>
  );
};

const Nav: React.FC<{ s: Box; brand: string; dark: boolean; accent: string }> = ({ s, brand, dark, accent }) => {
  const ink = dark ? "#FFFFFF" : "#0D1222";
  const h = s.h * 0.12;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: s.w, height: h, display: "flex", alignItems: "center", padding: `0 ${s.w * 0.04}px`, borderBottom: `1px solid ${withAlpha(ink, 0.08)}` }}>
      <div style={{ fontSize: h * 0.3, fontWeight: 700, color: ink, letterSpacing: "-0.02em" }}>{brand}</div>
      <div style={{ flex: 1, display: "flex", justifyContent: "center", gap: s.w * 0.035 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ width: s.w * 0.05, height: h * 0.08, background: withAlpha(ink, 0.35) }} />
        ))}
      </div>
      <div style={{ width: s.w * 0.11, height: h * 0.42, borderRadius: h, background: dark ? accent : "#0D1222" }} />
    </div>
  );
};

const Scene: React.FC<SceneComponentProps> = ({ layout, theme, sceneIndex, content, sceneDurationInFrames }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const s = screenRect(width, height);
  const accent = String(layout.meta?.accent ?? theme.accent);
  const brand = String(content.brand ?? "");
  const intro = springIn(frame, fps, { durationInFrames: 34 });
  const tilt = sceneIndex === 0 ? (1 - intro) * 18 : 0;

  // Everything inside the screen is drawn in frame coordinates, then shifted
  // so layout boxes (frame coordinates) line up with the screen content.
  const studio = (
    <div style={{ position: "absolute", inset: 0, background: `radial-gradient(90% 80% at 50% 35%, #F4F4F6 0%, #D9DADF 70%, #C9CACF 100%)` }} />
  );

  let screen: React.ReactNode = null;
  if (sceneIndex === 0) {
    const fill = interpolate(frame, [6, sceneDurationInFrames - 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE_IN_OUT });
    screen = (
      <>
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(70% 70% at 50% 50%, ${mix(theme.primary, accent, 0.28)} 0%, ${theme.primary} 70%)` }} />
        <div style={{ position: "absolute", left: s.w * 0.08, right: s.w * 0.08, bottom: s.h * 0.1, height: 2, background: withAlpha("#FFFFFF", 0.12) }}>
          <div style={{ width: `${(fill * 100).toFixed(1)}%`, height: "100%", background: accent }} />
        </div>
        <div style={{ position: "absolute", left: s.w * 0.08, bottom: s.h * 0.13, color: withAlpha("#FFFFFF", 0.7), fontSize: s.h * 0.045, fontVariantNumeric: "tabular-nums" }}>
          {String(Math.round(fill * 100)).padStart(3, "0")}
        </div>
      </>
    );
  } else if (sceneIndex === 1) {
    const scroll = interpolate(frame, [Math.round(sceneDurationInFrames * 0.55), sceneDurationInFrames - 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE_IN_OUT });
    const cards = progress(frame, 18, 24, EASE_OUT);
    screen = (
      <div style={{ position: "absolute", inset: 0, transform: `translate3d(0, ${(-scroll * s.h * 0.55).toFixed(1)}px, 0)` }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: s.w, height: s.h * 1.7, background: `linear-gradient(180deg, ${mix("#FFFFFF", accent, 0.28)} 0%, #FFFFFF 45%, #F3F5FA 100%)` }} />
        <Nav s={s} brand={brand} dark={false} accent={accent} />
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: s.w * (0.08 + i * 0.29),
              top: s.h * 1.02 + (1 - cards) * 40,
              width: s.w * 0.26,
              height: s.h * 0.5,
              opacity: cards,
              background: i === 1 ? mix(accent, "#0D1222", 0.15) : "#FFFFFF",
              border: `1px solid ${withAlpha("#0D1222", 0.08)}`,
              boxShadow: "0 12px 30px rgba(13,18,34,0.08)",
            }}
          >
            <div style={{ margin: "10%", height: "34%", background: withAlpha(i === 1 ? "#FFFFFF" : accent, 0.35) }} />
            <div style={{ margin: "0 10%", height: s.h * 0.025, width: "60%", background: withAlpha("#0D1222", 0.55) }} />
            <div style={{ margin: "4% 10%", height: s.h * 0.018, width: "75%", background: withAlpha("#0D1222", 0.2) }} />
          </div>
        ))}
      </div>
    );
  } else {
    const rise = progress(frame, 2, 36, EASE_OUT);
    screen = (
      <>
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${theme.primary} 0%, ${mix(theme.primary, accent, 0.45)} 100%)` }} />
        <Nav s={s} brand={brand} dark accent={accent} />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: -s.h * 0.05,
            textAlign: "center",
            fontSize: Math.min((s.w / Math.max(4, brand.length)) * 1.6, s.h * 0.5),
            fontWeight: 600,
            letterSpacing: "-0.05em",
            lineHeight: 1,
            whiteSpace: "nowrap",
            backgroundImage: `linear-gradient(180deg, rgba(255,255,255,0.95) 0%, ${withAlpha(accent, 0.5)} 75%, ${withAlpha(accent, 0)} 100%)`,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            transform: `translate3d(0, ${((1 - rise) * 40).toFixed(1)}%, 0)`,
            opacity: rise,
          }}
        >
          {brand}
        </div>
      </>
    );
  }

  const scroll1 =
    sceneIndex === 1
      ? interpolate(frame, [Math.round(sceneDurationInFrames * 0.55), sceneDurationInFrames - 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE_IN_OUT })
      : 0;

  return (
    <Stage layout={layout} style={{ backgroundColor: "#D9DADF" }}>
      {studio}
      <Laptop width={width} height={height} tilt={tilt}>
        {screen}
        {/* text layer — frame coordinates, offset into the screen */}
        <div style={{ position: "absolute", left: -s.x, top: -s.y, width, height, transform: `translate3d(0, ${(-scroll1 * s.h * 0.55).toFixed(1)}px, 0)` }}>
          <RevealText box={textBox(layout, "brand")} reveal="letters" delay={4} />
          <RevealText box={textBox(layout, "title")} reveal="blur" delay={sceneIndex === 1 ? 6 : 8} stagger={5} />
          <RevealText box={textBox(layout, "subtitle")} reveal="blur" delay={14} />
          <RevealText box={textBox(layout, "closing")} reveal="blur" delay={6} stagger={5} />
          <CtaPlate layout={layout} id="cta" delay={sceneIndex === 1 ? 20 : 14} radius={999} fill={sceneIndex === 1 ? "#0D1222" : accent} />
        </div>
        {/* glare */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.12) 45%, rgba(255,255,255,0) 60%)`,
            transform: `translateX(${interpolate(frame, [0, sceneDurationInFrames], [-60, 60])}%)`,
          }}
        />
      </Laptop>
    </Stage>
  );
};

export const webShowcase = stackTemplate({
  id: "web-showcase",
  name: "Veb-sayt namoyishi",
  category: "Mahsulot",
  description:
    "Studiya fonida noutbuk mockup'i: loader bilan ochiladi, sayt hero bo'limi blur'dan chiqadi, sahifa silliq scroll bo'ladi va footer'dagi ulkan gradient wordmark bilan yakunlanadi.",
  tags: ["website", "laptop", "mockup", "scroll", "saas"],
  formats: ["16:9", "1:1"],
  scenes: [
    { id: "web-showcase-1", label: "1-sahna — yuklanish", defaultSec: 3.2 },
    { id: "web-showcase-2", label: "2-sahna — asosiy boʻlim va aylantirish", defaultSec: 5.4 },
    { id: "web-showcase-3", label: "3-sahna — pastki boʻlim", defaultSec: 3.6 },
  ],
  fields: [
    field("brand", "Brend nomi", "display", 12),
    field("title", "Asosiy sarlavha", "heading", 44),
    field("subtitle", "Asosiy matn", "body", 80),
    field("cta", "Tugma matni", "body", 20),
    field("closing", "Yakuniy sarlavha", "heading", 36),
  ],
  demo: {
    brand: "Wellio",
    title: "Tanangizni his qiling. Fikringiz tiniq.",
    subtitle: "Shaxsiy sogʻlomlik rejasi — har kuni kichik, lekin aniq qadamlar.",
    cta: "Boshlash",
    closing: "Bugun birinchi qadam",
  },
  stress: {
    brand: "Ўзбек Web",
    title: "Oʻzbekiston uchun eng uzun hero sarlavha matni bu",
    subtitle: "Uzoq hero matni: har bir so'z o'qiladi va ekran chegarasidan hech qachon chiqmaydi.",
    cta: "Hoziroq boshlash",
    closing: "Eng uzun yakuniy sarlavha matni",
  },
  thumbnailFrame: 150,
  theme: { primary: "#0A1430", secondary: "#E9EEF8", accent: "#5AA9FF" },
  transition: "fade",
  palette: (theme, scene) =>
    scene === 1
      ? { base: "#FFFFFF", ink: "#0D1222", soft: "#4A5168", accent: "#0D1222" }
      : { base: theme.primary, ink: "#FFFFFF", soft: mix(theme.primary, "#FFFFFF", 0.75), accent: theme.accent },
  stack: {
    region: textRegion,
    width: { wide: 0.86, tall: 1 },
    scenes: [
      [{ key: "brand", role: "display", weight: 600, maxFontSize: 190, maxLines: 1 }],
      [
        { key: "title", role: "heading", weight: 600, maxFontSize: 92, maxLines: 2, share: 0.4 },
        { key: "subtitle", role: "body", tone: "soft", maxLines: 3, maxFontSize: 42, share: 0.32 },
        { key: "cta", role: "caption", cta: true },
      ],
      [
        { key: "closing", role: "heading", weight: 600, maxFontSize: 90, maxLines: 2, share: 0.4 },
        { key: "cta", role: "caption", cta: true },
      ],
    ],
    anchor: (scene) => (scene === 0 ? "center" : "upper"),
  },
  Scene,
  catalog: {
    categories: ["trending", "product", "business", "tech", "3d", "new"],
    tier: "premium",
    version: "1.0.0",
    defaultFontId: "inter",
    presets: ["Noutbuk maketi", "Silliq aylantirish", "Xiralikdan ochilish", "Pastki brend yozuvi"],
  },
});
