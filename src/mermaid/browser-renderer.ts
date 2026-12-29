/**
 * browser-renderer.ts — draws Mermaid diagrams during the build, in a headless
 * Chromium on the build machine.
 *
 * This is the app's render backend for bloomwright-ui's mermaidRenderer(); see
 * docs/components/MERMAID_RENDERING.md. One browser and one page serve the whole
 * build; close() ends them.
 */
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import type { chromium as Chromium } from "@playwright/test";
import type { AstroIntegration } from "astro";
import {
  RenderService,
  generateMermaidTheme,
  type MermaidPalette,
  type MermaidRenderPipeline,
  type RenderResult,
} from "bloomwright-ui/mermaid";
import { prepareChromium, type PreparedChromium } from "./chromium-setup.ts";
import {
  isComplete,
  placeholderResult,
  themeNames,
  type RenderCallbacks,
} from "./render-result.ts";

export interface PageLike {
  setContent(html: string): Promise<unknown>;
  addStyleTag(tag: { content: string }): Promise<unknown>;
  addScriptTag(tag: { content: string }): Promise<unknown>;
  evaluate(fn: unknown, arg?: unknown): Promise<unknown>;
  close(): Promise<unknown>;
}

export interface BrowserLike {
  newPage(): Promise<PageLike>;
  close(): Promise<unknown>;
}

export interface BrowserRendererOptions extends RenderCallbacks {
  prepare?: () => Promise<PreparedChromium>;
  launch?: (prepared: PreparedChromium) => Promise<BrowserLike>;
}

export type BrowserRenderPipeline = MermaidRenderPipeline & {
  /** Closes the browser. A later render starts a new one. */
  close(): Promise<void>;
};

const RENDER_TIMEOUT_MS = 20_000;
const PAGE_TIMEOUT_MS = 60_000;
const CLOSE_TIMEOUT_MS = 10_000;
/** The weights and subsets labels are measured with. */
const FONT_FILES = ["latin", "latin-ext"].flatMap((subset) =>
  [400, 600, 700].map((weight) => `${subset}-${weight}`),
);
const PAGE_HTML = `<!doctype html><html><head><meta charset="utf-8"></head><body><div id="graph"></div></body></html>`;

// The three functions below run inside the page.
/* global document, window */
const preparePageBody = async (fontFamily: string) => {
  document.body.style.fontFamily = fontFamily;
  document.body.style.margin = "0";
  document.body.style.padding = "0";
  // A font loads on first use, which would be after the first measurement.
  await Promise.all([...document.fonts].map((font) => font.load()));
};
const resetGraph = () => {
  document.body.innerHTML = '<div id="graph"></div>';
};
const renderInPage = async ({
  code,
  config,
  id,
}: {
  code: string;
  config: Record<string, unknown>;
  id: string;
}) => {
  const { mermaid } = window as unknown as {
    mermaid: {
      initialize(config: unknown): void;
      render(id: string, code: string): Promise<{ svg: string }>;
    };
  };
  mermaid.initialize(config);
  return (await mermaid.render(id, code)).svg;
};

function withTimeout<T>(work: Promise<T>, ms: number, what: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new TimeoutError(`${what} took over ${ms / 1000}s`)),
      ms,
    );
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

class TimeoutError extends Error {}

/** The Mermaid bundle and the site's text font as `@font-face` data URLs. */
async function readPageAssets() {
  const require = createRequire(path.join(process.cwd(), "package.json"));
  const fontFaces = await Promise.all(
    FONT_FILES.map(async (name) => {
      const cssPath = require.resolve(`@fontsource/inter/${name}.css`);
      const css = await readFile(cssPath, "utf-8");
      const file = path.join(
        path.dirname(cssPath),
        "files",
        `inter-${name}-normal.woff2`,
      );
      const data = (await readFile(file)).toString("base64");
      return css.replace(
        /src:[^;]+;/,
        `src: url(data:font/woff2;base64,${data}) format("woff2");`,
      );
    }),
  );
  return {
    fonts: fontFaces.join("\n"),
    mermaid: await readFile(
      require.resolve("mermaid/dist/mermaid.min.js"),
      "utf-8",
    ),
  };
}

async function launchChromium({
  executablePath,
  env,
}: PreparedChromium): Promise<BrowserLike> {
  // Loaded on first use, with require(): astro.config.mjs runs through a Vite
  // module runner that is closed by build:start, so import() fails there.
  const require = createRequire(path.join(process.cwd(), "package.json"));
  const { chromium } = require("@playwright/test") as {
    chromium: typeof Chromium;
  };
  const browser = await chromium.launch({
    executablePath,
    env,
    // Linux hinting rounds glyph widths, so labels would measure narrower than
    // they are shown and clip.
    args: ["--font-render-hinting=none"],
  });
  return browser as unknown as BrowserLike;
}

/** With a palette it themes the diagram; without one Mermaid's defaults apply. */
function mermaidConfig(
  palette: MermaidPalette | null,
  fontFamily: string,
): Record<string, unknown> {
  const theme = palette ? generateMermaidTheme(palette) : {};
  return {
    ...(palette ? { theme: "base" } : {}),
    themeVariables: { ...theme, fontFamily },
    flowchart: { htmlLabels: true, useMaxWidth: true },
    sequence: { useMaxWidth: true },
    securityLevel: "strict",
    startOnLoad: false,
  };
}

const resolveFontFamily = (themes: Map<string, MermaidPalette>): string =>
  themes.values().next().value?.fontFamily ?? "sans-serif";

