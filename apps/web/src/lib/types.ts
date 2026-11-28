import type {
  CatalogInfo,
  FieldDef,
  FormatId,
  SceneSpec,
  TemplateContent,
  Theme,
} from "@freus/templates";

/** Serializable slice of a TemplateDefinition — safe to pass to client components. */
export interface TemplateMeta {
  id: string;
  name: string;
  category: string;
  description: string;
  tags: string[];
  formats: FormatId[];
  defaultDurationSec: number;
  minDurationSec: number;
  maxDurationSec: number;
  scenes: SceneSpec[];
  fields: FieldDef[];
  demoData: TemplateContent;
  stressData: TemplateContent;
  thumbnailFrame: number;
  theme: Theme;
  renderCost: "unmeasured";
  transitionFrames: number;
  catalog: CatalogInfo;
  media: { poster: string; preview: string | null; hd: string | null };
}
