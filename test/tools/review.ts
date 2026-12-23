// The review of the code by a fresh agent leaves a file, tied to the state of the code it read (DR-21).
//   node test/tools/review.ts          is there a review for this state?
//   node test/tools/review.ts --hash   the state, to write in the review
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

/** What the review covers: the code, its tests, and what sets the checks. The limits are read from dev-01. */
const COVERED = [
  "src",
  "test",
  "package.json",
  "tsconfig.json",
  "tsconfig.build.json",
  "biome.json",
  "package-lock.json",
  ".npmrc",
  ".gitignore",
  "docs/dev/dev-01-c4.md",
  ".github",
];

export function stateOfCode(folder = "."): string {
  const names = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z", "--", ...COVERED], {
    cwd: folder,
    encoding: "utf8",
  });
  const hash = createHash("sha256");
  for (const name of [...new Set(names.split("\0"))].sort()) {
    const path = `${folder}/${name}`;
    if (!name || !existsSync(path)) continue;
    hash.update(`${name}\0${createHash("sha256").update(readFileSync(path)).digest("hex")}\n`);
  }
  return hash.digest("hex").slice(0, 16);
}

/** Why this review does not count, or nothing. */
export function refusal(review: string | undefined, state: string): string | undefined {
  if (review === undefined) return "review.md is missing";
  const read = review.match(/^State: ([0-9a-f]{16})$/m)?.[1];
  if (read !== state) return `review.md is for the state ${read ?? "unknown"}, the code is at ${state}`;
  for (const title of ["## Broken on purpose", "## Findings"]) {
    const part = review.split(`${title}\n`)[1]?.split("\n## ")[0]?.trim();
    if (!part) return `review.md has nothing under "${title}"`;
  }
  const rows = (review.split("## Broken on purpose\n")[1]?.split("\n## ")[0]?.match(/^\|/gm) ?? []).length;
  if (rows < 3) return "review.md broke nothing on purpose";
  const open = review.match(/^Serious findings still open: (\d+)$/m)?.[1];
  if (open === "0" && /^\| serious +\|/m.test(review)) return "a serious finding is still in the table";
  return open === "0" ? undefined : `serious findings still open: ${open ?? "not said"}`;
}

if (import.meta.main) {
  const state = stateOfCode();
  if (process.argv.includes("--hash")) console.log(state);
  else {
    const why = refusal(existsSync("review.md") ? readFileSync("review.md", "utf8") : undefined, state);
    console.log(why ?? `review.md covers the state ${state}`);
    process.exitCode = why ? 1 : 0;
  }
}
