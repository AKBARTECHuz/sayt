"use client";

import { Thumbnail } from "@remotion/player";
import { ProjectVideo, type ProjectProps } from "@freus/templates/ProjectVideo";

export default function ProjectThumbInner({ project, width, height, frame, durationInFrames }: { project: ProjectProps; width: number; height: number; frame: number; durationInFrames: number }) {
  return (
    <Thumbnail
      component={ProjectVideo}
      inputProps={project}
      compositionWidth={width}
      compositionHeight={height}
      durationInFrames={Math.max(1, durationInFrames)}
      frameToDisplay={Math.min(frame, durationInFrames - 1)}
      fps={30}
      style={{ width: "100%", height: "100%" }}
    />
  );
}
