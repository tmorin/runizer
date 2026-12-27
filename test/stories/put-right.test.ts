// What only has to be put right pauses the work, and closes nothing (CG-91): once it is, the end is the same.
import assert from "node:assert/strict";
import { once } from "node:events";
import { resolve } from "node:path";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { Project } from "../tools/project.ts";
import { ALL_WELL, FILES, NEED, needs, verdict, work } from "../tools/results.ts";

const [ASKED, WROTE, READ] = ALL_WELL;
const RIGHT = ".claude/settings.json";
const NO_RIGHT = [{ tool_name: "Bash", tool_input: { command: "make" } }];
const start = (project: Project) => project.runizer("start").stdout;
const inCommit = (project: Project) => project.git("show", "--name-only", "--format=", "HEAD");

test("CG-B9 CG-24 CG-46 RN-A4 a right is missing in the code: given, another agent goes on, and it is in no commit", (t) => {
  const project = new Project(t);
  const no = { ...work(), outcome: "handed-back", reason: "I may not run it" };
  project.agentsAnswer(
    { result: needs() },
    { result: no, files: { "src/total.js": "half" }, refused: NO_RIGHT },
    { result: work(), files: FILES },
    { result: verdict() },
  );
  const first = project.runizer("start", "--run", NEED);
  assert.equal(first.status, 0);
  assert.match(
    first.stdout,
    /is paused in code\.\nTo put right: the harness does not let an agent run \(Bash make\)[\s\S]*Then `runizer start`/,
  );
  assert.equal(project.read("src/total.js"), "half");
  assert.match(project.runizer("status").stdout, /To put right: the harness does not let an agent run/);
  project.write(RIGHT, '{"permissions":{"allow":["Bash(make)"]}}');
  assert.match(start(project), /set-up files let in: \.claude\/settings\.json\n[\s\S]*Done\.\nOne commit/);
  assert.match(project.launches()[2]?.brief ?? "", /## Begun before you[\s\S]*src\/total\.js/);
  assert.equal(project.launches().length, 4);
  assert.doesNotMatch(inCommit(project), /\.claude/);
  assert.equal(project.status(), "?? .claude/");
});

test("CG-24 a right given in a file that git follows, for an agent that changes nothing: it is not put back", (t) => {
  const project = new Project(t);
  project.write(RIGHT, "{}");
  project.commit();
  const no = { words: "I may not", refused: NO_RIGHT };
  project.agentsAnswer(ASKED ?? {}, WROTE ?? {}, no, READ ?? {});
  project.runizer("start", "--run", NEED);
  project.write(RIGHT, '{"mine":1}');
  assert.match(start(project), /Done\.\nOne commit/);
  assert.equal(project.read(RIGHT), '{"mine":1}');
  assert.doesNotMatch(inCommit(project), /\.claude/);
});

test("CG-91 the same right is still missing: it stops again there, and the stops are counted", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...[1, 2].map(() => ({ words: "I may not", refused: NO_RIGHT })), ...ALL_WELL);
  project.runizer("start", "--run", NEED);
  assert.match(start(project), /is paused in needs/);
  assert.match(project.runizer("status").stdout, /Stops at this same place: 2\./);
  assert.match(start(project), /Done\./);
});

for (const [what, does] of [
  ["taken as it is", (_: Project) => undefined],
  ["put back", (project: Project) => project.git("clean", "-fdq", ".claude")],
] as const)
  test(`CG-24 CG-91 S-69 a set-up file changed by the code, then ${what}: the work goes on, and it is in no commit`, (t) => {
    const project = new Project(t);
    project.agentsAnswer(ASKED ?? {}, { ...WROTE, files: { ...FILES, [RIGHT]: "{}" } }, READ ?? {});
    const { stdout } = project.runizer("start", "--run", NEED);
    assert.match(
      stdout,
      /is paused in code\.\nTo put right: set-up files changed.*settings\.json\. If it was not you/,
    );
    does(project);
    assert.match(start(project), /Done\.\nOne commit/);
    assert.equal(project.launches().length, 3);
    assert.doesNotMatch(inCommit(project), /\.claude/);
  });

