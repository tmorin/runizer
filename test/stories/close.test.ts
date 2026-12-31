// The human stops everything (SC-10): nothing more is begun, and what is not finished is put aside.
import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { hook, page } from "../tools/ends.ts";
import { Project } from "../tools/project.ts";
import { ALL_WELL, ASK, FILES, NEED } from "../tools/results.ts";
import { END, ROADMAP, run, STOP } from "../tools/wave.ts";

const [ASKED] = ALL_WELL;
/** Writes a part of its work, then lacks a right: the run is paused. */
const HALF = {
  files: FILES,
  words: "I may not",
  refused: [{ tool_name: "Bash", tool_input: { command: "make" } }],
};

const started = (t: TestContext, ...answers: Parameters<Project["agentsAnswer"]>) => {
  const project = new Project(t);
  project.agentsAnswer(...answers);
  project.runizer("start", "--run", NEED);
  return project;
};
const aside = (project: Project) => project.git("for-each-ref", "--format=%(refname)", "refs/runizer");

/** The folder is as before the run, what was made is kept in git, and another work may start. */
function leftNothing(project: Project) {
  assert.equal(project.read("src/total.js").includes("toFixed"), false);
  assert.equal(project.status(), "");
  assert.match(aside(project), /^refs\/runizer\/[^/]+\/work$/);
  assert.match(project.git("show", `${aside(project)}:src/total.js`), /toFixed/);
  assert.equal(project.held(), null);
}

test("SC-10 CG-B4 WV-51 a run alone that is closed leaves the folder as before it, what it made is kept aside @common", (t) => {
  const project = started(t, ASKED ?? {}, HALF);
  const { stdout, status } = project.runizer("close");
  assert.equal(status, 0);
  assert.match(stdout, /Given up: closed by the human/);
  assert.match(page(project), /closed by the human/);
  leftNothing(project);
  assert.equal(project.launches().length, 2);
  assert.equal(project.runizer("close").status, 2);
});

test("CG-B4 WV-13 closing a work that asks closes its question, and it is over", (t) => {
  const project = started(t, STOP, { result: ASK });
  const { stdout, status } = project.runizer("close");
  assert.equal(status, 0);
  assert.match(stdout, /q-1 is answered: give-up/);
  assert.equal(project.held(), null);
});

test("WV-13 closing a wave: the run under way is given up and put aside, no other begins, and the wave closes", (t) => {
  const [asked, wrote] = run("one");
  const project = new Project(t);
  project.agentsAnswer(...ROADMAP, asked, { ...HALF, files: wrote.files ?? {} }, ...END);
  assert.match(project.wave().stdout, /is paused/);
  const { stdout, status } = project.runizer("close");
  assert.equal(status, 0);
  assert.match(stdout, /closed by the human/);
  assert.doesNotMatch(stdout, /r02: begins|run r02/);
  assert.equal(project.status(), "");
  assert.match(aside(project), /r01$/);
  assert.equal(project.held(), null);
});

test("SC-10 CG-93 `close` on a work that moves stops its agent, and what it cut is undone, with a copy", async (t) => {
  const project = new Project(t);
  project.agentsAnswer(ASKED ?? {}, {
    files: { "src/total.js": "toFixed, half written" },
    runs: ["sleep", "30"],
  });
  const first = project.runizerLeft("start", "--run", NEED);
  while (!project.read("src/total.js").includes("half")) await wait(20);
  const begun = Date.now();
  const { stdout, status } = project.runizer("close");
  assert.equal(status, 0, stdout);
  assert.ok(Date.now() - begun < 20_000);
  first.kill();
  assert.match(stdout, /closed by the human/);
  assert.equal(project.status(), "");
  const [, saved] = /a copy is in (\S+)/.exec(page(project)) ?? [];
  assert.match(project.read(`${saved}/src/total.js`), /half written/);
  assert.equal(project.held(), null);
});

test("WV-13 SC-07 closing takes in what the human changed, and keeps it aside with the rest", (t) => {
  const project = started(t, ASKED ?? {}, HALF);
  project.write("src/total.js", `${project.read("src/total.js")}// mine, with toFixed\n`);
  assert.equal(project.runizer("close").status, 0);
  assert.equal(project.status(), "");
  assert.match(project.git("show", `${aside(project)}:src/total.js`), /mine/);
});

test("WV-13 closing while the project is on another branch is kept, and done once it is back", (t) => {
  const project = started(t, ASKED ?? {}, HALF);
  const branch = project.git("branch", "--show-current");
  project.git("switch", "-q", "-c", "elsewhere");
  const first = project.runizer("close");
  assert.match(first.stdout, /is paused/);
  project.git("switch", "-q", branch);
  assert.match(project.runizer("start").stdout, /closed by the human/);
  leftNothing(project);
  assert.equal(project.launches().length, 2);
});

test("CG-14 WV-13 what a reader wrote while it was closed is put back", async (t) => {
  const project = new Project(t);
  project.agentsAnswer({ files: { "src/total.js": "broken", "junk.txt": "x" }, runs: ["sleep", "30"] });
  const first = project.runizerLeft("start", "--run", NEED);
  while (!project.has("junk.txt")) await wait(20);
  assert.equal(project.runizer("close").status, 0);
  first.kill();
  assert.equal(project.has("junk.txt"), false);
  assert.equal(project.read("src/total.js").includes("broken"), false);
  assert.equal(project.held(), null);
});

test("CG-B4 a work that is over with its files left is dropped by the line of its page, not by `close`", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...ALL_WELL);
  hook(project, "pre-commit", "echo > beside.txt; exit 1");
  project.runizer("start", "--run", NEED);
  const { stdout, status } = project.runizer("close");
  assert.equal(status, 2);
  assert.match(stdout, /is over[\s\S]*line on its page/);
  assert.notEqual(project.held(), null);
});

test("WV-13 WV-90 a wave closed after a run is done says what is reached", (t) => {
  const [asked, wrote] = run("two");
  const project = new Project(t);
  const paused = { ...HALF, files: wrote.files ?? {} };
  project.agentsAnswer(...ROADMAP, ...run("one"), asked, paused, ...END);
  assert.match(project.wave().stdout, /is paused/);
  assert.equal(project.runizer("close").status, 0);
  const page = project.read(`${project.runs()[0]}/wave.md`);
  assert.match(page, /C4 confirmed; closed by the human; not true/);
  assert.doesNotMatch(page, /not looked at|not observed: closed/);
});
