/**
 * Vitest global setup: load the content collections before any test runs.
 *
 * Tests read collections through Astro's Vite plugin, which uses the
 * development data store at .astro/data-store.json. Only `astro dev` writes
 * that file; `astro sync` writes the build cache copy instead. A fresh
 * checkout (CI) has neither, so every Journal-backed test would see no
 * entries. Sync in test mode (no network for the Atlas loader) and place the
 * store where the tests read it.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

export default function setup(): void {
  const root = process.cwd();
  process.env["ALBERTODURAN_TEST_MODE"] = "true";
  // Run the CLI in its own process: Vitest's module runner cannot load Astro's
  // Vite plugins, which use import.meta.resolve.
  execFileSync(
    process.execPath,
    [
      join(root, "node_modules", "astro", "bin", "astro.mjs"),
      "sync",
      "--silent",
    ],
    { cwd: root, stdio: "inherit" },
  );

  const built = join(root, "node_modules", ".astro", "data-store.json");
  if (!existsSync(built)) {
    throw new Error(`astro sync did not produce ${built}`);
  }
  mkdirSync(join(root, ".astro"), { recursive: true });
  copyFileSync(built, join(root, ".astro", "data-store.json"));
}
