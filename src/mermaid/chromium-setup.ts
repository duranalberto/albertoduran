/**
 * chromium-setup.ts — makes Playwright's headless shell runnable for the build.
 *
 * Cloudflare Workers Builds (Ubuntu 24.04, no root) lacks some of the libraries
 * Chromium links against, and a colour emoji font. Both are fetched with
 * `apt-get download` into a private temp dir and unpacked there; nothing is
 * installed on the machine. macOS needs only the browser itself.
 *
 * The downloads are retried, and the whole setup has a deadline well inside the
 * build's own (buildKeepAlive in astro.config.mjs).
 */
import { execFile } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout } from "node:timers/promises";
import { promisify } from "node:util";

export type Exec = (
  file: string,
  args: string[],
  options: { env: Record<string, string>; cwd?: string; timeout: number },
) => Promise<{ stdout: string; stderr: string }>;

export interface PrepareOptions {
  exec?: Exec;
  platform?: NodeJS.Platform;
  env?: NodeJS.ProcessEnv;
  /** Where the private temp dir is created. */
  tmpRoot?: string;
  /** The system fontconfig file to keep using. */
  fontsConf?: string;
  now?: () => number;
  sleep?: (ms: number) => Promise<unknown>;
}

export interface PreparedChromium {
  executablePath: string;
  /** The whole environment to launch the browser with. */
  env: Record<string, string>;
  /** Removes the unpacked libraries. Call after the browser has closed. */
  cleanup(): Promise<void>;
}

const CHILD_TIMEOUT_MS = 3 * 60_000;
const KILL_GRACE_MS = 5_000;
const SETUP_DEADLINE_MS = 8 * 60_000;
/** Waits between download attempts; one more attempt than there are waits. */
const RETRY_WAITS_MS = [5_000, 15_000];
const LIBRARY_PACKAGES = [
  "libnss3",
  "libnspr4",
  "libatk1.0-0t64",
  "libatk-bridge2.0-0t64",
  "libatspi2.0-0t64",
  "libdbus-1-3",
  "libxcomposite1",
  "libxdamage1",
  "libxfixes3",
  "libxrandr2",
  "libxkbcommon0",
  "libasound2t64",
  "libxi6",
  "libcups2t64",
  "libavahi-client3",
  "libavahi-common3",
  "libpango-1.0-0",
  "libcairo2",
];
const EMOJI_PACKAGE = "fonts-noto-color-emoji";
const BINARY_NAMES = new Set(["chrome-headless-shell", "headless_shell"]);

const execFileAsync = promisify(execFile);
const runProcess: Exec = (file, args, options) =>
  execFileAsync(file, args, {
    ...options,
    killSignal: "SIGKILL",
    maxBuffer: 16 * 1024 * 1024,
  });

const log = (message: string) => console.log(`[mermaid:chromium] ${message}`);
const seconds = (since: number) =>
  `${((Date.now() - since) / 1000).toFixed(1)}s`;

class DeadlineError extends Error {}

/** The line of a failed child process that says what went wrong. */
function reasonOf(err: unknown): string {
  const { stderr, killed, message } = err as Error & {
    stderr?: string;
    killed?: boolean;
  };
  if (killed) return "timed out";
  const lines = (stderr ?? "").trim().split("\n");
  return (
    lines.findLast((line) => line.startsWith("E:")) ||
    lines.at(-1) ||
    message.split("\n")[0]!
  );
}

/**
 * execFile's timeout kills the child, but its promise waits for the pipes to
 * close, which a surviving grandchild can prevent.
 */