test("CG-14 CG-91 the project is elsewhere when an agent ends: what it wrote waits, and is looked at once it is back", (t) => {
  const project = new Project(t);
  const away = ["sh", "-c", "git checkout -q --detach"];
  project.agentsAnswer({ ...ASKED, files: { "junk.txt": "x" }, runs: away }, ...ALL_WELL.slice(1));
  const first = project.runizer("start", "--run", NEED).stdout;
  assert.match(
    first,
    /is paused in needs\.\nTo put right: the project is now on no branch at \w+, and this work on main at \w+: git switch main/,
  );
  assert.match(start(project), /To put right: the project is now on no branch/);
  assert.equal(project.launches().length, 1);
  assert.equal(project.read("junk.txt"), "x");
  project.git("switch", "-q", "main");
  assert.match(start(project), /Done\.\nOne commit/);
  assert.equal(project.has("junk.txt"), false);
});

test("CG-91 EN-39 the project goes elsewhere during the tests: they say nothing, and are run again once it is back", (t) => {
  const project = new Project(t);
  const settings = project.read(".runizer/settings.yaml");
  const once_only = "test -e .git/gone || { touch .git/gone; git checkout -q --detach; }";
  project.write("gone.sh", `${once_only}\n`);
  project.write(".runizer/settings.yaml", settings.replace("run: node", "run: sh gone.sh; node"));
  project.commit();
  project.agentsAnswer(...ALL_WELL);
  assert.match(
    project.runizer("start", "--run", NEED).stdout,
    /To put right: the project is now on no branch/,
  );
  assert.equal(project.journal().filter((one) => one.kind === "tests-ended").length, 0);
  project.git("switch", "-q", "main");
  assert.match(start(project), /Done\.\nOne commit/);
});

test("CG-92 CG-46 the harness is unavailable: it is tried again by itself, and `start` stays open", (t) => {
  const project = new Project(t);
  project.env["NODE_OPTIONS"] = `--import ${resolve("test/tools/soon.ts")}`;
  const busy = { status: 429, words: "Limit reached, back at 5pm" };
  project.agentsAnswer(ASKED ?? {}, busy, busy, busy, ...ALL_WELL.slice(1));
  const { stdout, status } = project.runizer("start", "--run", NEED);
  assert.equal(status, 0);
  assert.match(
    stdout,
    /paused: the harness is unavailable; it is tried again every 30 minutes\n[\s\S]*Limit reached, back at 5pm\n.*goes on, after a pause/,
  );
  assert.match(stdout, /Done\.\nOne commit/);
  assert.equal(project.launches().length, 6);
  assert.equal(project.read(".git/minutes").split("\n").length - 1, 3 * 30);
});

test("CG-24 many set-up files changed: all are listed, as the next start takes them all", (t) => {
  const project = new Project(t);
  const many = Array.from({ length: 12 }, (_, index) => `.claude/skills/s${10 + index}/SKILL.md`);
  const files = { ...FILES, ...Object.fromEntries(many.map((path) => [path, "x"])) };
  project.agentsAnswer(ASKED ?? {}, { ...WROTE, files }, READ ?? {});
  const { stdout } = project.runizer("start", "--run", NEED);
  const list = /12 in all, listed in (\S+)\)/.exec(stdout)?.[1] ?? "";
  assert.equal(project.read(list), `${many.join("\n")}\n`);
});

test("CG-24 CG-93 a right given while a reader is paused: it is said once, then taken, and never put back", async (t) => {
  const project = new Project(t);
  project.agentsAnswer(ASKED ?? {}, WROTE ?? {}, { ...READ, runs: ["sleep", "30"] }, READ ?? {});
  const first = project.runizerLeft("start", "--run", NEED);
  while (project.journal().filter((one) => one.kind === "launch-started").length < 3) await wait(20);
  project.runizer("pause");
  await once(first, "close");
  project.write(RIGHT, "{}");
  assert.match(start(project), /To put right: set-up files changed.*settings\.json/);
  assert.match(start(project), /Done\.\nOne commit/);
  assert.equal(project.read(RIGHT), "{}");
  assert.equal(project.launches().length, 4);
});

test("CG-92 CG-93 while it waits for the harness: `status` gives its words, `pause` ends it, `start` tries at once", async (t) => {
  const project = new Project(t);
  project.agentsAnswer({ status: 429, words: "Limit reached" }, ...ALL_WELL);
  const first = project.runizerLeft("start", "--run", NEED);
  while (!project.journal().some((one) => one.kind === "paused")) await wait(20);
  const said = project.runizer("status").stdout;
  assert.match(
    said,
    /waits, in needs, since [\d:]+: the harness is unavailable[\s\S]*Limit reached\nTo try at once: runizer pause/,
  );
  assert.match(project.runizer("pause").stdout, /is paused in needs\. `runizer start`/);
  await once(first, "close");
  assert.match(start(project), /Done\.\nOne commit/);
});
