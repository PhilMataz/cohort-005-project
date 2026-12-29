// Pre-commit check: no staged file may be over 5,000 tokens.
//
// It measures the staged content, not the working copy, because the staged
// content is what the commit will hold. Only staged files are checked, so a
// large file that is already committed fails the next time someone changes it.

import { execFileSync } from "node:child_process";
import { findOversizedFiles, formatReport } from "./file-size";

function git(...args: string[]) {
  return execFileSync("git", args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
}

function stagedTextFiles() {
  // --numstat prints "added<TAB>deleted<TAB>path", with "-" for both counts
  // when the file is binary. --no-renames keeps it to one path per entry.
  const entries = git(
    "diff",
    "--cached",
    "--numstat",
    "--no-renames",
    "--diff-filter=AM",
    "-z"
  );
  return entries
    .split("\0")
    .filter((entry) => entry !== "" && !entry.startsWith("-\t-\t"))
    .map((entry) => entry.split("\t").slice(2).join("\t"));
}

const files = stagedTextFiles().map((path) => ({
  path,
  bytes: Number(git("cat-file", "-s", `:0:${path}`)),
}));

const oversized = findOversizedFiles(files);

if (oversized.length > 0) {
  console.error(formatReport(oversized));
  process.exit(1);
}
