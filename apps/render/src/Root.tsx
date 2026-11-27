import React from "react";
import { Composition } from "remotion";
import {
  DEFAULT_THEME,
  TEMPLATES,
  TemplateVideo,
  calculateTemplateMetadata,
} from "@freus/templates";
import type { RenderProps } from "@freus/templates";

export const RemotionRoot: React.FC = () => (
  <>
    {TEMPLATES.map((template) => {
      const props: RenderProps = {
        templateId: template.id,
        format: "9:16",
        content: template.demoData,
        theme: template.defaultTheme ?? DEFAULT_THEME,
        fontId: "inter",
        logo: null,
        sceneDurations: template.scenes.map((scene) => scene.defaultSec),
      };
      return (
        <Composition
          key={template.id}
          id={template.id}
          component={TemplateVideo as unknown as React.ComponentType<Record<string, unknown>>}
          defaultProps={props}
          fps={template.fps}
          width={1080}
          height={1920}
          durationInFrames={300}
          calculateMetadata={({ props: resolved }) =>
            calculateTemplateMetadata(template, resolved as Record<string, unknown>)
          }
        />
      );
    })}
  </>
);
