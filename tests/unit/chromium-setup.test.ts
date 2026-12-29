import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
  readdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  parseMissingLibraries,
  prepareChromium,
  type Exec,
} from "../../src/mermaid/chromium-setup";

let root: string;
let tmp: string;
let installDir: string;
let binary: string;
let calls: Array<{
  file: string;
  args: string[];
  env: Record<string, string>;
  timeout: number;
}>;

/** What the fake tools answer; tests override the parts they care about. */
interface Fakes {
  /** ldd output, one entry per call; the last one repeats. */
  ldd?: string[];
  fonts?: string | Error;
  /** How many times each step fails before it works. */
  failures?: Partial<Record<Step, number>>;
  /** How long each child process takes, on the fake clock. */
  takes?: number;
}

type Step = "install" | "update" | "download" | "ldd" | "dpkg-deb";

let clock: number;
let waits: number[];

function stepOf(file: string, args: string[]): Step | undefined {
  if (file === "ldd" || file === "dpkg-deb") return file;
  if (args.includes("--dry-run")) return;
  return (["install", "update", "download"] as const).find((step) =>
    args.includes(step),
  );
}

function install(): void {
  mkdirSync(path.dirname(binary), { recursive: true });
  writeFileSync(binary, "");
  writeFileSync(path.join(installDir, "INSTALLATION_COMPLETE"), "");
}

function fakeExec({
  ldd = [""],
  fonts = "Noto Color Emoji\n",
  failures = {},
  takes = 0,
}: Fakes = {}): Exec {
  let lddCall = 0;
  const left = { ...failures };
  return async (file, args, { env, cwd, timeout }) => {
    calls.push({ file, args, env, timeout });
    clock += takes;
    const step = stepOf(file, args);
    if (step && (left[step] ?? 0) > 0) {
      left[step]!--;
      // A download that dies halfway leaves a partial file behind.
      if (step === "download") {
        writeFileSync(path.join(cwd!, "partial.deb"), "");
      }
      throw Object.assign(new Error(`Command failed: ${file}\nnoise`), {
        stderr: `W: noise\nE: ${step} broke\n`,
      });
    }
    const ok = (stdout = "") => ({ stdout, stderr: "" });
    if (args.includes("--dry-run")) {
      return ok(
        "Chrome Headless Shell 1.0 (playwright chromium-headless-shell v1)\n" +
          `  Install location:    ${installDir}\n\nFFmpeg (playwright ffmpeg v1)\n` +
          "  Install location:    /elsewhere\n",
      );
    }
    if (args.includes("install")) {
      install();
      return ok();
    }
    if (file === "ldd") return ok(ldd[Math.min(lddCall++, ldd.length - 1)]);
    if (file === "fc-list") {
      if (fonts instanceof Error) throw fonts;
      return ok(fonts);
    }
    if (file === "apt-get" && args.includes("download")) {
      for (const name of args.slice(args.indexOf("download") + 1)) {
        writeFileSync(path.join(cwd!, `${name}_1_amd64.deb`), "");
      }
    }
    if (file === "dpkg-deb") {
      const target = args[2]!;
      mkdirSync(path.join(target, "usr/lib/x86_64-linux-gnu"), {
        recursive: true,
      });
      mkdirSync(path.join(target, "usr/share/fonts"), { recursive: true });
    }
    return ok();
  };
}

const MISSING =
  "\tlibnss3.so => not found\n\tlibc.so.6 => /lib/libc.so.6 (0x1)\n";

const prepare = (platform: NodeJS.Platform, fakes?: Fakes) =>
  prepareChromium({
    platform,
    exec: fakeExec(fakes),
    env: { HOME: "/home/x" },
    tmpRoot: tmp,
    fontsConf: path.join(root, "fonts.conf"),
    now: () => clock,
    sleep: async (ms) => {
      waits.push(ms);
      clock += ms;
    },
  });

