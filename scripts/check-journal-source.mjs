// Journal articles are edited in the private `albertoduran-journal` repo, and its
// publish command ends each commit message with "Content revision: <sha>". This
// flags article edits that arrive without that line. It reads only this
// repository.
import { execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";

const JOURNAL_DIR = "src/thejournal/";
// Files in the journal folder that belong to the site.
const SITE_FILES = new Set(
  [
    ".markdownlint.json",
    "dummy_gallery.mdx",
    "my_first_publication.mdx",
    "test.mdx",
  ].map((name) => `${JOURNAL_DIR}${name}`),
);
const PUBLISH_LINE = /^Content revision: [0-9a-f]{7,40}$/m;
// Starts each commit in the log output. No path or commit field equals it.
const RECORD = "\x01";

function git(cwd, args) {
  return execFileSync("git", ["--no-optional-locks", ...args], {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function isArticle(file) {
  return file.startsWith(JOURNAL_DIR) && !SITE_FILES.has(file);
}

function resolveBase(cwd, base) {
  try {
    return git(cwd, [
      "rev-parse",
      "--verify",
      "--quiet",
      "--end-of-options",
      `${base}^{commit}`,
    ]).trim();
  } catch (error) {
    throw new Error(
      `Cannot find the base commit "${base}". Fetch it, or pass another base.`,
      { cause: error },
    );
  }
}

/** Commits in the range that edit an article without the publish line. */
function findCommits(cwd, base) {
  // -c lists the files a merge commit changed itself, such as conflict edits.
  const log = git(cwd, [
    "log",
    "-c",
    "--no-renames",
    "--no-relative",
    "--no-show-signature",
    "--name-only",
    "-z",
    "--format=%x01%x00%h%x00%s%x00%B%x00",
    `${base}..HEAD`,
  ]);
  const records = [];
  const tokens = log.split("\0");

  for (let index = 0; index < tokens.length; index += 1) {
    if (tokens[index] === RECORD) {
      const [sha, subject, body] = tokens.slice(index + 1, index + 4);
      records.push({ sha, subject, body, files: [] });
      index += 3;
    } else {
      // Git puts a newline before the first file name of a commit.
      const file = tokens[index].replace(/^\n/, "");
      if (isArticle(file)) records.at(-1).files.push(file);
    }
  }

  return records
    .filter(({ body, files }) => files.length > 0 && !PUBLISH_LINE.test(body))
    .map(({ sha, subject, files }) => ({ sha, subject, files: files.sort() }));
}

function findUncommitted(cwd) {
  return git(cwd, [
    "status",
    "--porcelain",
    "-z",
    "--no-renames",
    "--untracked-files=all",
  ])
    .split("\0")
    .map((entry) => entry.slice(3))
    .filter(isArticle)
    .sort();
}

export function findDirectEdits({
  cwd = process.cwd(),
  base = "origin/main",
} = {}) {
  return {
    commits: findCommits(cwd, resolveBase(cwd, base)),
    uncommitted: findUncommitted(cwd),
  };
}

export function formatDirectEdits({ commits, uncommitted }) {
  const lines = ["Journal articles were edited directly in the site."];

  for (const { sha, subject, files } of commits) {
    lines.push("", `${sha} ${subject}`, ...files.map((file) => `  ${file}`));
  }

  if (uncommitted.length > 0) {
    lines.push("", "Uncommitted:", ...uncommitted.map((file) => `  ${file}`));
  }

  lines.push(
    "",
    "Articles are edited in the private `albertoduran-journal` repo. Make the",
    "change there and run its publish command. If a commit here has to stay,",
    "copy the edit there, commit it, and add the line",
    '"Content revision: <that commit>" to this commit\'s message.',
  );

  return lines.join("\n");
}

// Node resolves symlinks in import.meta.url but not in argv, and a mismatch
// here would pass without checking anything.
const isCli =
  process.argv[1] &&
  import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href;

if (isCli) {
  try {
    const result = findDirectEdits({ base: process.argv[2] });
    if (result.commits.length > 0 || result.uncommitted.length > 0) {
      console.error(formatDirectEdits(result));
      process.exitCode = 1;
    } else {
      console.log("No journal articles were edited directly in the site.");
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
