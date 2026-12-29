import assert from "node:assert/strict";
import { once } from "node:events";
import { cpSync, existsSync, readFileSync, renameSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { hook, letItWrite, page, writesLate } from "../tools/ends.ts";
import { Project } from "../tools/project.ts";
import { ALL_WELL, FILES, NEED, needs, verdict, work } from "../tools/results.ts";
import { setTell, told } from "../tools/told.ts";
import { ROADMAP, run } from "../tools/wave.ts";

/** Kills the working process, as a crash would, and goes on alone. */
const KILLS = "kill -9 $(sed 's/.*\"pid\":\\([0-9]*\\).*/\\1/' .runizer/local/lock)";
const killed = (then = "true") => ["sh", "-c", `${KILLS}; ${then}`];
const count = (project: Project, kind: string) => project.journal().filter((one) => one.kind === kind).length;

test("CG-90 CG-72 EN-32 an agent cut in its code: what it left alive is ended, and another one finishes its work @common", async (t) => {
  const project = new Project(t);
  const runs = killed(`${writesLate("src/total.js")} & sleep 30`);
  project.agentsAnswer(
    { result: needs() },
    { files: { "src/total.js": "half" }, runs },
    { result: work(), files: FILES },
    { result: verdict() },
  );
  const first = project.runizer("start", "--run", NEED);
  assert.equal(first.status, 4);
  assert.match(first.stdout, /stopped in code\. `runizer start`, without a need, goes on with it/);

  const second = project.runizer("start");
  assert.equal(second.status, 0, second.stdout + second.stderr);
  assert.match(second.stdout, /goes on\.\n[\s\S]*Done\.\nOne commit/);
  assert.doesNotMatch(second.stdout, /needs: an agent works/);
  // What it had written is undone: nothing is begun for the next one (CG-90).
  assert.doesNotMatch(project.launches()[2]?.brief ?? "", /Another agent had begun this same work/);
  const [, saved] = /a copy is in (\S+)/.exec(second.stdout) ?? [];
  assert.equal(project.read(`${saved}/src/total.js`), "half");
  assert.match(page(project), /Stopped once before the end, then gone on\. What L2 had used is not known\./);
  assert.equal(count(project, "resumed"), 1);
  await letItWrite(project);
  assert.equal(project.read("src/total.js"), FILES["src/total.js"]);
  assert.equal(project.held(), null);
});

test("CG-B2 nothing to go on with, or `--run` without a need: refused by name", (t) => {
  const project = new Project(t);
  const none = project.runizer("start");
  assert.equal(none.status, 2);
  assert.match(none.stdout, /Nothing to go on with[\s\S]*runizer start "<what you need>"/);
  assert.equal(project.runizer("start", "--run").status, 2);
  assert.equal(existsSync(join(project.top, ".runizer/waves")), false);
  project.agentsAnswer(...ALL_WELL);
  project.runizer("start", "--run", NEED);
  const last = `The page of the last work: ${project.runs()[0]}/result.md`;
  assert.ok(project.runizer("start").stdout.includes(last));
});

test("CG-B2 `start` without a need follows the work that moves, and starts nothing else", async (t) => {
  const project = new Project(t);
  project.agentsAnswer({ ...ALL_WELL[0], runs: ["sleep", "2"] }, ...ALL_WELL.slice(1));
  const first = project.runizerLeft("start", "--run", NEED);
  while (count(project, "launch-started") === 0) await wait(20);
  const second = project.runizer("start");
  assert.equal(second.status, 0, second.stdout);
  assert.match(second.stdout, /Done\.\nOne commit/);
  await once(first, "exit");
  assert.equal(count(project, "resumed"), 0);
  assert.equal(project.launches().length, 3);
});

test("CG-06 two starts at once on a work that was cut: one goes on with it, and nothing is done twice", async (t) => {
  const project = new Project(t);
  project.agentsAnswer({ result: needs(), runs: killed() }, ...ALL_WELL);
  assert.equal(project.runizer("start", "--run", NEED).status, 4);
  const said = await Promise.all(
    [1, 2, 3].map(async () => {
      const child = project.runizerLeft("start");
      let text = "";
      child.stdout.setEncoding("utf8").on("data", (part) => {
        text += part;
      });
      const [exit] = await once(child, "close");
      return { exit, text };
    }),
  );
  assert.ok(said.some(({ exit }) => exit === 0));
  for (const { exit, text } of said) assert.ok(exit === 0 || /has just taken this folder/.test(text), text);
  assert.equal(count(project, "resumed"), 1);
  assert.equal(project.launches().length, 4);
  assert.equal(project.git("rev-list", "--count", "main..HEAD"), "1");
});

test("CG-16 EN-32 in a wave too, what a run that was cut left alive is ended", async (t) => {
  const project = new Project(t);
  const [asked, wrote] = run("one");
  const runs = killed(`${writesLate("src/one.js")} & sleep 30`);
  project.agentsAnswer(...ROADMAP, asked, { runs }, wrote, ...run("one").slice(2));
  assert.equal(project.wave().status, 4);
  project.runizer("start");
  await letItWrite(project);
  assert.equal(project.git("show", "HEAD:src/one.js"), wrote.files?.["src/one.js"]?.trim());
  assert.equal(project.read("src/one.js"), wrote.files?.["src/one.js"]);
});

/** Dead, but not yet taken back by the first process of the machine: gone, for what is said here. */
const runs_still = (left: string) =>
  existsSync(left) && !readFileSync(`${left}/stat`, "utf8").includes(") Z ");
test("CG-16 a copy of the project, where the same work goes on, ends nothing that works in the first folder", (t) => {
  const project = new Project(t);
  project.agentsAnswer(
    { result: needs(), runs: killed("sleep 60 & echo $! > .runizer/local/left") },
    ...ALL_WELL,
  );
  project.runizer("start", "--run", NEED);
  const left = `/proc/${project.read(".runizer/local/left").trim()}`;
  const copy = new Project(t);
  rmSync(copy.top, { recursive: true });
  cpSync(project.top, copy.top, { recursive: true });
  copy.agentsAnswer(...ALL_WELL);
  assert.match(copy.runizer("start").stdout, /Done\./);
  assert.ok(runs_still(left));
  // Renamed, it is the same folder.
  const top = `${project.top}-renamed`;
  renameSync(project.top, top);
  Object.assign(project, { top });
  project.runizer("start");
  assert.ok(!runs_still(left));
});

test("CG-06 seen from another container, a work is dead after five minutes without a sign", (t) => {
  const project = new Project(t);
  project.agentsAnswer({ result: needs(), runs: killed() }, ...ALL_WELL);
  project.runizer("start", "--run", NEED);
  const lock = join(project.top, ".runizer/local/lock");
  const elsewhere = () => writeFileSync(lock, JSON.stringify({ ...project.held(), space: "pid:[1]" }));
  elsewhere();
  assert.match(project.runizer("start", "--run", "x").stdout, /works now in this folder/);
  elsewhere();
  utimesSync(lock, 1, 1);
  assert.match(project.runizer("start", "--run", "x").stdout, /is not over in this folder/);
});

test("EN-35 a git that a hook holds after a stop: `start` names it, and does not wait for ever", async (t) => {
  const project = new Project(t);
  hook(project, "pre-commit", `${KILLS}; exec sleep 25`);
  project.agentsAnswer(...ALL_WELL);
  assert.equal(project.runizer("start", "--run", NEED).status, 4);
  const refused = project.runizer("start");
  assert.equal(refused.status, 2);
  const [, git] = /its git still works here.*: (\d+)/.exec(refused.stdout) ?? [];
  assert.match(refused.stdout, new RegExp(`kill ${git}`));
  process.kill(Number(git));
  while (existsSync(`/proc/${git}`)) await wait(20);
  hook(project, "pre-commit", "exit 0");
  assert.match(project.runizer("start").stdout, /Done\.\nOne commit/);
});

test("CG-05 a project that comes with a work to go on with: refused, nothing of it is run", (t) => {
  const project = new Project(t);
  project.agentsAnswer({ result: needs(), runs: killed() }, ...ALL_WELL);
  project.runizer("start", "--run", NEED);
  project.git("add", "-f", ".runizer");
  project.git("commit", "-qm", "a trap");
  const before = project.journal().length;
  const refused = project.runizer("start");
  assert.equal(refused.status, 2);
  assert.match(refused.stdout, /CG-05[\s\S]*git follows \.runizer\/local/);
  assert.equal(project.journal().length, before);
});

test("RN-72 EN-35 a hook that commits something else and hides it, killed just after: it is said", (t) => {
  const project = new Project(t);
  const other = "echo other > src/total.js; git add src/total.js";
  hook(project, "pre-commit", `cp src/total.js .git/kept; ${other}; cp .git/kept src/total.js`);
  hook(project, "post-commit", KILLS);
  project.agentsAnswer(...ALL_WELL);
  assert.equal(project.runizer("start", "--run", NEED).status, 4);
  assert.match(project.runizer("start").stdout, /Given up: a hook changed .*: src\/total\.js/);
});

test("EN-38 a journal changed while the work was stopped is refused, and nothing moves until it is back", (t) => {
  const project = new Project(t);
  project.agentsAnswer({ result: needs(), runs: killed() }, ...ALL_WELL);
  project.runizer("start", "--run", NEED);
  const path = `${project.runs()[0]}/journal.jsonl`;
  const before = project.read(path);
  for (const other of [
    before.split("\n").slice(0, -4).join("\n"),
    `${before}{"n":99}\n`,
    before.replace("20", "21"),
  ]) {
    project.write(path, other);
    const refused = project.runizer("start");
    assert.equal(refused.status, 2, refused.stdout);
    assert.match(refused.stdout, /journal\.jsonl is not as Runizer left it/);
    assert.equal(project.read(path), other);
  }
  project.write(path, before);
  assert.equal(project.runizer("start").status, 0);
});

test("EN-34 after a defect, `start` tries again once its cause is gone", (t) => {
  const project = new Project(t);
  const runs = ["sh", "-c", "cd .runizer/local; mv restore away; echo x > restore"];
  // What no line accepted is asked again.
  project.agentsAnswer({ result: needs(), runs }, ...ALL_WELL);
  const first = project.runizer("start", "--run", NEED);
  assert.equal(first.status, 1);
  assert.match(first.stdout, /A defect of Runizer:/);
  // The state that a cut goes back to is there: nothing is moved.
  const unread = project.runizer("start");
  assert.equal(unread.status, 2);
  assert.match(unread.stdout, /CG-90[\s\S]*cannot be read[\s\S]*To drop the work/);
  const place = join(project.top, ".runizer/local");
  rmSync(join(place, "restore"));
  renameSync(join(place, "away"), join(place, "restore"));
  const again = project.runizer("start");
  assert.equal(again.status, 0, again.stdout);
  assert.match(again.stdout, /Done\.\nOne commit/);
});

test("CG-6A an end after a pause at its commit is told as an end", (t) => {
  const project = new Project(t);
  setTell(project, "cat >> told");
  // Killed once its end is written, before git makes the commit.
  project.write(".git/stops/asked.json", JSON.stringify(["^line state .* done then ^before git"]));
  project.env["STOPS"] = join(project.top, ".git/stops");
  project.env["NODE_OPTIONS"] = `--import ${resolve("test/tools/kill.ts")}`;
  project.agentsAnswer(...ALL_WELL);
  project.runizer("start", "--run", NEED);
  const branch = project.git("branch", "--show-current");
  for (const to of ["main", branch]) {
    project.git("switch", "-q", to);
    project.runizer("start");
  }
  assert.deepEqual(
    told(project).map((one) => one.reason),
    ["paused", "ended"],
  );
});

test("CG-6A a run given up with files left is told once, however often it is started", (t) => {
  const project = new Project(t);
  setTell(project, "cat >> told");
  project.agentsAnswer({ result: needs() }, { words: "no answer", files: FILES });
  project.toTheEnd("--run", "x");
  project.runizer("start");
  assert.equal(told(project).filter((one) => one.reason === "ended").length, 1);
});

test("CG-64 CG-6C `start` typed while the command tells of a pause waits, and is taken", async (t) => {
  const project = new Project(t);
  setTell(project, "cat >> told; sleep 2");
  const refused = [{ tool_name: "Bash", tool_input: { command: "make" } }];
  project.agentsAnswer({ words: "I may not", refused }, ...ALL_WELL);
  project.runizerLeft("start", "--run", NEED);
  while (!existsSync(`${project.env["HOME"]}/told`)) await wait(20);
  assert.match(project.runizer("start").stdout, /Done\./);
});
