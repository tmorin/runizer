import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { cpSync, symlinkSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { Project } from "../tools/project.ts";
import { FILES, needs, work } from "../tools/results.ts";

const kinds = (project: Project) => project.journal().map((line) => line.kind);

test("CG-B7 a start says at once what will be done, then how it ends", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  project.agentsAnswer({ result: needs() }, { result: work(), files: FILES });
  const run = project.toTheEnd("--run", "The total is wrong");
  for (const said of [
    /^Run \d{8}-the-total-is-wrong-\w{4}$/m,
    /claude-code, profile LOW/,
    /from main at/,
    /nothing is pushed/,
    /tests +node --test/,
    /no limit/,
    /notes\.txt/,
  ])
    assert.match(run.stdout, said);
  assert.match(run.stdout, /\nGiven up: verification, asked twice, gave no result/);
  assert.equal(kinds(project)[0], "created");
  // Given up: its work is set aside, and the folder is as before it (RN-73).
  assert.equal(kinds(project).at(-1), "noted");
});

test("a text of the project cannot rewrite the screen", (t) => {
  const project = new Project(t);
  project.write("a\u001b[2Kb.txt", "");
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /a \[2Kb\.txt/);
  assert.ok(!run.stdout.includes("\u001b"));
});

test("CG-21 a start refused writes nothing, and shows all the problems", (t) => {
  const project = new Project(t);
  project.write(".runizer/settings.yaml", "profil: LOW\n");
  const run = project.runizer("start", "--run", "x");
  assert.equal(run.status, 2);
  assert.match(run.stdout, /Changes not committed: \.runizer\/settings\.yaml/);
  assert.match(run.stdout, /profil is unknown/);
  assert.match(run.stdout, /Nothing was done/);
  assert.deepEqual(project.runs(), []);
  assert.doesNotMatch(project.read(".git/info/exclude"), /runizer/);
});

test("CG-06 a run that was cut keeps the folder: the next start says where it stopped", (t) => {
  const project = new Project(t);
  project.runizer("start", "--run", "one");
  const [folder] = project.runs();
  const [created, state] = project.journal();
  project.write(`${folder}/journal.jsonl`, [created, state].map((line) => JSON.stringify(line)).join("\n"));
  // As its process left it: killed.
  const id = folder?.split("/").at(-1);
  project.write(
    ".runizer/local/lock",
    JSON.stringify({ wave: id, pid: 1, boot: "before", since: "1", space: "x" }),
  );
  const second = project.runizer("start", "--run", "two");
  assert.equal(second.status, 2);
  assert.match(second.stdout, /one-\w{4} is not over in this folder: its journal ends at .*stopped in needs/);
  assert.match(second.stdout, /another working folder: git worktree add/);
  assert.equal(project.runs().length, 1);
});

test("CG-06 a lock without a journal, or that cannot be read, is never taken over: the line to type is said", (t) => {
  const project = new Project(t);
  const wave = "20261222-x-91bd";
  for (const [text, said] of [
    [
      JSON.stringify({ wave, pid: 1, boot: "before", since: "1", space: "x" }),
      /it has no journal yet[\s\S]*rm \.runizer\/local\/lock/,
    ],
    ["", /cannot be read[\s\S]*rm \.runizer\/local\/lock/],
  ] as const) {
    project.write(".runizer/local/lock", text);
    const run = project.runizer("start", "--run", "one");
    assert.equal(run.status, 2);
    assert.match(run.stdout, said);
  }
});

test("CG-B0 an unknown option is refused", (t) => {
  const project = new Project(t);
  assert.equal(project.runizer("start", "--run", "--fast", "a need").status, 2);
  assert.deepEqual(project.runs(), []);
});

test("CG-B2 `start` is cut, and the work ends all the same", async (t) => {
  const project = new Project(t);
  const start = project.runizerLeft("start", "--run", "x");
  while (project.runs().length === 0) await wait(5);
  // As the terminal does: to all that this command started.
  process.kill(-(start.pid ?? 0), "SIGINT");
  await once(start, "exit");
  for (let tries = 0; tries < 1000 && project.journal().at(-1)?.kind !== "question-opened"; tries += 1)
    await wait(20);
  assert.match(project.runizer("status").stdout, /waits for an answer/);
  project.answer();
  assert.equal(project.held(), null);
  assert.match(project.read(`${project.runs()[0]}/result.md`), /Given up:/);
});

