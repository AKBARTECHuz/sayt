import React from "react";
import { AbsoluteFill } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { TemplateVideo, templateFrames } from "./TemplateVideo";
import { getTemplate } from "./registry";
import type { FontId, FormatId, MotionLevel, TemplateContent, Theme } from "./types";

/** One template inside a multi-clip project. */
export type ProjectClip = {
  id: string;
  templateId: string;
  content: TemplateContent;
  sceneDurations: number[];
  /** Per-clip look when the brand lock is off; otherwise the project's. */
  theme?: Theme;
  fontId?: FontId;
};

/** A whole video: several templates in sequence sharing one brand. */
export type ProjectProps = {
  format: FormatId;
  theme: Theme;
  fontId: FontId;
  logo: string | null;
  motion: MotionLevel;
  clips: ProjectClip[];
};

/** Cross-fade between clips, in frames. */
export const CLIP_TRANSITION_FRAMES = 14;

export function clipFrames(clip: ProjectClip): number {
  const def = getTemplate(clip.templateId);
  if (!def) return 1;
  return templateFrames(def, clip.sceneDurations);
}

export function projectFrames(clips: ProjectClip[]): number {
  const valid = clips.filter((clip) => getTemplate(clip.templateId));
  if (valid.length === 0) return 30;
  const sum = valid.reduce((total, clip) => total + clipFrames(clip), 0);
  return Math.max(1, sum - CLIP_TRANSITION_FRAMES * (valid.length - 1));
}

/** Frame at which each clip starts on the project timeline. */
export function clipStarts(clips: ProjectClip[]): number[] {
  const starts: number[] = [];
  let at = 0;
  for (const clip of clips) {
    starts.push(at);
    at += clipFrames(clip) - CLIP_TRANSITION_FRAMES;
  }
  return starts;
}

export const ProjectVideo: React.FC<ProjectProps> = (props) => {
  const clips = props.clips.filter((clip) => getTemplate(clip.templateId));
  if (clips.length === 0) return <AbsoluteFill style={{ backgroundColor: "#000" }} />;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <TransitionSeries>
        {clips.flatMap((clip, index) => {
          const items = [
            <TransitionSeries.Sequence key={clip.id} durationInFrames={clipFrames(clip)} name={clip.templateId}>
              <TemplateVideo
                templateId={clip.templateId}
                format={props.format}
                content={clip.content}
                theme={clip.theme ?? props.theme}
                fontId={clip.fontId ?? props.fontId}
                logo={props.logo}
                sceneDurations={clip.sceneDurations}
                motion={props.motion}
              />
            </TransitionSeries.Sequence>,
          ];
          if (index < clips.length - 1) {
            items.push(
              <TransitionSeries.Transition
                key={`${clip.id}-x`}
                presentation={fade()}
                timing={linearTiming({ durationInFrames: CLIP_TRANSITION_FRAMES })}
              />,
            );
          }
          return items;
        })}
      </TransitionSeries>
    </AbsoluteFill>
  );
};
