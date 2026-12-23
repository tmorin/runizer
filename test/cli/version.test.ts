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
test("an unknown command is refused, and says so", () => {
  const run = runizer("strat");
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /strat|too many arguments/);
});