function giveUpAfter<T>(ms: number, work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof globalThis.setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = globalThis.setTimeout(
      () => reject(Object.assign(new Error("timed out"), { killed: true })),
      ms,
    );
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/**
 * Runs child processes that all share one deadline. Each gets three minutes,
 * or what is left of the setup's time.
 */
function createRunner(
  exec: Exec,
  env: Record<string, string>,
  now: () => number,
  sleep: (ms: number) => Promise<unknown>,
) {
  const deadline = now() + SETUP_DEADLINE_MS;
  const outOfTime = (detail = "") =>
    new DeadlineError(
      `Chromium setup took over ${SETUP_DEADLINE_MS / 60_000} minutes${detail}`,
    );

  const run = (file: string, args: string[], cwd?: string) => {
    const remaining = deadline - now();
    if (remaining <= 0) return Promise.reject(outOfTime());
    const timeout = Math.min(CHILD_TIMEOUT_MS, remaining);
    return giveUpAfter(
      timeout + KILL_GRACE_MS,
      exec(file, args, { env, timeout, ...(cwd ? { cwd } : {}) }),
    );
  };

  const retry = async <T>(what: string, attempt: () => Promise<T>) => {
    for (let number = 1; ; number++) {
      try {
        return await attempt();
      } catch (err) {
        if (err instanceof DeadlineError) throw err;
        const reason = reasonOf(err);
        const wait = RETRY_WAITS_MS[number - 1];
        if (wait === undefined) {
          throw new Error(
            `${what} failed after ${number} attempts: ${reason}`,
            { cause: err },
          );
        }
        if (now() + wait >= deadline) {
          throw outOfTime(`; ${what} last failed with: ${reason}`);
        }
        log(
          `${what} failed (attempt ${number} of ${RETRY_WAITS_MS.length + 1}), ` +
            `retrying in ${wait / 1000}s: ${reason}`,
        );
        await sleep(wait);
      }
    }
  };

  return { run, retry };
}

type Runner = ReturnType<typeof createRunner>;

/** The libraries `ldd` reported as not found. */
export function parseMissingLibraries(ldd: string): string[] {
  const matches = ldd.matchAll(/^\s*(\S+) => not found/gm);
  return [...new Set([...matches].map((match) => match[1]!))];
}

/** The headless shell inside a Playwright install dir, when fully installed. */
function findShell(installDir: string): string | undefined {
  if (!existsSync(path.join(installDir, "INSTALLATION_COMPLETE"))) return;
  for (const folder of readdirSync(installDir, { withFileTypes: true })) {
    if (!folder.isDirectory()) continue;
    const dir = path.join(installDir, folder.name);
    const binary = readdirSync(dir).find((name) => BINARY_NAMES.has(name));
    if (binary) return path.join(dir, binary);
  }
  return;
}

async function installShell({ run, retry }: Runner): Promise<string> {
  const require = createRequire(path.join(process.cwd(), "package.json"));
  const cli = require.resolve("@playwright/test/cli");
  const playwright = (...args: string[]) =>
    run(process.execPath, [cli, "install", ...args, "chromium"]);

  const { stdout } = await playwright("--only-shell", "--dry-run");
  const installDir = stdout
    .match(/chromium-headless-shell v\d+\)\s+Install location:\s*(.+)/)?.[1]
    ?.trim();
  if (!installDir) {
    throw new Error(`Playwright did not say where its headless shell goes`);
  }

  const existing = findShell(installDir);
  if (existing) return existing;

  const started = Date.now();
  const shell = await retry("Installing the headless shell", async () => {
    await playwright("--only-shell");
    const installed = findShell(installDir);
    if (!installed) throw new Error(`no headless shell in ${installDir}`);
    return installed;
  });
  log(`installed the headless shell in ${seconds(started)}`);
  return shell;
}

/** Downloads Debian packages without root and unpacks them into `<dir>/root`. */
async function unpackPackages(
  { run, retry }: Runner,
  dir: string,
  packages: string[],
): Promise<string> {
  const lists = path.join(dir, "lists");
  const cache = path.join(dir, "cache");
  const debs = path.join(dir, "debs");
  const root = path.join(dir, "root");
  await Promise.all(
    [
      path.join(lists, "partial"),
      path.join(cache, "archives", "partial"),
      root,
    ].map((folder) => mkdir(folder, { recursive: true })),
  );

  const apt = (...args: string[]) =>
    run(
      "apt-get",
      [
        "-o",
        `Dir::State::Lists=${lists}`,
        "-o",
        `Dir::Cache=${cache}`,
        "-o",
        "Debug::NoLocking=1",
        ...args,
      ],
      debs,
    );
  await mkdir(debs, { recursive: true });
  // Without Error-Mode, a mirror that fails is a warning and exit code 0.
  await retry("apt-get update", () =>
    apt("-o", "APT::Update::Error-Mode=any", "update"),
  );
  await retry("apt-get download", async () => {
    // A failed attempt can leave partial files.
    await rm(debs, { recursive: true, force: true });
    await mkdir(debs);
    await apt("download", ...packages);
  });

  for (const file of readdirSync(debs)) {
    await run("dpkg-deb", ["-x", path.join(debs, file), root]);
  }
  return root;
}