const ran = (file: string) => calls.filter((c) => c.file === file);

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "chromium-setup-test-"));
  tmp = path.join(root, "tmp");
  mkdirSync(tmp);
  writeFileSync(path.join(root, "fonts.conf"), "<fontconfig/>");
  installDir = path.join(root, "chromium_headless_shell-1");
  binary = path.join(
    installDir,
    "chrome-headless-shell-x",
    "chrome-headless-shell",
  );
  calls = [];
  clock = 0;
  waits = [];
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
  vi.restoreAllMocks();
});

describe("parseMissingLibraries", () => {
  it("lists each library ldd could not find, once", () => {
    expect(parseMissingLibraries(MISSING + MISSING)).toEqual(["libnss3.so"]);
  });

  it("is empty when everything resolves", () => {
    expect(
      parseMissingLibraries("\tlibc.so.6 => /lib/libc.so.6 (0x1)\n"),
    ).toEqual([]);
  });
});

describe("prepareChromium", () => {
  it("installs only the headless shell when it is missing", async () => {
    const prepared = await prepare("darwin");

    const installs = calls.filter(
      (c) => c.args.includes("install") && !c.args.includes("--dry-run"),
    );
    expect(installs).toHaveLength(1);
    expect(installs[0]!.args.slice(1)).toEqual([
      "install",
      "--only-shell",
      "chromium",
    ]);
    expect(prepared.executablePath).toBe(binary);
  });

  it("does no library or font work on macOS", async () => {
    install();

    const prepared = await prepare("darwin");

    expect(calls.map((c) => c.args.includes("--dry-run"))).toEqual([true]);
    expect(prepared.env).toEqual({ HOME: "/home/x" });
  });

  it("gives every child process a three minute timeout", async () => {
    await prepare("linux", { ldd: [MISSING, ""], fonts: "" });

    expect(calls.every((c) => c.timeout === 180_000)).toBe(true);
  });

  it("leaves a complete Linux machine alone", async () => {
    install();

    const prepared = await prepare("linux");

    expect(ran("apt-get")).toEqual([]);
    expect(prepared.env).toEqual({ HOME: "/home/x" });
  });

  it("unpacks missing libraries into a private root and points at them", async () => {
    install();

    const prepared = await prepare("linux", { ldd: [MISSING, ""] });

    const [update, download] = ran("apt-get");
    for (const call of [update!, download!]) {
      const options = call.args.join(" ");
      expect(options).toMatch(new RegExp(`Dir::State::Lists=${tmp}`));
      expect(options).toMatch(new RegExp(`Dir::Cache=${tmp}`));
      expect(options).toContain("Debug::NoLocking=1");
      expect(call.args).not.toContain("install");
    }
    expect(update!.args).toContain("update");
    expect(download!.args).toEqual(
      expect.arrayContaining([
        "download",
        "libnss3",
        "libasound2t64",
        "libcairo2",
      ]),
    );
    expect(download!.args).not.toContain("fonts-noto-color-emoji");
    expect(prepared.env["LD_LIBRARY_PATH"]).toMatch(
      /root\/usr\/lib\/x86_64-linux-gnu$/,
    );
    expect(prepared.env["HOME"]).toBe("/home/x");
    expect(prepared.env["FONTCONFIG_FILE"]).toBeUndefined();
    // The recheck runs against the unpacked libraries.
    expect(ran("ldd")[1]!.env["LD_LIBRARY_PATH"]).toBe(
      prepared.env["LD_LIBRARY_PATH"],
    );

    await prepared.cleanup();
    expect(existsSync(path.dirname(prepared.env["LD_LIBRARY_PATH"]!))).toBe(
      false,
    );
  });

  it("fetches the emoji font and writes a fontconfig file for it", async () => {
    install();
    const { readFileSync } = await import("node:fs");

    const prepared = await prepare("linux", { fonts: "DejaVu Sans\n" });

    expect(ran("apt-get")[1]!.args.slice(-1)).toEqual([
      "fonts-noto-color-emoji",
    ]);
    const config = readFileSync(prepared.env["FONTCONFIG_FILE"]!, "utf8");
    expect(config).toContain(
      `<include ignore_missing="yes">${path.join(root, "fonts.conf")}</include>`,
    );
    expect(config).toMatch(/<dir>.*root\/usr\/share\/fonts<\/dir>/);
    expect(config).toMatch(/<cachedir>.*<\/cachedir>/);
    expect(prepared.env["LD_LIBRARY_PATH"]).toBeUndefined();
  });

  it("omits the system config when there is none and fc-list is absent", async () => {
    install();
    rmSync(path.join(root, "fonts.conf"));
    const { readFileSync } = await import("node:fs");

    const prepared = await prepare("linux", { fonts: new Error("ENOENT") });

    expect(
      readFileSync(prepared.env["FONTCONFIG_FILE"]!, "utf8"),
    ).not.toContain("<include");
  });

  it("names what is still missing and removes its temp dir", async () => {
    install();
    await expect(prepare("linux", { ldd: [MISSING] })).rejects.toThrow(
      "libnss3.so",
    );
    expect(readdirSync(tmp)).toEqual([]);
  });

  const attempts = (step: Step) =>
    calls.filter((c) => stepOf(c.file, c.args) === step).length;

  it.each(["install", "update", "download"] as const)(
    "tries %s again after 5 and then 15 seconds",
    async (step) => {
      await prepare("linux", {
        ldd: [MISSING, ""],
        failures: { [step]: 2 },
      });

      expect(attempts(step)).toBe(3);
      expect(waits).toEqual([5_000, 15_000]);
    },
  );

  it.each([
    ["install", "Installing the headless shell"],
    ["update", "apt-get update"],
    ["download", "apt-get download"],
  ] as const)(
    "gives up on %s after 3 attempts, saying why",
    async (step, name) => {
      await expect(
        prepare("linux", { ldd: [MISSING], failures: { [step]: 9 } }),
      ).rejects.toThrow(`${name} failed after 3 attempts: E: ${step} broke`);
      expect(attempts(step)).toBe(3);
      expect(readdirSync(tmp)).toEqual([]);
    },
  );

  it.each(["ldd", "dpkg-deb"] as const)("does not retry %s", async (step) => {
    await expect(
      prepare("linux", { ldd: [MISSING, ""], failures: { [step]: 1 } }),
    ).rejects.toThrow();

    expect(attempts(step)).toBe(1);
    expect(waits).toEqual([]);
  });

  it("does not retry a library that stays missing", async () => {
    await expect(prepare("linux", { ldd: [MISSING] })).rejects.toThrow(
      "still missing",
    );

    expect(attempts("download")).toBe(1);
    expect(waits).toEqual([]);
  });

  it("fails a mirror error that apt-get update would only warn about", async () => {
    await prepare("linux", { ldd: [MISSING, ""] });

    expect(ran("apt-get")[0]!.args).toContain("APT::Update::Error-Mode=any");
  });

  it("starts a retried download from an empty folder", async () => {
    await prepare("linux", { ldd: [MISSING, ""], failures: { download: 1 } });

    expect(ran("dpkg-deb").map((c) => path.basename(c.args[1]!))).not.toContain(
      "partial.deb",
    );
  });

  it("keeps the whole setup within 8 minutes", async () => {
    await expect(
      prepare("linux", {
        ldd: [MISSING],
        failures: { update: 9 },
        takes: 170_000,
      }),
    ).rejects.toThrow("8 minutes");

    // Three slow calls fit; the last one only gets what is left.
    expect(calls.map((c) => c.timeout).at(-1)).toBeLessThan(180_000);
    expect(clock).toBeLessThanOrEqual(8 * 60_000 + 170_000);
    expect(readdirSync(tmp)).toEqual([]);
  });

  it("does not wait on a child that outlives its timeout", async () => {
    install();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    // A killed process whose own children still hold its pipes never returns.
    const pending = prepareChromium({
      platform: "darwin",
      exec: () => new Promise(() => {}),
      env: {},
    });
    const failed = expect(pending).rejects.toThrow("timed out");

    await vi.advanceTimersByTimeAsync(3 * 60_000 + 5_000);

    await failed;
    vi.useRealTimers();
  });
});
