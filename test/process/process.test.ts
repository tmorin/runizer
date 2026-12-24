import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { isAlive, myself, run, sleep, stopwatch } from "../../src/process/index.ts";

const folder = tmpdir();
const left = "sleep 60 & echo $!";

test("EN-39 CG-16 what a program leaves running is killed, and nobody waits for it", async () => {
  const elapsed = stopwatch();
  // The second one leaves the group and the session.
  const ended = await run("sh", ["-c", `${left}; setsid ${left}`], { folder, mark: "x/T1" });
  assert.equal(ended.exit, 0);
  assert.ok(elapsed() < 5000);
  await sleep(50);
  const pids = ended.out.trim().split("\n").map(Number);
  assert.deepEqual(
    pids.map((pid) => isAlive({ ...myself(), pid })),
    [false, false],
  );
});

test("a program that leaves something running has ended all the same; without being asked, nothing is killed", async () => {
  const elapsed = stopwatch();
  const ended = await run("sh", ["-c", left], { folder });
  assert.equal(ended.exit, 0);
  assert.ok(elapsed() < 5000);
  const pid = Number(ended.out);
  assert.ok(isAlive({ ...myself(), pid }));
  process.kill(pid);
});

test("a long output is read whole, though the program has ended", async () => {
  const ended = await run("sh", ["-c", "head -c 3000000 /dev/zero"], { folder, mark: "x/T2" });
  assert.equal(ended.bytes.length, 3_000_000);
});

test("a process that is not there is not alive, one that is there is", () => {
  const free = Number(readFileSync("/proc/sys/kernel/pid_max", "utf8")) + 1;
  assert.equal(existsSync(`/proc/${free}`), false);
  assert.equal(isAlive({ ...myself(), pid: free }), false);
  assert.ok(isAlive(myself()));
});
