"use client";

import { Player, type PlayerRef } from "@remotion/player";
import { TemplateVideo } from "@freus/templates/TemplateVideo";
import type { FormatId, FontId, TemplateContent, Theme } from "@freus/templates";

export interface PlayerInnerProps {
  templateId: string;
  format: FormatId;
  content: TemplateContent;
  theme: Theme;
  fontId: FontId;
  logo: string | null;
  sceneDurations: number[];
  durationInFrames: number;
  width: number;
  height: number;
  controls?: boolean;
  autoPlay?: boolean;
  loop?: boolean;
  muted?: boolean;
  initialFrame?: number;
  className?: string;
  playerRef?: React.RefObject<PlayerRef | null>;
}

export default function PlayerInner({
  templateId,
  format,
  content,
  theme,
  fontId,
  logo,
  sceneDurations,
  durationInFrames,
  width,
  height,
  controls = false,
  autoPlay = false,
  loop = true,
  muted = true,
  initialFrame = 0,
  className,
  playerRef,
}: PlayerInnerProps) {
  return (
    <Player
      component={TemplateVideo}
      inputProps={{
        templateId,
        format,
        content,
        theme,
        fontId,
        logo,
        sceneDurations,
      }}
      compositionWidth={width}
      compositionHeight={height}
      durationInFrames={durationInFrames}
      fps={30}
      controls={controls}
      autoPlay={autoPlay}
      loop={loop}
      initiallyMuted={muted}
      initialFrame={initialFrame}
      acknowledgeRemotionLicense
      ref={playerRef}
      className={className}
      style={{ width: "100%", height: "100%" }}
      renderLoading={() => <div className="absolute inset-0 skeleton" aria-hidden />}
    />
  );
}
