import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { lockOf, takeOver } from "../../src/journal/index.ts";
import { myself } from "../../src/process/index.ts";

test("CG-06 the lock of a dead process, whose takers died too, goes to one only", (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-lock-"));
  t.after(() => rmSync(top, { recursive: true }));
  const folder = join(top, ".runizer/local");
  mkdirSync(folder, { recursive: true });
  const dead = (since: string) => ({ wave: "20261222-x-91bd", ...myself(), boot: "before", since });
  const live = { wave: "20261222-x-91bd", ...myself() };
  const put = (name: string, held: object) => writeFileSync(join(folder, name), JSON.stringify(held));
  const after = (since: string) => `lock.after-${process.pid}-${since}`;
  put("lock", dead("1"));
  put(after("1"), dead("2"));

  // Another one is about to win: the marks of the dead stay, or a third one would win too.
  put(after("2"), live);
  assert.equal(takeOver(top, dead("1"), live), false);
  assert.deepEqual(readdirSync(folder), ["lock", after("1"), after("2")]);

  rmSync(join(folder, after("2")));
  assert.equal(takeOver(top, dead("1"), live), true);
  assert.deepEqual(readdirSync(folder), ["lock"]);
  assert.equal(lockOf(top)?.since, live.since);
  // Read before it was taken: too late.
  assert.equal(takeOver(top, dead("1"), live), false);
  assert.deepEqual(readdirSync(folder), ["lock"]);
});
