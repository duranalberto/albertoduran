import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { requireDiagrams } from "../../src/integrations/require-diagrams";

type Gate = ReturnType<typeof requireDiagrams>;
const HOOKS = ["astro:build:start", "astro:build:done"] as const;
const runHook = (gate: Gate, name: (typeof HOOKS)[number]) =>
  (gate.integration.hooks[name] as () => void)();

describe("requireDiagrams", () => {
  it.each(HOOKS)("lets %s pass when every diagram drew", (hook) => {
    expect(() => runHook(requireDiagrams(), hook)).not.toThrow();
  });

  it.each(HOOKS)("fails %s when a diagram could not be drawn", (hook) => {
    const gate = requireDiagrams();
    gate.onFailure(["a1", "b2"], "first outage");
    gate.onFailure(["c3", "a1"], "render timed out");

    let message = "";
    try {
      runHook(gate, hook);
    } catch (err) {
      message = (err as Error).message;
    }

    expect(message).toContain("3 Mermaid diagram(s) could not be drawn");
    expect(message).toContain("a1, b2, c3");
    expect(message).toContain("Last reason: render timed out");
    expect(message).not.toContain("first outage");
    expect(message).toContain("Rerun the build to retry them");
  });

  it("hooks the build only, so astro dev is unaffected", () => {
    expect(Object.keys(requireDiagrams().integration.hooks)).toEqual([
      ...HOOKS,
    ]);
  });
});

describe("requireDiagrams published assets", () => {
  let outDir: string;

  beforeEach(() => {
    outDir = mkdtempSync(path.join(tmpdir(), "require-diagrams-"));
  });
  afterEach(() => {
    rmSync(outDir, { recursive: true, force: true });
  });

  const publish = (...names: string[]) => {
    const folder = path.join(outDir, "_app", "mermaid");
    mkdirSync(folder, { recursive: true });
    for (const name of names) writeFileSync(path.join(folder, name), "<svg/>");
  };
  const done = (gate: Gate) => {
    const dir = pathToFileURL(`${outDir}${path.sep}`);
    (gate.integration.hooks["astro:build:done"] as (o: { dir: URL }) => void)({
      dir,
    });
  };

  it("passes when every drawn diagram has both files", () => {
    const gate = requireDiagrams();
    gate.onSuccess(["a1", "b2"]);
    publish("a1-f00.svg", "a1-f00-dark.svg", "b2-f00.svg", "b2-f00-dark.svg");

    expect(() => done(gate)).not.toThrow();
  });

  it.each([
    ["light", "a1-f00-dark.svg"],
    ["dark", "a1-f00.svg"],
  ])("fails when the %s file is missing", (_theme, only) => {
    const gate = requireDiagrams();
    gate.onSuccess(["a1", "b2"]);
    publish(only, "b2-f00.svg", "b2-f00-dark.svg");

    expect(() => done(gate)).toThrow(
      "1 Mermaid diagram(s) were drawn but not published: a1. " +
        "Check the log for the transform error.",
    );
  });

  it("fails when diagrams were drawn and no folder was written", () => {
    const gate = requireDiagrams();
    gate.onSuccess(["a1", "b2"]);
    gate.onSuccess(["a1"]);

    expect(() => done(gate)).toThrow(
      "2 Mermaid diagram(s) were drawn but not published: a1, b2.",
    );
  });

  it("passes when nothing was rendered and the folder is absent", () => {
    expect(() => done(requireDiagrams())).not.toThrow();
  });

  it("reports an undrawn diagram first", () => {
    const gate = requireDiagrams();
    gate.onSuccess(["a1"]);
    gate.onFailure(["b2"], "render timed out");

    expect(() => done(gate)).toThrow("could not be drawn: b2");
  });
});
