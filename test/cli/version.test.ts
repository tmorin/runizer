import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const runizer = (...args: string[]) =>
  spawnSync(process.execPath, ["src/cli/main.ts", ...args], { encoding: "utf8" });

test("runizer --version gives the version of the package", () => {
  const run = runizer("--version");
  assert.equal(run.status, 0);
  assert.equal(run.stdout.trim(), JSON.parse(readFileSync("package.json", "utf8")).version);
});
test("CG-BA the help says to an assistant which form to take, to leave it in the background, and what to pass on", () => {
  const { status, stdout } = runizer("--help");
  assert.equal(status, 0);
  for (const words of [
    /start --run/,
    /in the background/,
    /start it twice/,
    /tests found/,
    /Never answer for them/,
    /only when they say so/,
    /same place: 3/,
    /Lines to paste/,
  ])
    assert.match(stdout, words);
  assert.ok(stdout.split("\n").every((line) => line.length <= 100));
});
test("an unknown command is refused, and says so", () => {
  const run = runizer("strat");
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /strat|too many arguments/);
});
