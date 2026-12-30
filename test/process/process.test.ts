import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { isAlive, myself, processOf, run, sleep, startApart, stopwatch } from "../../src/process/index.ts";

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
    pids.map((pid) => isAlive(processOf(pid))),
    [false, false],
  );
});

test("a program that leaves something running has ended all the same; without being asked, nothing is killed", async () => {
  const elapsed = stopwatch();
  const ended = await run("sh", ["-c", left], { folder });
  assert.equal(ended.exit, 0);
  assert.ok(elapsed() < 5000);
  const pid = Number(ended.out);
  assert.ok(isAlive(processOf(pid)));
  process.kill(pid);
});

test("a long output is read whole, though the program has ended", async () => {
  const ended = await run("sh", ["-c", "head -c 3000000 /dev/zero"], { folder, mark: "x/T2" });
  assert.equal(ended.bytes.length, 3_000_000);
});

test("of an output longer than what is kept, the end is kept", async () => {
  const how = { folder, mark: "x/T4", most_bytes: 1000 };
  const ended = await run("sh", ["-c", "head -c 3000000 /dev/zero; sleep 0.1; echo end"], how);
  assert.ok(ended.bytes.length < 100_000);
  assert.match(ended.out, /end\n$/);
});

test("a process that is not there is not alive, one that is there is", () => {
  const free = Number(readFileSync("/proc/sys/kernel/pid_max", "utf8")) + 1;
  assert.equal(existsSync(`/proc/${free}`), false);
  assert.equal(isAlive(processOf(free)), false);
  assert.ok(isAlive(myself()));
});

test("CG-06 a number given again to another process is not the one that was known", () =>
  assert.equal(isAlive({ ...myself(), since: "1" }), false));

test("CG-B2 DR-08 a program apart answers and goes on; one that cannot start says why", async (t) => {
  const path = join(folder, `runizer-apart-${process.pid}.mjs`);
  const left = `${path}.left`;
  t.after(() => {
    for (const one of [path, left]) rmSync(one, { force: true });
  });
  const apart = (text: string) => {
    writeFileSync(path, text);
    return startApart(pathToFileURL(path), folder, "");
  };
  // It writes on its error output once nobody reads it any more.
  const goesOn = `import { writeFileSync } from "node:fs";
    import { answerOnce } from ${JSON.stringify(new URL("../../src/process/index.ts", import.meta.url).href)};
    answerOnce("yes");
    setTimeout(() => process.stderr.write("late"), 200);
    setTimeout(() => writeFileSync(${JSON.stringify(left)}, "done"), 400);`;
  assert.deepEqual(await apart(goesOn), { answer: "yes" });
  assert.equal(existsSync(left), false);
  for (let round = 0; round < 50 && !existsSync(left); round += 1) await sleep(100);
  assert.equal(readFileSync(left, "utf8"), "done");
  const failed = await apart('import "./nowhere.mjs";');
  assert.match("words" in failed ? failed.words : "", /Cannot find module.*nowhere\.mjs/);
});

test("CG-16 each step gives it its time again; silent, it is asked to end, then all that it started is killed", async () => {
  const script = `trap 'echo asked; exit' TERM; ${left}; for i in 1 2 3 4; do echo step; sleep 0.4; done; setsid ${left}; wait`;
  const step = (line: string) => (line === "step" ? 1000 : undefined);
  const elapsed = stopwatch();
  const ended = await run("sh", ["-c", script], { folder, mark: "x/T3", most_ms: 1000, step });
  assert.ok(ended.stopped && elapsed() > 2000 && elapsed() < 8000);
  const said = ended.out.trim().split("\n");
  assert.ok(said.includes("asked"));
  await sleep(50);
  const pids = said.map(Number).filter(Boolean);
  assert.deepEqual(
    pids.map((pid) => isAlive(processOf(pid))),
    [false, false],
  );
});

test("WV-81 a program without a mark, a push, is stopped when its time is over", async () => {
  const elapsed = stopwatch();
  const ended = await run("sleep", ["30"], { folder: process.cwd(), most_ms: 500 });
  assert.ok(ended.stopped && elapsed() < 5000);
});

test("WV-81 what a program stopped for its time has started is killed with it", async () => {
  const how = { folder: process.cwd(), most_ms: 500, group: true };
  const ended = await run("sh", ["-c", "sleep 30 & echo $!; wait"], how);
  await sleep(100);
  assert.equal(isAlive(processOf(Number(ended.out))), false);
});