export function createBrowserRenderPipeline({
  onSuccess,
  onFailure,
  prepare = prepareChromium,
  launch = launchChromium,
}: BrowserRendererOptions = {}): BrowserRenderPipeline {
  let session:
    Promise<{ browser: BrowserLike; prepared: PreparedChromium }> | undefined;
  let page: PageLike | undefined;
  // One page, so calls take turns.
  let tail: Promise<unknown> = Promise.resolve();

  const start = async () => {
    const prepared = await prepare();
    try {
      return { browser: await launch(prepared), prepared };
    } catch (err) {
      await prepared.cleanup();
      throw err;
    }
  };

  const openPage = async (fontFamily: string): Promise<PageLike> => {
    if (page) return page;
    const { browser } = await (session ??= start());
    const assets = await readPageAssets();
    const setUp = async () => {
      const opened = await browser.newPage();
      await opened.setContent(PAGE_HTML);
      await opened.addStyleTag({ content: assets.fonts });
      await opened.addScriptTag({ content: assets.mermaid });
      await opened.evaluate(preparePageBody, fontFamily);
      return opened;
    };
    page = await withTimeout(setUp(), PAGE_TIMEOUT_MS, "Setting up the page");
    return page;
  };

  /** A page that stopped answering is replaced for the next diagram. */
  const discardPage = async () => {
    const stuck = page;
    page = undefined;
    await withTimeout(
      Promise.resolve(stuck?.close()),
      CLOSE_TIMEOUT_MS,
      "Closing the page",
    ).catch(() => {});
  };

  const drawDiagram = async (
    code: string,
    themes: Map<string, MermaidPalette>,
  ): Promise<Map<string, string>> => {
    const fontFamily = resolveFontFamily(themes);
    const svgs = new Map<string, string>();

    for (const theme of themeNames(themes)) {
      const target = await openPage(fontFamily);
      const render = async () => {
        await target.evaluate(resetGraph);
        return target.evaluate(renderInPage, {
          code,
          config: mermaidConfig(themes.get(theme) ?? null, fontFamily),
          id: `res-${randomUUID()}`,
        });
      };
      try {
        const svg = await withTimeout(render(), RENDER_TIMEOUT_MS, "Rendering");
        svgs.set(theme, typeof svg === "string" ? svg : "");
      } catch (err) {
        if (err instanceof TimeoutError) await discardPage();
        throw err;
      }
    }
    return svgs;
  };

  const draw: MermaidRenderPipeline = async (diagrams, themes) => {
    const started = Date.now();
    // What bloomwright-ui gets for the diagrams that do not draw: it shows its
    // per-diagram fallback when every theme of one is a placeholder.
    const { results } = placeholderResult(diagrams, themes);
    const drawn: string[] = [];
    const failed: string[] = [];
    let reason = "";
    const fail = (id: string, err: unknown) => {
      // Playwright appends a call log and the page's stack to its messages.
      reason = `headless Chromium failed: ${(err as Error).message.split("\n")[0]}`;
      failed.push(id);
      console.warn(`[mermaid:chromium] ${id}: ${reason}`);
    };

    try {
      await openPage(resolveFontFamily(themes));
      for (const diagram of diagrams) {
        try {
          const svgs = await drawDiagram(diagram.code, themes);
          const result: RenderResult = {
            results: { [diagram.id]: svgs },
            service: RenderService.CloudflareWorker,
          };
          if (!isComplete(result, [diagram], themes)) {
            throw new Error("Mermaid returned no SVG");
          }
          results[diagram.id] = svgs;
          drawn.push(diagram.id);
        } catch (err) {
          fail(diagram.id, err);
        }
      }
    } catch (err) {
      for (const { id } of diagrams) fail(id, err);
    }

    console.log(
      `[mermaid:chromium] drew ${drawn.length} of ${diagrams.length} ` +
        `diagram(s) in ${((Date.now() - started) / 1000).toFixed(1)}s`,
    );
    if (drawn.length > 0) onSuccess?.(drawn);
    if (failed.length > 0) onFailure?.(failed, reason);

    return {
      results,
      // The service picks bloomwright-ui's SVG transform. CloudflareWorker is
      // the one for SVGs whose CSS is scoped to a per-render id and that keep
      // classDef colours, which is what Mermaid itself emits here; the
      // MermaidInk transform expects the fixed `mermaid-svg` id.
      service:
        drawn.length > 0
          ? RenderService.CloudflareWorker
          : RenderService.FailurePlaceholder,
    };
  };

  const pipeline: MermaidRenderPipeline = (diagrams, themes) => {
    const result = tail.then(() => draw(diagrams, themes));
    tail = result.catch(() => {});
    return result;
  };

  const close = async () => {
    await tail;
    const open = await session?.catch(() => undefined);
    session = undefined;
    page = undefined;
    if (!open) return;
    try {
      await withTimeout(
        Promise.resolve(open.browser.close()),
        CLOSE_TIMEOUT_MS,
        "Closing the browser",
      );
    } catch (err) {
      console.warn(`[mermaid:chromium] ${(err as Error).message}`);
    } finally {
      await open.prepared.cleanup();
    }
  };

  return Object.assign(pipeline, { close });
}

/**
 * Closes the browser once the diagram prepass is over. Register it right after
 * mermaidRenderer(): Astro awaits each build:start hook in turn, so every
 * diagram has been tried by the time this one runs. `astro dev` runs neither.
 */
export function closeAfterPrepass(pipeline?: {
  close(): Promise<void>;
}): AstroIntegration {
  return {
    name: "close-mermaid-browser",
    hooks: {
      "astro:build:start": async () => {
        await pipeline?.close();
      },
    },
  };
}
