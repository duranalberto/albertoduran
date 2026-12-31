import {
  DARK_PALETTE,
  isFallbackSvg,
  LIGHT_PALETTE,
  RenderService,
} from "bloomwright-ui/mermaid";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  closeAfterPrepass,
  createBrowserRenderPipeline,
  type BrowserRendererOptions,
} from "../../src/mermaid/browser-renderer";

const themes = new Map([
  ["light", LIGHT_PALETTE],
  ["dark", DARK_PALETTE],
]);
const diagram = (id: string, code = "flowchart LR\n  A --> B") => ({
  id,
  code,
});

interface RenderArg {
  code: string;
  id: string;
  config: Record<string, unknown>;
}

/** What Mermaid could hand back instead of a diagram. */
const BAD_ANSWERS: Record<string, unknown> = {
  "an empty SVG": "",
  "a fallback SVG": '<svg id="mermaid-error"></svg>',
  "no SVG at all": undefined,
};

let renders: RenderArg[];
let styles: string[];
let pagesOpened: number;
let pagesClosed: number;
const browserClose = vi.fn(async () => {});
const cleanup = vi.fn(async () => {});

const newPage = async () => {
  pagesOpened++;
  return {
    setContent: async () => {},
    addStyleTag: async ({ content }: { content: string }) => {
      styles.push(content);
    },
    addScriptTag: async () => {},
    evaluate: async (_fn: unknown, arg?: unknown) => {
      if (typeof arg !== "object" || arg === null || !("code" in arg)) return;
      const render = arg as RenderArg;
      renders.push(render);
      if (render.code === "bad") throw new Error("Parse error");
      if (render.code === "hang") await new Promise(() => {});
      if (render.code in BAD_ANSWERS) return BAD_ANSWERS[render.code];
      return `<svg id="${render.id}"></svg>`;
    },
    close: async () => {
      pagesClosed++;
    },
  };
};

const prepare = vi.fn(async () => ({
  executablePath: "/shell",
  env: {},
  cleanup,
}));
const launch = vi.fn(async () => ({ newPage, close: browserClose }));
const onSuccess = vi.fn();
const onFailure = vi.fn();

const create = (options: BrowserRendererOptions = {}) =>
  createBrowserRenderPipeline({
    prepare,
    launch,
    onSuccess,
    onFailure,
    ...options,
  });

beforeEach(() => {
  renders = [];
  styles = [];
  pagesOpened = 0;
  pagesClosed = 0;
  vi.clearAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
});

