import React from "react";
import { AbsoluteFill, Freeze, interpolate, useCurrentFrame } from "remotion";
import { EASE_OUT } from "./motion";
import type { MotionLevel } from "./types";

/**
 * Motion intensity for any template, without touching the template itself.
 *
 * Each scene's clock is re-timed with g(x) = x + a·x·(1−x)³ (x = scene
 * progress). g(0)=0 and g(1)=1, so every scene still starts and ends on the
 * same frames, and g′(x) = 1 + a(1−x)²(1−4x) stays positive for −1 < a < 4:
 * a > 0 plays entrances faster (more energy), a < 0 slower (calmer).
 * A light camera move adds the rest of the character.
 */
const WARP: Record<MotionLevel, number> = {
  subtle: -0.45,
  smooth: 0,
  dynamic: 0.75,
  cinematic: -0.3,
  extreme: 1.4,
};

export function warpProgress(level: MotionLevel, x: number): number {
  const a = WARP[level] ?? 0;
  const t = Math.min(1, Math.max(0, x));
  return t + a * t * (1 - t) ** 3;
}

function camera(level: MotionLevel, frame: number, duration: number): React.CSSProperties | null {
  if (level === "cinematic") {
    const push = interpolate(frame, [0, duration], [1, 1.045], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const drift = interpolate(frame, [0, duration], [0.6, -0.6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return { transform: `translate3d(0, ${drift.toFixed(3)}%, 0) scale(${push.toFixed(4)})` };
  }
  if (level === "dynamic" || level === "extreme") {
    const strength = level === "extreme" ? 0.085 : 0.035;
    const span = level === "extreme" ? 14 : 12;
    const p = interpolate(frame, [0, span], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE_OUT });
    const scale = 1 + strength * (1 - p);
    const tilt = level === "extreme" ? (1 - p) * -1.2 : 0;
    return { transform: `scale(${scale.toFixed(4)}) rotate(${tilt.toFixed(3)}deg)` };
  }
  return null;
}

export const MotionLayer: React.FC<{
  level: MotionLevel | undefined;
  durationInFrames: number;
  children: React.ReactNode;
}> = ({ level, durationInFrames, children }) => {
  const frame = useCurrentFrame();
  if (!level || level === "smooth") return <>{children}</>;
  const last = Math.max(1, durationInFrames - 1);
  const warped = last * warpProgress(level, frame / last);
  const style = camera(level, frame, last);
  return (
    <AbsoluteFill style={{ ...style, transformOrigin: "50% 50%", willChange: style ? "transform" : undefined }}>
      <Freeze frame={warped}>{children}</Freeze>
      {level === "cinematic" ? (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: "radial-gradient(120% 90% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 100%)",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