/** The multiarch library folders of an unpacked root. */
function libraryDirs(root: string): string[] {
  return ["usr/lib", "lib"]
    .map((folder) => path.join(root, folder))
    .filter((folder) => existsSync(folder))
    .flatMap((folder) =>
      readdirSync(folder)
        .filter((name) => name.endsWith("-linux-gnu"))
        .map((name) => path.join(folder, name)),
    );
}

function fontconfigXml(
  fontDir: string,
  cacheDir: string,
  systemConf: string,
): string {
  const include = existsSync(systemConf)
    ? `  <include ignore_missing="yes">${systemConf}</include>\n`
    : "";
  return (
    `<?xml version="1.0"?>\n<!DOCTYPE fontconfig SYSTEM "fonts.dtd">\n` +
    `<fontconfig>\n${include}  <dir>${fontDir}</dir>\n` +
    `  <cachedir>${cacheDir}</cachedir>\n</fontconfig>\n`
  );
}

async function hasEmojiFont({ run }: Runner): Promise<boolean> {
  try {
    const { stdout } = await run("fc-list", [":color=true", "family"]);
    return /emoji/i.test(stdout);
  } catch (err) {
    if (err instanceof DeadlineError) throw err;
    // No fc-list: assume there is no emoji font.
    return false;
  }
}

export async function prepareChromium({
  exec = runProcess,
  platform = process.platform,
  env: baseEnv = process.env,
  tmpRoot = tmpdir(),
  fontsConf = "/etc/fonts/fonts.conf",
  now = Date.now,
  sleep = setTimeout,
}: PrepareOptions = {}): Promise<PreparedChromium> {
  const env = Object.fromEntries(
    Object.entries(baseEnv).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  );
  const runner = createRunner(exec, env, now, sleep);
  const executablePath = await installShell(runner);
  const prepared = { executablePath, env, cleanup: async () => {} };
  if (platform !== "linux") return prepared;

  const missingLibraries = async () => {
    const { stdout } = await runner.run("ldd", [executablePath]);
    return parseMissingLibraries(stdout);
  };
  const missing = await missingLibraries();
  const needsEmoji = !(await hasEmojiFont(runner));
  if (missing.length === 0 && !needsEmoji) return prepared;

  const unpacking = Date.now();
  const dir = await mkdtemp(path.join(tmpRoot, "mermaid-chromium-"));
  const cleanup = () => rm(dir, { recursive: true, force: true });
  try {
    const root = await unpackPackages(runner, dir, [
      ...(missing.length > 0 ? LIBRARY_PACKAGES : []),
      ...(needsEmoji ? [EMOJI_PACKAGE] : []),
    ]);

    if (missing.length > 0) {
      env["LD_LIBRARY_PATH"] = [...libraryDirs(root), env["LD_LIBRARY_PATH"]]
        .filter(Boolean)
        .join(":");
      const still = await missingLibraries();
      if (still.length > 0) {
        throw new Error(
          `Chromium is still missing libraries: ${still.join(", ")}`,
        );
      }
    }

    if (needsEmoji) {
      const config = path.join(dir, "fonts.conf");
      await writeFile(
        config,
        fontconfigXml(
          path.join(root, "usr/share/fonts"),
          path.join(dir, "fontcache"),
          fontsConf,
        ),
      );
      env["FONTCONFIG_FILE"] = config;
    }
  } catch (err) {
    await cleanup();
    throw err;
  }

  log(
    `unpacked ${missing.length} missing libraries` +
      `${needsEmoji ? " and the emoji font" : ""} in ${seconds(unpacking)}`,
  );
  return { executablePath, env, cleanup };
}