describe("createBrowserRenderPipeline", () => {
  it("draws every theme on one page of one browser", async () => {
    const pipeline = create();
    expect(launch).not.toHaveBeenCalled();

    await pipeline([diagram("a")], themes);
    const result = await pipeline([diagram("b")], themes);

    expect(launch).toHaveBeenCalledTimes(1);
    expect(pagesOpened).toBe(1);
    expect(renders).toHaveLength(4);
    expect(result.service).toBe(RenderService.CloudflareWorker);
    expect([...result.results["b"]!.keys()]).toEqual(["light", "dark"]);
    expect(onSuccess.mock.calls).toEqual([[["a"]], [["b"]]]);
    expect(onFailure).not.toHaveBeenCalled();
  });

  it("initializes Mermaid with strict security and the site theme", async () => {
    await create()([diagram("a")], themes);

    expect(renders[0]!.config).toMatchObject({
      securityLevel: "strict",
      startOnLoad: false,
      theme: "base",
      themeVariables: { fontFamily: "Inter, sans-serif" },
      flowchart: { htmlLabels: true, useMaxWidth: true },
      sequence: { useMaxWidth: true },
    });
  });

  it("asks for text that is readable on the page, not on the brand red", async () => {
    await create()([diagram("a")], themes);

    expect(renders).toHaveLength(2);
    for (const { config } of renders) {
      const { primaryTextColor, nodeTextColor } = config[
        "themeVariables"
      ] as Record<string, string>;
      expect(nodeTextColor).toBeTruthy();
      expect(primaryTextColor).toBe(nodeTextColor);
    }
  });

  it.each(Object.keys(BAD_ANSWERS))(
    "treats %s as a failure",
    async (answer) => {
      const result = await create()([diagram("a", answer)], themes);

      expect(result.service).toBe(RenderService.FailurePlaceholder);
      expect(onFailure.mock.calls[0]![0]).toEqual(["a"]);
      expect(onSuccess).not.toHaveBeenCalled();
    },
  );

  it("returns cache-safe placeholders for every theme of every failure", async () => {
    const result = await create()(
      [diagram("a", "bad"), diagram("b", "bad")],
      themes,
    );

    expect(onFailure.mock.calls[0]![0]).toEqual(["a", "b"]);
    for (const id of ["a", "b"]) {
      const perTheme = result.results[id]!;
      expect([...perTheme.keys()]).toEqual(["light", "dark"]);
      for (const svg of perTheme.values()) {
        // bloomwright-ui must recognize it so a failed render is never cached.
        expect(isFallbackSvg(svg)).toBe(true);
      }
    }
  });

  it("embeds Inter in the weights and subsets the labels need", async () => {
    await create()([diagram("a")], themes);

    const css = styles.join("\n");
    expect(css.match(/@font-face/g)).toHaveLength(6);
    expect(css.match(/url\(data:font\/woff2;base64,/g)).toHaveLength(6);
    expect(css).toContain("unicode-range");
    expect(css).not.toContain("./files/");
  });

  it("reports only the diagram that would not draw", async () => {
    const result = await create()(
      [diagram("a"), diagram("broken", "bad"), diagram("c")],
      themes,
    );

    expect(onSuccess).toHaveBeenCalledWith(["a", "c"]);
    expect(onFailure).toHaveBeenCalledTimes(1);
    expect(onFailure.mock.calls[0]![0]).toEqual(["broken"]);
    expect(onFailure.mock.calls[0]![1]).toContain("Parse error");
    expect(result.service).toBe(RenderService.CloudflareWorker);
    expect(isFallbackSvg(result.results["broken"]!.get("dark")!)).toBe(true);
    expect(isFallbackSvg(result.results["c"]!.get("dark")!)).toBe(false);
  });

  it("gives up on a render after 20 seconds and continues on a new page", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const pending = create()([diagram("slow", "hang"), diagram("a")], themes);
    let done = false;
    void pending.then(() => (done = true));

    await vi.waitFor(() => expect(renders).toHaveLength(1));
    await vi.advanceTimersByTimeAsync(19_999);
    expect(onFailure).not.toHaveBeenCalled();
    expect(renders).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    await vi.waitFor(() => expect(done).toBe(true));

    expect(onFailure.mock.calls[0]![0]).toEqual(["slow"]);
    expect(onSuccess).toHaveBeenCalledWith(["a"]);
    expect(pagesOpened).toBe(2);
    expect(pagesClosed).toBe(1);
  });

  it("returns placeholders when the browser cannot start, and tries once", async () => {
    launch.mockRejectedValueOnce(new Error("no browser"));
    const pipeline = create();

    const result = await pipeline([diagram("a")], themes);
    await pipeline([diagram("b")], themes);

    expect(result.service).toBe(RenderService.FailurePlaceholder);
    expect(onFailure.mock.calls.map(([ids]) => ids)).toEqual([["a"], ["b"]]);
    expect(launch).toHaveBeenCalledTimes(1);
    await pipeline.close();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it("closes the browser and removes its files after drawing", async () => {
    const pipeline = create();
    await pipeline([diagram("a")], themes);
    expect(browserClose).not.toHaveBeenCalled();

    await pipeline.close();
    await pipeline.close();

    expect(browserClose).toHaveBeenCalledTimes(1);
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it("closes the browser after failed renders", async () => {
    const pipeline = create();
    await pipeline([diagram("broken", "bad")], themes);

    await pipeline.close();

    expect(browserClose).toHaveBeenCalledTimes(1);
  });

  it("has nothing to close when it never drew", async () => {
    await create().close();

    expect(browserClose).not.toHaveBeenCalled();
    expect(prepare).not.toHaveBeenCalled();
  });
});

describe("closeAfterPrepass", () => {
  it("closes the pipeline once the prepass is over", async () => {
    const close = vi.fn(async () => {});

    const { hooks } = closeAfterPrepass({ close });
    await (hooks as Record<string, () => Promise<void>>)[
      "astro:build:start"
    ]!();

    expect(close).toHaveBeenCalledTimes(1);
  });

  it("does nothing without a pipeline", async () => {
    const { hooks } = closeAfterPrepass(undefined);

    await (hooks as Record<string, () => Promise<void>>)[
      "astro:build:start"
    ]!();
  });
});
