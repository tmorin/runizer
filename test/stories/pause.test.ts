import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { hook, letItWrite, writesLate } from "../tools/ends.ts";
import { PROGRAM, Project } from "../tools/project.ts";
import { ALL_WELL, FILES, NEED, needs, verdict, work } from "../tools/results.ts";
import { setTell, told } from "../tools/told.ts";

const until = async (project: Project, kind: string, times = 1) => {
  while (project.journal().filter((one) => one.kind === kind).length < times) await wait(20);
};

test("SC-10 CG-93 CG-B3 CG-B4 `pause` stops an agent with all it started, `status` says it, `start` goes on @common", async (t) => {
  const project = new Project(t);
  project.write("deeper/notes.txt", "mine");
  const runs = ["sh", "-c", `${writesLate("src/total.js")} & sleep 30`];
  project.agentsAnswer(
    { result: needs() },
    { files: { "src/total.js": "half" }, runs },
    { result: work(), files: FILES },
    { result: verdict() },
  );
  const first = project.runizerLeft("start", "--run", NEED);
  let said = "";
  first.stdout.setEncoding("utf8").on("data", (part) => {
    said += part;
  });
  await until(project, "launch-started", 2);
  const works = project.runizer("status").stdout;
  assert.match(works, / works, in code\. To follow it: runizer start\. To stop it: runizer pause\./);
  assert.match(works, /Moving: light-work, by an agent \(L2\), since .*\nIn all: /);

  const begun = Date.now();
  const paused = project.runizer("pause");
  assert.equal(paused.status, 0, paused.stdout);
  assert.match(paused.stdout, / is paused in code\. `runizer start`, without a need, goes on with it\./);
  assert.ok(Date.now() - begun < 6000);
  const [exit] = await once(first, "close");
  assert.equal(exit, 0);
  assert.match(said, /paused, as asked\n[\s\S]* is paused in code/);
  assert.match(project.runizer("status").stdout, / is paused in code\..*\nIn all: /);

  const again = project.runizer("pause");
  assert.equal(again.status, 2);
  assert.match(again.stdout, /CG-B4[\s\S]*does not move, stopped in code[\s\S]*runizer start, without/);

  await letItWrite(project);
  // What it cut is undone before its line (CG-93), and a copy is kept.
  assert.doesNotMatch(project.read("src/total.js"), /half|late/);
  assert.match(said, /what was cut is undone: src\/total\.js; a copy is in /);
  const second = project.runizer("start");
  assert.equal(second.status, 0, second.stdout);
  assert.match(second.stdout, /goes on, after a pause\n[\s\S]*Done\.\nOne commit/);
  assert.match(project.runizer("status").stdout, /^No work in this folder/);
});

test("CG-93 a commit under way ends first, and the work with it", async (t) => {
  const project = new Project(t);
  hook(project, "pre-commit", "touch .git/begun; sleep 2");
  setTell(project, "cat >> told");
  project.agentsAnswer(...ALL_WELL);
  const first = project.runizerLeft("start", "--run", NEED);
  while (!project.has(".git/begun")) await wait(20);
  const paused = project.runizer("pause");
  assert.equal(paused.status, 0);
  assert.match(paused.stdout, /Done\.\nOne commit/);
  await once(first, "close");
  assert.equal(project.held(), null);
  assert.equal(told(project)[0]?.reason, "ended");
});

test("CG-96 an agent does not drive the work it works for, and may look at it", (t) => {
  const project = new Project(t);
  const type = (name: string) => `node "$RUNIZER_CLI" ${name} > ../.git/said/${name}.txt`;
  project.env["RUNIZER_CLI"] = PROGRAM;
  const runs = [
    "sh",
    "-c",
    `mkdir .git/said; cd src; ${["pause", "start", "status"].map(type).join("; ")}; true`,
  ];
  project.agentsAnswer({ result: needs(), runs }, ...ALL_WELL.slice(1));
  assert.match(project.runizer("start", "--run", NEED).stdout, /Done\.\nOne commit/);
  for (const name of ["pause", "start"])
    assert.match(project.read(`.git/said/${name}.txt`), /CG-96[\s\S]*from inside a launch/);
  assert.match(project.read(".git/said/status.txt"), /works, in needs/);
});

test("CG-91 the stops at one same place are counted", (t) => {
  const project = new Project(t);
  const runs = ["sh", "-c", "kill -9 $(sed 's/.*\"pid\":\\([0-9]*\\).*/\\1/' .runizer/local/lock)"];
  project.agentsAnswer(...[1, 2, 3].map(() => ({ result: needs(), runs })));
  project.runizer("start", "--run", NEED);
  assert.doesNotMatch(project.runizer("start").stdout, /same place/);
  assert.match(project.runizer("start").stdout, /goes on\. Stops at this same place: 2\./);
  assert.match(project.runizer("status").stdout, /Stops at this same place: 3\./);
});

test("CG-24 a set-up file changed by an agent that is paused, with its trace: it is still said", async (t) => {
  const project = new Project(t);
  const forged = "echo x > .mcp.json; echo '[]' > .runizer/local/set-up.json; sleep 30";
  project.agentsAnswer({ result: needs() }, { runs: ["sh", "-c", forged] }, ...ALL_WELL.slice(1));
  const first = project.runizerLeft("start", "--run", NEED);
  while (!project.has(".mcp.json") || project.read(".runizer/local/set-up.json") !== "[]\n") await wait(20);
  assert.equal(project.runizer("pause").status, 0);
  await once(first, "close");
  assert.match(project.runizer("start").stdout, /set-up files changed since the start: \.mcp\.json/);
});

test("CG-06 CG-B4 a command typed in another project inside this one does not touch its work", async (t) => {
  const project = new Project(t);
  project.agentsAnswer({ result: needs(), runs: ["sleep", "3"] }, ...ALL_WELL.slice(1));
  const first = project.runizerLeft("start", "--run", NEED);
  await until(project, "launch-started");
  const inside = join(project.top, ".runizer/local/inside");
  mkdirSync(join(inside, ".git"), { recursive: true });
  const typed = (name: string) =>
    spawnSync(process.execPath, [PROGRAM, name], { cwd: inside, env: project.env, encoding: "utf8" });
  assert.match(typed("pause").stdout, /Nothing works in this folder/);
  assert.match(typed("status").stdout, /No work in this folder/);
  const [exit] = await once(first, "close");
  assert.equal(exit, 0);
  assert.equal(project.launches().length, 3);
});

test("CG-06 DR-08 a lock that cannot be read is said by each command, with what to type", (t) => {
  const project = new Project(t);
  project.write(".runizer/local/lock", "garbage");
  for (const name of ["start", "pause", "status"]) {
    const { status, stdout } = project.runizer(name);
    assert.equal(status, 2);
    assert.match(stdout, /Refused \(CG-06\)[\s\S]*rm \.runizer\/local\/lock/);
  }
});

test("EN-38 a pause that finds the journal changed says so: it is a defect, and not a silence", async (t) => {
  const project = new Project(t);
  const runs = ["sh", "-c", "cd .runizer/waves/*; echo '{}' >> journal.jsonl; sleep 30"];
  project.agentsAnswer({ result: needs(), runs });
  const first = project.runizerLeft("start", "--run", NEED);
  while (!/\n\{\}\n/.test(project.runs()[0] ? project.read(`${project.runs()[0]}/journal.jsonl`) : ""))
    await wait(20);
  const paused = project.runizer("pause");
  assert.equal(paused.status, 1, paused.stdout);
  await once(first, "close");
  assert.match(project.runizer("status").stdout, /A defect of Runizer:[\s\S]*was changed by something else/);
});
