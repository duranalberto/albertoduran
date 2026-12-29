/**
 * render-result.ts — what a render pipeline owes bloomwright-ui and
 * requireDiagrams(): which themes to draw, the completeness check, the
 * placeholders and the callbacks.
 */
import {
  RenderService,
  isFallbackSvg,
  type MermaidPalette,
  type RenderResult,
} from "bloomwright-ui/mermaid";

export interface RenderCallbacks {
  /** Called with the diagrams that were drawn. */
  onSuccess?: (ids: string[]) => void;
  /** Called with the diagrams that could not be drawn. */
  onFailure?: (ids: string[], reason: string) => void;
}

export const themeNames = (themes: Map<string, MermaidPalette>): string[] =>
  themes.size > 0 ? [...themes.keys()] : ["default"];

/** Whether every diagram has a real SVG for every theme. */
export function isComplete(
  { results }: RenderResult,
  diagrams: Array<{ id: string }>,
  themes: Map<string, MermaidPalette>,
): boolean {
  return diagrams.every(({ id }) =>
    themeNames(themes).every((theme) => {
      const svg = results[id]?.get(theme);
      return !!svg && !isFallbackSvg(svg);
    }),
  );
}

const PLACEHOLDER_SVG = `<svg id="mermaid-placeholder" viewBox="0 0 200 60" xmlns="http://www.w3.org/2000/svg">
  <rect width="200" height="60" fill="none" stroke="#ccc" stroke-width="1" rx="4"/>
  <text x="100" y="34" text-anchor="middle" font-size="12" fill="#999" font-family="sans-serif">Diagram unavailable</text>
</svg>`;

/** Placeholder SVGs for every theme of every diagram. */
export function placeholderResult(
  diagrams: Array<{ id: string }>,
  themes: Map<string, MermaidPalette>,
): RenderResult {
  const results: Record<string, Map<string, string>> = {};
  for (const d of diagrams) {
    results[d.id] = new Map(
      themeNames(themes).map((theme) => [theme, PLACEHOLDER_SVG]),
    );
  }
  return { results, service: RenderService.FailurePlaceholder };
}
