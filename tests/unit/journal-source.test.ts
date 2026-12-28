import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  findDirectEdits,
  formatDirectEdits,
} from "../../scripts/check-journal-source.mjs";

const script = fileURLToPath(
  new URL("../../scripts/check-journal-source.mjs", import.meta.url),
);
const article = "src/thejournal/post.mdx";
const published = "publish: post\n\nContent revision: 0123abc";
const inheritedEnv = { ...process.env };
let repo = "";

// The script inherits this environment, so it is cleaned for the whole file.
beforeAll(() => {
  for (const key of Object.keys(process.env)) {
    if (key.startsWith("GIT_")) delete process.env[key];
  }
  process.env.GIT_CONFIG_GLOBAL = "/dev/null";
  process.env.GIT_CONFIG_NOSYSTEM = "1";
});
afterAll(() => {
  process.env = inheritedEnv;
});
afterEach(() => rmSync(repo, { recursive: true, force: true }));

function git(...args: string[]) {
  return execFileSync("git", args, {
    cwd: repo,
    encoding: "utf8",
    stdio: "pipe",
  }).trim();
}

function write(file: string, text = "text\n") {
  mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
  writeFileSync(path.join(repo, file), text);
}

function commit(message: string) {
  git("add", "-A");
  git("commit", "--allow-empty", "--cleanup=verbatim", "-m", message);
  return git("rev-parse", "--short", "HEAD");
}

/** A repository with one article, tagged `base`. */
function setup() {
  repo = mkdtempSync(path.join(tmpdir(), "journal-source-"));
  git("init", "--template=", "--initial-branch=main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.test");
  git("config", "core.excludesFile", "/dev/null");
  write(article, "one\ntwo\nthree\n");
  commit("start");
  git("tag", "base");
}

const check = (cwd = repo) => findDirectEdits({ cwd, base: "base" });
const flagged = () => check().commits.map(({ files }) => files);
const clean = { commits: [], uncommitted: [] };

