/**
 * Fails the build when a diagram could not be drawn, or was drawn but has no
 * published SVG files.
 *
 * bloomwright-ui catches anything the pipeline throws and ships placeholders,
 * so the pipeline records the failures here (`onFailure`) and the integration
 * throws from its build hooks. Register it right after mermaidRenderer(): its
 * build:start then runs once every diagram has been tried, before any page or
 * image is made. `astro dev` runs neither hook.
 *
 * bloomwright-ui also ships a placeholder when it cannot transform a returned
 * SVG, without telling the pipeline. build:done therefore checks that every
 * drawn diagram (`onSuccess`) has its light and dark files.
 */
import type { AstroIntegration } from "astro";
import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** The drawn ids lacking `<id>-<key>.svg` or `<id>-<key>-dark.svg`. */
function unpublished(ids: Set<string>, outDir: URL): string[] {
  const folder = fileURLToPath(new URL("_app/mermaid/", outDir));
  const files = existsSync(folder) ? readdirSync(folder) : [];

  return [...ids].filter((id) => {
    const suffixes = files
      .filter((file) => file.startsWith(`${id}-`))
      .map((file) => file.slice(id.length + 1));
    return !(
      suffixes.some((s) => /^[^-]+\.svg$/.test(s)) &&
      suffixes.some((s) => /^[^-]+-dark\.svg$/.test(s))
    );
  });
}

export function requireDiagrams() {
  const drawnIds = new Set<string>();
  const failedIds = new Set<string>();
  let lastReason = "";

  const check = () => {
    if (failedIds.size === 0) return;
    throw new Error(
      `${failedIds.size} Mermaid diagram(s) could not be drawn: ` +
        `${[...failedIds].join(", ")}. Last reason: ${lastReason}. ` +
        "Rerun the build to retry them if Chromium failed to download or " +
        "start; otherwise fix the diagrams named here.",
    );
  };

  const checkPublished = (outDir: URL) => {
    const missing = unpublished(drawnIds, outDir);
    if (missing.length === 0) return;
    throw new Error(
      `${missing.length} Mermaid diagram(s) were drawn but not published: ` +
        `${missing.join(", ")}. Check the log for the transform error.`,
    );
  };

  return {
    onSuccess(ids: string[]): void {
      for (const id of ids) drawnIds.add(id);
    },
    onFailure(ids: string[], reason: string): void {
      for (const id of ids) failedIds.add(id);
      lastReason = reason;
    },
    integration: {
      name: "require-diagrams",
      hooks: {
        "astro:build:start": check,
        "astro:build:done": (options: { dir: URL }) => {
          check();
          // Nothing rendered (all cached, or fixtures): nothing to look for.
          if (drawnIds.size > 0) checkPublished(options.dir);
        },
      },
    } satisfies AstroIntegration,
  };
}
