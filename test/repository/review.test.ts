import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { refusal, stateOfCode } from "../tools/review.ts";

const good = (state: string) =>
  `# Review\n\nState: ${state}\nSerious findings still open: 0\n\n## Broken on purpose\n\n| Broken | Seen by |\n| --- | --- |\n| a | b |\n\n## Findings\n\nNone.\n`;
const STATE = "0123456789abcdef";

test("DR-21 a review counts for the state it read, and for no other", () => {
  assert.equal(refusal(good(STATE), STATE), undefined);
  assert.match(refusal(good(STATE), "f".repeat(16)) ?? "", /is for the state/);
  assert.match(refusal(undefined, STATE) ?? "", /missing/);
});
test("DR-21 a review that broke nothing, or left something serious, does not count", () => {
  assert.match(refusal(good(STATE).replace("| a | b |\n", ""), STATE) ?? "", /broke nothing/);
  assert.match(refusal(`${good(STATE)}| serious | a |\n`, STATE) ?? "", /still in the table/);
  assert.match(refusal(good(STATE).replace("open: 0", "open: 2"), STATE) ?? "", /open: 2/);
  assert.match(refusal(good(STATE).replace(/Serious.*\n/, ""), STATE) ?? "", /not said/);
});
test("DR-21 all that sets the checks is part of the state", (t) => {
  const folder = mkdtempSync(join(tmpdir(), "runizer-"));
  t.after(() => rmSync(folder, { recursive: true }));
  execFileSync("git", ["init", "-q", folder]);
  const settings = [
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    "tsconfig.build.json",
    "biome.json",
  ];
  for (const name of [
    ...settings,
    ".npmrc",
    ".gitignore",
    ".github/workflows/checks.yml",
    "docs/dev/dev-01-c4.md",
  ]) {
    const before = stateOfCode(folder);
    mkdirSync(dirname(join(folder, name)), { recursive: true });
    writeFileSync(join(folder, name), "#");
    assert.notEqual(stateOfCode(folder), before, name);
  }
});
test("DR-21 the state changes with the code, a new file included, and with nothing else", (t) => {
  const folder = mkdtempSync(join(tmpdir(), "runizer-"));
  t.after(() => rmSync(folder, { recursive: true }));
  execFileSync("git", ["init", "-q", folder]);
  mkdirSync(join(folder, "src"));
  writeFileSync(join(folder, "src/a.ts"), "1");
  const first = stateOfCode(folder);
  writeFileSync(join(folder, "notes.md"), "a note");
  assert.equal(stateOfCode(folder), first);
  writeFileSync(join(folder, "src/b.ts"), "2");
  const second = stateOfCode(folder);
  assert.notEqual(second, first);
  writeFileSync(join(folder, "src/b.ts"), "3");
  assert.notEqual(stateOfCode(folder), second);
});
