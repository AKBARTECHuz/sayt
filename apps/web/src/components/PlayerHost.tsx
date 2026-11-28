"use client";

import dynamic from "next/dynamic";
import type { PlayerRef } from "@remotion/player";
import type { FormatId, FontId, TemplateContent, Theme } from "@freus/templates";

const PlayerInner = dynamic(() => import("./PlayerInner"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 skeleton" aria-hidden />,
});

export interface PlayerHostProps {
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
  label: string;
  playerRef?: React.RefObject<PlayerRef | null>;
}

/** Aspect-correct frame around the Remotion player. */
export function PlayerHost({ width, height, label, ...props }: PlayerHostProps) {
  return (
    <div
      className="player-shell relative w-full"
      style={{ aspectRatio: `${width} / ${height}` }}
      role="img"
      aria-label={label}
    >
      <PlayerInner {...props} width={width} height={height} className="h-full w-full" />
      {props.initialFrame !== undefined && !props.controls ? (
        <span className="demo-badge">NAMUNA</span>
      ) : null}
    </div>
  );
}
