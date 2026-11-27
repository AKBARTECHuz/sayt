import { Easing, interpolate, random, spring } from "remotion";

/** Out-expo curve — the house ease for entrances. */
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);
export const EASE_IN = Easing.bezier(0.4, 0, 1, 1);

/** Motion budget, in frames at 30fps. */
export const ENTER = { min: 12, max: 24 } as const;
export const EXIT = { min: 8, max: 14 } as const;
export const STAGGER = { min: 3, max: 5 } as const;

export interface SpringOptions {
  delay?: number;
  damping?: number;
  mass?: number;
  stiffness?: number;
  durationInFrames?: number;
}

/** Overdamped spring for entrances; never overshoots. */
export function springIn(
  frame: number,
  fps: number,
  options: SpringOptions = {},
): number {
  const {
    delay = 0,
    damping = 200,
    mass = 0.7,
    stiffness = 120,
    durationInFrames = 20,
  } = options;
  return spring({
    frame: frame - delay,
    fps,
    config: { damping, mass, stiffness },
    durationInFrames,
  });
}

/** 0 → 1 over a fixed duration with the house ease. */
export function progress(
  frame: number,
  delay: number,
  duration: number,
  easing: (t: number) => number = EASE_OUT,
): number {
  return interpolate(frame - delay, [0, duration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });
}

/** Fades the tail of a scene out so transitions never show a hard cut. */
export function outro(frame: number, durationInFrames: number, frames = 10): number {
  return interpolate(
    frame,
    [durationInFrames - frames, durationInFrames - 1],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE_IN },
  );
}

export function enterTransform(
  frame: number,
  fps: number,
  options: SpringOptions & { distance?: number; scale?: number } = {},
): { opacity: number; transform: string } {
  const { distance = 28, scale = 1 } = options;
  const p = springIn(frame, fps, options);
  const y = (1 - p) * distance;
  const s = 1 + (scale - 1) * p;
  return {
    opacity: Math.min(1, p * 1.6),
    transform: `translate3d(0, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`,
  };
}

/** Deterministic pseudo-random in [0, 1) — never Math.random. */
export function seeded(seed: number): number {
  return random(seed);
}

/** Slow sine drift for ambient backgrounds. */
export function drift(
  frame: number,
  speed = 1,
  amplitude = 1,
  phase = 0,
): number {
  return Math.sin((frame / 30) * speed + phase) * amplitude;
}

export function staggerDelay(index: number, step = 4, base = 0): number {
  return base + index * step;
}
