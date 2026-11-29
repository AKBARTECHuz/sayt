"use client";

import { Player, type PlayerRef } from "@remotion/player";
import { ProjectVideo, type ProjectProps } from "@freus/templates/ProjectVideo";

export default function ProjectPlayerInner({
  project,
  width,
  height,
  durationInFrames,
  playerRef,
}: {
  project: ProjectProps;
  width: number;
  height: number;
  durationInFrames: number;
  playerRef: React.RefObject<PlayerRef | null>;
}) {
  return (
    <Player
      ref={playerRef}
      component={ProjectVideo}
      inputProps={project}
      compositionWidth={width}
      compositionHeight={height}
      durationInFrames={Math.max(1, durationInFrames)}
      fps={30}
      controls
      loop
      clickToPlay
      acknowledgeRemotionLicense
      style={{ width: "100%", height: "100%" }}
      renderLoading={() => <div className="absolute inset-0 skeleton" aria-hidden />}
    />
  );
}