describe("journal source check", () => {
  it.each([
    ["a direct edit", () => write(article, "changed\n"), [article]],
    [
      "a new article",
      () => write("src/thejournal/vault/new.mdx"),
      ["src/thejournal/vault/new.mdx"],
    ],
    ["a deletion", () => git("rm", "-q", article), [article]],
    [
      "a move out of the journal",
      () => git("mv", article, "moved.mdx"),
      [article],
    ],
  ])("flags %s", (_name, change, files) => {
    setup();
    change();
    const sha = commit("fix: by hand");

    expect(check()).toEqual({
      commits: [{ sha, subject: "fix: by hand", files }],
      uncommitted: [],
    });
  });

  it.each([
    ["at the end of the message", published],
    ["followed by more text", `${published}\n\nMore text.`],
    ["with CRLF line endings", published.replaceAll("\n", "\r\n")],
  ])("accepts a publish commit with the line %s", (_name, message) => {
    setup();
    write(article, "changed\n");
    commit(message);

    expect(check()).toEqual(clean);
  });

  it.each([
    "fix: drop Content revision: 0123abc",
    "fix\n\nThe line Content revision: 0123abc is missing.",
    "fix\n\nContent revision: 0123abc was the last one.",
    "fix\n\nContent revision: abc",
  ])("does not count %j", (message) => {
    setup();
    write(article, "changed\n");
    commit(message);

    expect(flagged()).toEqual([[article]]);
  });

  it("ignores site files, journal images and the rest of the site", () => {
    setup();
    for (const name of [
      ".markdownlint.json",
      "dummy_gallery.mdx",
      "my_first_publication.mdx",
      "test.mdx",
    ]) {
      write(`src/thejournal/${name}`);
    }
    write("src/assets/thejournal/stock/01.avif");
    write("src/pages/index.astro");
    commit("chore: site files");

    expect(check()).toEqual(clean);
  });

  it("covers an exempt name inside a subfolder", () => {
    setup();
    write("src/thejournal/vault/test.mdx");
    commit("add");

    expect(flagged()).toEqual([["src/thejournal/vault/test.mdx"]]);
  });

  it("reports each commit after the base with its own sorted files", () => {
    setup();
    write(article, "before the base\n");
    commit("old edit");
    git("tag", "--force", "base");
    write("src/thejournal/b.mdx");
    write("src/thejournal/a.mdx");
    const first = commit("first");
    commit("empty");
    write(article, "changed\n");
    const second = commit("second");

    expect(check().commits).toEqual([
      { sha: second, subject: "second", files: [article] },
      {
        sha: first,
        subject: "first",
        files: ["src/thejournal/a.mdx", "src/thejournal/b.mdx"],
      },
    ]);
  });

  it("flags an article changed while resolving a merge conflict", () => {
    setup();
    git("switch", "-q", "-c", "publish");
    write(article, "published\n");
    commit(published);
    git("switch", "-q", "main");
    write(article, "other\n");
    commit(published);
    expect(() => git("merge", "publish")).toThrow();
    write(article, "resolved by hand\n");
    const sha = commit("merge publish");

    expect(check().commits).toEqual([
      { sha, subject: "merge publish", files: [article] },
    ]);
  });

  it("accepts a clean merge of a publish branch", () => {
    setup();
    git("switch", "-q", "-c", "publish");
    write(article, "published\n");
    commit(published);
    git("switch", "-q", "main");
    write("README.md");
    commit("docs: readme");
    git("merge", "-q", "--no-ff", "-m", "merge publish", "publish");

    expect(check()).toEqual(clean);
  });

  it("lists uncommitted and untracked articles from a subfolder", () => {
    setup();
    write(article, "changed\n");
    write("src/thejournal/vault/draft.mdx");
    write("src/thejournal/test.mdx");
    write("src/pages/index.astro");

    expect(check(path.join(repo, "src/pages"))).toEqual({
      commits: [],
      uncommitted: [article, "src/thejournal/vault/draft.mdx"],
    });
  });

  it("shows file names with spaces and non-ASCII letters as they are", () => {
    setup();
    const committed = "src/thejournal/año nuevo.mdx";
    const pending = "src/thejournal/otra canción.mdx";
    write(committed);
    commit("add");
    write(pending);

    expect(flagged()).toEqual([[committed]]);
    expect(check().uncommitted).toEqual([pending]);
  });

  it.each(["0".repeat(40), "origin/main", "--all", ""])(
    "fails on the missing base %j",
    (base) => {
      setup();

      expect(() => findDirectEdits({ cwd: repo, base })).toThrow(
        `Cannot find the base commit "${base}"`,
      );
    },
  );

  it("names the commits, the files and what to do", () => {
    const message = formatDirectEdits({
      commits: [{ sha: "abc1234", subject: "fix typo", files: [article] }],
      uncommitted: ["src/thejournal/draft.mdx"],
    });

    for (const part of [
      "abc1234 fix typo",
      article,
      "src/thejournal/draft.mdx",
      "private `albertoduran-journal` repo",
      "publish command",
      "Content revision: <that commit>",
    ]) {
      expect(message).toContain(part);
    }
  });

  it("exits 0 when clean and 1 otherwise", () => {
    setup();
    const run = (base: string) =>
      spawnSync(process.execPath, [script, base], {
        cwd: repo,
        encoding: "utf8",
      });

    expect(run("base")).toMatchObject({ status: 0, stderr: "" });
    expect(run("base").stdout.trim().split("\n")).toHaveLength(1);
    expect(run("missing")).toMatchObject({ status: 1 });
    expect(run("missing").stderr).toContain('base commit "missing"');
    write(article, "changed\n");
    expect(run("base")).toMatchObject({ status: 1 });
    expect(run("base").stderr).toContain(article);
  });

  it("still checks when started through a symlinked path", () => {
    setup();
    write(article, "changed\n");
    const link = path.join(repo, ".git", "scripts");
    symlinkSync(path.dirname(script), link);

    const run = spawnSync(
      process.execPath,
      [path.join(link, path.basename(script)), "base"],
      { cwd: repo, encoding: "utf8" },
    );

    expect(run.status).toBe(1);
    expect(run.stderr).toContain(article);
  });
});
