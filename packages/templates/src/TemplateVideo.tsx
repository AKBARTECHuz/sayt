import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { FONTS, fontFamily } from "./fonts";
import { isFontLoaded, loadTemplateFont } from "./font-loader";
import { sceneFrames, transitionFrames } from "./plan";
import { getTemplate } from "./registry";
import type { FontId, FormatId, RenderProps, TemplateDefinition } from "./types";
import { FORMATS } from "./formats";
import { MotionLayer } from "./motion-layer";

function useFont(fontId: FontId): boolean {
  const [ready, setReady] = useState(isFontLoaded(fontId));
  useEffect(() => {
    if (isFontLoaded(fontId)) {
      setReady(true);
      return;
    }
    const handle = delayRender(`font:${fontId}`);
    let alive = true;
    loadTemplateFont(fontId)
      .then(() => {
        continueRender(handle);
        if (alive) setReady(true);
      })
      .catch((error: unknown) => {
        console.error("Font failed to load", fontId, error);
        continueRender(handle);
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [fontId]);
  return ready;
}

export type TemplateVideoProps = RenderProps;

const presentationFor = (def: TemplateDefinition, index: number) => {
  switch (def.transition) {
    case "slide-left":
      return <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={linearTiming({ durationInFrames: 12 })} />;
    case "slide-up":
      return <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={linearTiming({ durationInFrames: 12 })} />;
    case "wipe":
      return <TransitionSeries.Transition presentation={wipe({ direction: index % 2 === 0 ? "from-left" : "from-bottom-right" })} timing={linearTiming({ durationInFrames: 12 })} />;
    case "fade":
    default:
      return <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 10 })} />;
  }
};

/** The single source of truth for both the Player preview and the MP4 render. */
export const TemplateVideo: React.FC<TemplateVideoProps> = (props) => {
  const def = getTemplate(props.templateId);
  if (!def) throw new Error(`Unknown template: ${props.templateId}`);
  const parsed = def.schema.safeParse(props.content);
  const content = parsed.success ? props.content : def.demoData;
  const fontId = props.fontId;
  useFont(fontId);
  const durations =
    props.sceneDurations.length === def.scenes.length
      ? props.sceneDurations
      : def.scenes.map((s) => s.defaultSec);
  const frames = sceneFrames(durations);
  const family = fontFamily(fontId);
  const format = props.format;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#000",
        fontFamily: family,
        WebkitFontSmoothing: "antialiased",
      }}
    >
      <TransitionSeries>
        {def.scenes.flatMap((scene, index) => {
          const durationInFrames = frames[index] ?? 60;
          const layout = def.layout({
            format,
            content,
            theme: props.theme,
            sceneIndex: index,
            fontId,
          });
          const Scene = def.Scene;
          const items = [
            <TransitionSeries.Sequence
              key={scene.id}
              durationInFrames={durationInFrames}
              name={scene.label}
            >
              <MotionLayer level={props.motion} durationInFrames={durationInFrames}>
                <Scene
                  layout={layout}
                  content={content}
                  theme={props.theme}
                  logo={props.logo}
                  fontFamily={family}
                  sceneIndex={index}
                  sceneDurationInFrames={durationInFrames}
                />
              </MotionLayer>
            </TransitionSeries.Sequence>,
          ];
          if (index < def.scenes.length - 1) {
            items.push(
              <React.Fragment key={`${scene.id}-transition`}>
                {presentationFor(def, index)}
              </React.Fragment>,
            );
          }
          return items;
        })}
      </TransitionSeries>
    </AbsoluteFill>
  );
};

/** Length of one template clip in frames (scene transitions overlap). */
export function templateFrames(def: TemplateDefinition, durations: number[]): number {
  const valid = durations.length === def.scenes.length ? durations : def.scenes.map((s) => s.defaultSec);
  const frames = sceneFrames(valid);
  const overlap = transitionFrames(def.transition) * Math.max(0, frames.length - 1);
  return Math.max(1, frames.reduce((a, b) => a + b, 0) - overlap);
}

/** Shared calculateMetadata for the renderer composition. */
export function calculateTemplateMetadata(
  def: TemplateDefinition,
  props: Record<string, unknown>,
) {
  const format = (props.format as FormatId | undefined) ?? "9:16";
  const spec = FORMATS[format] ?? FORMATS["9:16"];
  const rawDurations = props.sceneDurations;
  const durations =
    Array.isArray(rawDurations) && rawDurations.length === def.scenes.length
      ? (rawDurations as number[])
      : def.scenes.map((s) => s.defaultSec);
  const frames = sceneFrames(durations);
  const overlap = transitionFrames(def.transition) * Math.max(0, frames.length - 1);
  return {
    width: spec.width,
    height: spec.height,
    fps: def.fps,
    durationInFrames: Math.max(1, frames.reduce((a, b) => a + b, 0) - overlap),
  };
}

export const fontFamilies = FONTS;
