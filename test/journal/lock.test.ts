import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Journal, lockOf, signOfLife, takeOver } from "../../src/journal/index.ts";
import { myself } from "../../src/process/index.ts";
import { follow } from "../../src/queries/index.ts";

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

test("CG-06 a sign of life that cannot be given is missed, and does not stop the work", (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-lock-"));
  t.after(() => rmSync(top, { recursive: true }));
  // Neither read nor written, as on a disk that fails.
  mkdirSync(join(top, ".runizer/local/lock"), { recursive: true });
  assert.doesNotThrow(() => signOfLife(top, { wave: "20261222-x-91bd", ...myself() }));
});

test("CG-B1 whoever follows a work whose folder was removed is told, and does not wait for ever", async (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-lock-"));
  t.after(() => rmSync(top, { recursive: true }));
  const dead = { wave: "20261222-x-91bd", ...myself(), boot: "before" };
  const journal = new Journal(top, dead.wave, () => "2026-12-22T10:00:00Z");
  let looks = 0;
  const look = () => assert.ok(++looks < 3, "it looks again and again");
  await assert.rejects(
    follow(top, journal, dead, 0, () => undefined, look),
    /not there any more/,
  );
});
