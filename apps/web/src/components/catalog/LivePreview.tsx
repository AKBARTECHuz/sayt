"use client";

import dynamic from "next/dynamic";
import type { PlayerRef } from "@remotion/player";
import type { FormatId } from "@freus/templates";
import { totalFramesOf } from "@/lib/templates";
import type { TemplateMeta } from "@/lib/types";

const PlayerInner = dynamic(() => import("../PlayerInner"), {
  ssr: false,
  loading: () => null,
});

export const FORMAT_SIZE: Record<FormatId, { width: number; height: number }> = {
  "16:9": { width: 1920, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
  "1:1": { width: 1080, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
};

export function demoTiming(template: TemplateMeta) {
  const durations = template.scenes.map((scene) => scene.defaultSec);
  return { durations, frames: totalFramesOf(durations, template.transitionFrames) };
}

/** The real template, rendered live in the browser with its demo content. */
export function LivePreview({
  template,
  format = "16:9",
  controls = false,
  autoPlay = true,
  loop = true,
  playerRef,
  className = "absolute inset-0",
}: {
  template: TemplateMeta;
  format?: FormatId;
  controls?: boolean;
  autoPlay?: boolean;
  loop?: boolean;
  playerRef?: React.RefObject<PlayerRef | null>;
  className?: string;
}) {
  const { durations, frames } = demoTiming(template);
  const size = FORMAT_SIZE[format];
  return (
    <div className={className}>
      <PlayerInner
        templateId={template.id}
        format={format}
        content={template.demoData}
        theme={template.theme}
        fontId={template.catalog.defaultFontId}
        logo={null}
        sceneDurations={durations}
        durationInFrames={frames}
        width={size.width}
        height={size.height}
        controls={controls}
        autoPlay={autoPlay}
        loop={loop}
        muted
        playerRef={playerRef}
        className="h-full w-full"
      />
    </div>
  );
}