test("DR-08 a defect of the working process is shown, not waited for", (t) => {
  const project = new Project(t);
  project.runizer("start", "--run", "one");
  project.write(
    `${project.runs()[0]}/journal.jsonl`,
    '{"n":1,"at":"2026-12-22T10:00:00.000Z","kind":"noted","what":"submodules","text":"x"}\n',
  );
  const wave = project.runs()[0]?.split("/").at(-1);
  project.write(
    ".runizer/local/lock",
    JSON.stringify({ wave, pid: 1, boot: "before", since: "1", space: "x" }),
  );
  const run = project.runizer("start", "--run", "two");
  assert.equal(run.status, 1);
  assert.match(run.stdout, /A defect of Runizer:[\s\S]*noted before the journal is created/);
});

test("DR-08 a defect once the work has begun is shown too, and `start` does not wait", (t) => {
  const project = new Project(t);
  // The tests of the project put a file in the place of the restore points: none can be taken.
  const settings = project.read(".runizer/settings.yaml");
  const breaks = 'run: "rm -r .runizer/local/restore; echo x > .runizer/local/restore; ';
  project.write(
    ".runizer/settings.yaml",
    settings.replace(/run: ([^,]*)/, (_, run) => `${breaks}${run}"`),
  );
  project.commit();
  const run = project.runizer("start", "--run", "x");
  assert.equal(run.status, 1);
  assert.match(run.stdout, /stopped in needs[\s\S]*A defect of Runizer:[\s\S]*restore/);
});

test("CG-B2 a working process that is killed: `start` says that the work stopped", async (t) => {
  const project = new Project(t);
  const settings = project.read(".runizer/settings.yaml");
  project.write(".runizer/settings.yaml", settings.replace(/run: [^,]*/, "run: sleep 20"));
  project.commit();
  const start = project.runizerLeft("start", "--run", "x");
  let said = "";
  start.stdout.setEncoding("utf8").on("data", (part) => {
    said += part;
  });
  while (kinds(project).at(-1) !== "tests-started") await wait(20);
  const second = project.runizer("start", "--run", "y");
  assert.match(second.stdout, /works now in this folder[\s\S]*git worktree/);
  assert.doesNotMatch(second.stdout, /remove/);
  process.kill(project.held()?.pid ?? 0, "SIGKILL");
  const [exit] = await once(start, "exit");
  assert.equal(exit, 4);
  assert.match(said, /stopped in needs/);
});

test("CG-83 CG-25 many files unknown to git stop nothing; the settings of the human are shown", (t) => {
  const project = new Project(t);
  for (let index = 0; index < 2000; index += 1) project.write(`many/a-file-with-a-long-name-${index}.js`, "");
  const settings = project.read(".runizer/settings.yaml");
  project.write(
    ".runizer/settings.yaml",
    `${settings}actions: {allow: [{run: make b, target: b}], never: [{target: e}]}\ninstruction: Say it in French\ncommit_trailer: "Refs: A-1"\n`,
  );
  project.git("commit", "-qam", "settings");
  const run = project.runizer("start", "--run", "x");
  assert.equal(run.status, 0, run.stdout);
  for (const said of [
    /and 1990 more/,
    /Say it in French/,
    /Refs: A-1/,
    /allowed .*make b, in \., on b/,
    /never .* on e/,
    /seen in junit\.xml/,
  ])
    assert.match(run.stdout, said);
  assert.match(project.runizer("start", "--run", "x".repeat(20_000)).stdout, /10000 at most/);
});

test("a program installed in a folder with a space and an accent starts all the same", (t) => {
  const project = new Project(t);
  const place = join(new Project(t).top, "a é");
  for (const name of ["src", "package.json"]) cpSync(name, join(place, name), { recursive: true });
  symlinkSync(resolve("node_modules"), join(place, "node_modules"));
  const run = spawnSync(process.execPath, [join(place, "src/cli/main.ts"), "start", "--run", "x"], {
    ...{ cwd: project.top, env: project.env, encoding: "utf8" },
  });
  assert.match(run.stdout, /needs: an agent works/);
});
