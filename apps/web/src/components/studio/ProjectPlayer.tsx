"use client";

import dynamic from "next/dynamic";
import type { PlayerRef } from "@remotion/player";
import type { ProjectProps } from "@freus/templates/ProjectVideo";

const Inner = dynamic(() => import("./ProjectPlayerInner"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 skeleton" aria-hidden />,
});

export const FORMAT_SIZE = {
  "9:16": { width: 1080, height: 1920 },
  "16:9": { width: 1920, height: 1080 },
  "1:1": { width: 1080, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
} as const;

export function ProjectPlayer({
  project,
  durationInFrames,
  playerRef,
}: {
  project: ProjectProps;
  durationInFrames: number;
  playerRef: React.RefObject<PlayerRef | null>;
}) {
  const size = FORMAT_SIZE[project.format];
  return (
    <div
      className="player-shell relative mx-auto w-full overflow-hidden rounded-[12px] bg-black"
      style={{ aspectRatio: `${size.width} / ${size.height}`, maxWidth: project.format === "9:16" ? 340 : project.format === "4:5" ? 420 : "100%" }}
    >
      <Inner project={project} width={size.width} height={size.height} durationInFrames={durationInFrames} playerRef={playerRef} />
    </div>
  );
}
