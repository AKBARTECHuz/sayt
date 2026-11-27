import React from "react";
import { AbsoluteFill, Img, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneLayout, TextBox } from "./types";
import { enterTransform, outro, EASE_OUT, progress } from "./motion";

/** Solid backdrop shared by every template scene. */
export const Stage: React.FC<{
  layout: SceneLayout;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ layout, children, style }) => (
  <AbsoluteFill
    style={{
      backgroundColor: layout.backdrop,
      overflow: "hidden",
      ...style,
    }}
  >
    {children}
  </AbsoluteFill>
);

/** Spring entrance (opacity + translate + optional scale). */
export const In: React.FC<{
  children: React.ReactNode;
  delay?: number;
  distance?: number;
  scale?: number;
  duration?: number;
  style?: React.CSSProperties;
  className?: string;
}> = ({ children, delay = 0, distance = 28, scale = 1, duration = 20, style, className }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity, transform } = enterTransform(frame, fps, {
    delay,
    distance,
    scale,
    durationInFrames: duration,
  });
  return (
    <div
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        opacity,
        transform,
        willChange: "transform, opacity",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Scenes bow out on the last 10 frames so transitions never hard-cut. */
export const Out: React.FC<{
  children: React.ReactNode;
  frames?: number;
  distance?: number;
  style?: React.CSSProperties;
}> = ({ children, frames = 10, distance = 14, style }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = outro(frame, durationInFrames, frames);
  return (
    <div
      style={{
        opacity: 1 - p * 0.9,
        transform: `translate3d(0, ${(-p * distance).toFixed(2)}px, 0)`,
        willChange: "transform, opacity",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const justify = (value: TextBox["verticalAlign"]): React.CSSProperties["justifyContent"] =>
  value === "center" ? "center" : value === "bottom" ? "flex-end" : "flex-start";

/** Renders a fitted text box. Lines are explicit so wrapping is identical
 * in the Player and the renderer. */
export const TextBlock: React.FC<{
  box: TextBox;
  style?: React.CSSProperties;
  renderLine?: (line: string, index: number) => React.ReactNode;
}> = ({ box, style, renderLine }) => (
  <div
    style={{
      position: "absolute",
      left: box.x,
      top: box.y,
      width: box.w,
      height: box.h,
      display: "flex",
      flexDirection: "column",
      justifyContent: justify(box.verticalAlign),
      alignItems:
        box.align === "center" ? "center" : box.align === "right" ? "flex-end" : "flex-start",
      textAlign: box.align,
      color: box.color,
      fontSize: box.fontSize,
      lineHeight: box.lineHeight,
      letterSpacing: box.letterSpacing,
      fontWeight: box.weight,
      textTransform: box.uppercase ? "uppercase" : "none",
      overflow: "visible",
      ...style,
    }}
  >
    {box.lines.map((line, index) => (
      <div key={`${line}-${index}`} style={{ whiteSpace: "pre", flexShrink: 0 }}>
        {renderLine ? renderLine(line, index) : line}
      </div>
    ))}
  </div>
);

/** Masks a line upward — used for typographic reveals. */
export const MaskLine: React.FC<{
  children: React.ReactNode;
  delay?: number;
  duration?: number;
}> = ({ children, delay = 0, duration = 18 }) => {
  const frame = useCurrentFrame();
  const p = progress(frame, delay, duration, EASE_OUT);
  return (
    <span style={{ display: "inline-block", overflow: "hidden", verticalAlign: "bottom" }}>
      <span
        style={{
          display: "inline-block",
          transform: `translate3d(0, ${((1 - p) * 108).toFixed(2)}%, 0)`,
          opacity: p === 0 ? 0 : 1,
          willChange: "transform",
        }}
      >
        {children}
      </span>
    </span>
  );
};

/** Uploaded logo, or a typographic wordmark when nothing is uploaded. */
export const LogoMark: React.FC<{
  logo: string | null;
  fallback: string;
  color: string;
  height: number;
  weight?: number;
  letterSpacing?: number;
  uppercase?: boolean;
}> = ({ logo, fallback, color, height, weight = 700, letterSpacing = -0.02, uppercase = false }) => {
  if (logo) {
    return (
      <Img
        src={logo}
        style={{ height, width: "auto", maxWidth: height * 6, objectFit: "contain", display: "block" }}
      />
    );
  }
  return (
    <div
      style={{
        color,
        fontSize: height,
        fontWeight: weight,
        letterSpacing: `${letterSpacing}em`,
        lineHeight: 1,
        textTransform: uppercase ? "uppercase" : "none",
        whiteSpace: "nowrap",
      }}
    >
      {fallback}
    </div>
  );
};

/** Full-scene content wrapper with an exit fade. */
export const SceneContent: React.FC<{
  children: React.ReactNode;
  exitFrames?: number;
}> = ({ children, exitFrames = 10 }) => (
  <Out frames={exitFrames}>
    <AbsoluteFill>{children}</AbsoluteFill>
  </Out>
);
