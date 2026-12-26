import type { ProjectStackIconKey } from "@data/icons";
import type { ProjectVisualId } from "@data/project_visuals";
import type { ImageMetadata } from "astro";

export interface ProjectFact {
  label: string;
  value: string;
}

/** Without an icon, a monogram renders. */
export interface ProjectTech {
  label: string;
  icon?: ProjectStackIconKey;
  monogram?: string;
}

export interface ProjectLinks {
  githubUrl?: string;
  liveUrl?: string;
  journalId?: string;
}

/** "How it is built" shows at most four facts. */
export type ProjectFacts =
  | readonly []
  | readonly [ProjectFact]
  | readonly [ProjectFact, ProjectFact]
  | readonly [ProjectFact, ProjectFact, ProjectFact]
  | readonly [ProjectFact, ProjectFact, ProjectFact, ProjectFact];

export type ProjectFigure =
  | {
      kind: "image";
      image: ImageMetadata;
      alt: string;
      /** Which end of a tall screenshot the 16:10 frame keeps. Default: top. */
      position?: "top" | "bottom";
      /** True for a screen that is not on the live site: no address bar. */
      offSite?: boolean;
    }
  | { kind: "visual"; visual: ProjectVisualId };

export interface ProjectFeature {
  title: string;
  body: string;
  figure: ProjectFigure;
}

/** The non-technical story told above the technical sections. */
export interface ProjectLanding {
  /** One plain sentence, at most 120 characters. */
  promise: string;
  hero: ProjectFigure;
  /** A phone screenshot laid over the hero image. */
  phone?: { image: ImageMetadata; alt: string };
  /** `note` is a second, quieter paragraph, such as where the name comes from. */
  problem: { title: string; body: string; note?: string };
  features: readonly [ProjectFeature, ProjectFeature, ProjectFeature];
  /** 3 to 5. */
  steps: readonly { title: string; body: string }[];
  /** 1 to 3, shown in the hero. */
  proof: readonly ProjectFact[];
  /** Further screens worth seeing. */
  tour?: readonly ProjectFeature[];
  /** "How it is built": open text above the collapsed technical sections. */
  engineering?: {
    body: string;
    /** Each links to the collapsed section or article that explains it. */
    decisions: readonly { title: string; body: string; href: string }[];
  };
  /** Colour of the large numerals, per theme. */
  accent?: { light: string; dark: string };
}

export interface ProjectPageConfig {
  title: string;
  description: string;
  image: ImageMetadata;
  imageAlt: string;
  facts?: ProjectFacts;
  links?: ProjectLinks;
  /** Shown as the "Built with" grid under the hero image. */
  stack?: readonly ProjectTech[];
  /** Search snippet: the description if it fits, else the catalog tagline. */
  metaDescription?: string;
  landing: ProjectLanding;
}
