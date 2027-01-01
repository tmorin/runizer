// A run that is not light: its needs, its design and its planning, read together before any code.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { type TestContext, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { PLAN_EXAMPLES } from "../../src/agents/plan-forms.ts";
import { page } from "../tools/ends.ts";
import { client } from "../tools/mcp.ts";
import { PROGRAM, Project } from "../tools/project.ts";
import { FILES, I1, K3, PLAN_OF_RUN, planned, planWithAction, task, verdict } from "../tools/results.ts";
import { END, endsWith, roadmapWith, run } from "../tools/wave.ts";

const all = Object.values(PLAN_OF_RUN).map((result) => ({ result }));
const [asked, design, , pass] = all;
/** The code of the two tasks, then the reader of the whole. */
const code = [{ result: task(), files: FILES }, { result: task() }, { result: verdict() }];
const start = (t: ConstructorParameters<typeof Project>[0], ...answers: (object | undefined)[]) => {
  const project = new Project(t);
  project.agentsAnswer(...answers.map((one) => one ?? {}));
  return { project, said: project.toTheEnd("--run", "The total is wrong").stdout };
};
const launched = (project: Project) =>
  project
    .journal()
    .flatMap((one) => (one.kind === "launch-started" ? [`${one["activity"]} ${one["attempt"]}`] : []));
const FIRST = ["needs 1", "design 1", "planning 1", "review-plan 1"];
const CODE = ["task 1", "task 1", "verification 1", "retrospective 1"];

test("RN-02 RN-40 a run that is not light is planned, read, then done task by task, with one commit @common", (t) => {
  const { project, said } = start(t, ...all, ...code);
  assert.match(said, /Done\.\nOne commit, on the branch /);
  assert.deepEqual(launched(project), [...FIRST, ...CODE]);
  assert.equal(project.git("log", "--format=%s", "-1"), "feat(export): give the invoices as CSV");
  assert.equal(project.status(), "");
  assert.match(
    said,
    /T1: begins[\s\S]*K1: yes[\s\S]*T1: passed[\s\S]*T2: begins[\s\S]*K2: yes[\s\S]*T2: passed\n.*verification/,
  );
  const briefs = project.launches().map((one) => one.brief);
  // Each phase receives those before it, and what the checks answer today.
  assert.deepEqual(
    briefs
      .slice(0, 4)
      .map((brief) => [...brief.matchAll(/^### (The needs|Accepted: \w+)$/gm)].map((one) => one[1])),
    [
      [],
      ["The needs"],
      ["The needs", "Accepted: design"],
      ["The needs", "Accepted: design", "Accepted: planning"],
    ],
  );
  assert.match(briefs[1] ?? "", /"id":"K1".*Today: not yet\n.*"id":"K2".*Today: already true/);
  assert.doesNotMatch(briefs[1] ?? "", /do not change any more|Files named/);
  assert.match(page(project), /^Full form, /m);
  assert.match(page(project), /T1, `total has two decimals`, seen to pass/);
  assert.match(page(project, "design"), /src\/export\.js/);
  assert.match(
    page(project, "plan"),
    /^- \*\*T1, done\.\*\* [\s\S]*^- \*\*T2, done\.\*\* .*\n {2}- makes true .*\n {2}- after T1\n/m,
  );
  assert.match(
    page(project),
    /^- \*\*N1\. .*\n {2}- K1\. .* \*\*yes\*\*, the script saw .* \(T1\)\n {2}- K2\. .* \(T2\)$/m,
  );
  assert.doesNotMatch(page(project), /## Not proven/);
  assert.match(page(project), /\| T2, task \|[\s\S]*^- T1: \d.* s; [\d,]+ tokens read[\s\S]*^- T2: /m);
  const journal = project.read(`${project.runs()[0]}/journal.jsonl`);
  assert.match(
    journal,
    /"activity":"task",.*"size":"small".*"task":"T2","work":"mechanical"|"activity":"task","task":"T2","work":"mechanical",.*"size":"small"/,
  );
  assert.match(journal, /"of":"task","task":"T2","from":"running","to":"passed"/);
});

test("RN-42 CG-32 a task whose check is not true is done once more, on its files, and knows why @common", (t) => {
  const { project, said } = start(t, ...all, { result: task({ did: "nothing yet" }) }, ...code);
  assert.match(said, /K1: no[\s\S]*T1: refused, done again[\s\S]*Done\.\nOne commit/);
  assert.match(page(project), /^- T1: \*\*refused\*\* by the script, and done again: K1 not true$/m);
  assert.deepEqual(launched(project).slice(4), [
    "task 1",
    "task 2",
    "task 1",
    "verification 1",
    "retrospective 1",
  ]);
  const briefs = project.launches().map((one) => one.brief);
  assert.match(
    briefs[5] ?? "",
    /K1: the script ran the test "total has two decimals" alone[\s\S]*nothing yet/,
  );
  // The next task knows what this one did, and receives nothing of its rounds.
  assert.match(briefs[6] ?? "", /Tasks done before.*\n\n- T1: /);
  assert.doesNotMatch(briefs[6] ?? "", /The round before|nothing yet/);
});

test("RN-43 CG-42 CG-83 CG-08 CG-C1 a sensitive task is read at once, for what it changed alone; what its readers left goes to the next one", (t) => {
  const [open] = PLAN_EXAMPLES["read-task"].statements;
  const reads = (outcome: string, ...findings: object[]) => ({
    result: { ...pass?.result, outcome, statements: findings.map((one) => ({ ...open, ...one })) },
  });
  const choice = PLAN_EXAMPLES.task.statements.at(-1);
  const chose = (from: string[], ...ids: string[]) => ids.map((id) => ({ ...choice, id, from }));
  // It may cite the finding that it was given.
  const first = [...chose(["K1"], "D3", "D4"), ...chose(["T1", "F9"], "D5")];
  const noted = { id: "F2", severity: "noted", on: undefined, text: "One case is not tested" };
  const { project, said } = start(
    ...([t, asked, design, planned({ work: "sensitive" }, { work: "sensitive" })] as const),
    reads("pass", { id: "F9", severity: "noted" }),
    ...[{ result: { ...task(), statements: first }, files: FILES }, reads("rework", {})],
    ...[
      { result: { ...task(), statements: chose(["K1"], "D3") } },
      reads("pass", { status: "closed" }, noted),
    ],
    ...[{ result: task(), files: { "docs/help.md": "How to export\n" } }, reads("pass"), code[2]],
  );
  assert.match(said, /Done\.\nOne commit/);
  assert.deepEqual(launched(project).slice(4), [
    ...["task 1", "read-task 1", "task 2", "read-task 2"],
    ...["task 1", "read-task 1", "verification 1", "retrospective 1"],
  ]);
  const [author = "", reader = "", again = "", closer = "", next = "", last = ""] = project
    .launches()
    .slice(4)
    .map((one) => one.brief);
  assert.match(author, /Left open by the agent who read the plan[\s\S]*"id":"F9"/);
  assert.match(reader, /"src\/total\.js", changed; \*\*outside the plan\*\*/);
  assert.match(again, /Found by the agent who read it:\*\*\n\n- .*"id":"F1"/);
  assert.match(closer, /Found before:/);
  assert.match(next, /the tasks before\.\*\*[^\n]*\n\n- \{"text":"One case is not tested"[^\n]*\n\n/);
  assert.doesNotMatch(author + again, /readers of the tasks before/);
  assert.match(next, /never to be given to something new:\*\* D3, D4, D5\n/);
  assert.match(last, /Files changed, seen by the script:\*\*\n\n- "docs\/help\.md", added\n\n/);
  // The commit holds what all of them did.
  const names = project.git("show", "--name-only", "--format=", "HEAD");
  for (const name of ["docs/help.md", "src/total.js", "test/total.test.js"])
    assert.ok(names.includes(name), name);
});

test("RN-30 RN-43 RN-51 S-171 CG-C2 a task with a test of its own is seen by it; a hard one, or one with a reading, waits for the last reader", (t) => {
  const own = planned(
    { check: { test: "test/total.test.js › total of one price" }, work: "hard" },
    { check: { read: "src/total.js", why: "a text" } },
  );
  const first = { ...code[0], files: { ...FILES, "left.log": "x" }, unnamed: ["left.log"] };
  const { project, said } = start(t, asked, design, own, pass, first, ...code.slice(1));
  assert.match(said, /Done\.\nOne commit/);
  assert.deepEqual(launched(project).slice(4), CODE);
  assert.match(said, /T1: yes, .*"total of one price"/);
  assert.match(said, /T2: begins\n(.*L6.*\n)+.*T2: passed/);
  // Who is told what each task left.
  const reader = project.launches().at(-1)?.brief ?? "";
  assert.match(reader, /a reading, that is yours\n\n.*\n\n- \{"id":"T2"/);
  assert.match(reader, /Put back by the script,.*"left\.log"/);
  assert.match(reader, /never to be weakened/);
});

test("RN-30 CG-C3 a task may not touch what sets up a harness, whatever the way it is written; the rest is shown to the reader", (t) => {
  const wrong = planned({ files: ["./.runizer/settings.yaml", "docs/knowledge/a.md"] });
  const without = planned({ check: { read: "src/export.js", why: "a preparation" } });
  const { project } = start(t, asked, design, wrong, without, pass);
  const briefs = project.launches().map((one) => one.brief);
  const refusals = briefs[3]?.match(/^- "T1: files: .*$/gm);
  assert.equal(refusals?.length, 2);
  assert.match(
    briefs[4] ?? "",
    /for you to judge\n\n- K1: no task makes this check true\n- no demand quotes: "The total is wrong"/,
  );
});

test("EN-39 CG-8B what the tests write between two tasks is no part of the change, unless a task then changes it", (t) => {
  const noisy = FILES["test/total.test.js"].replace(
    "import { total }",
    'import { existsSync, writeFileSync } from "node:fs";\nif (!existsSync("out.txt")) writeFileSync("out.txt", "x");\nimport { total }',
  );
  const first = { result: task(), files: { ...FILES, "test/total.test.js": noisy } };
  const hard = planned({}, { work: "hard" });
  const run = (...files: object[]) =>
    start(
      t,
      asked,
      design,
      hard,
      pass,
      first,
      { result: task(), files: Object.assign({}, ...files) },
      pass,
      code[2],
    );
  const { project, said } = run({ "docs/help.md": "How" });
  assert.match(said, /left alone: out\.txt[\s\S]*Done\.\nOne commit/);
  assert.equal(project.status(), "?? out.txt");
  assert.doesNotMatch(project.launches()[6]?.brief ?? "", /"out\.txt"/);
  const other = run({ "out.txt": "by the task" }).project;
  assert.equal(other.git("status", "--porcelain"), "");
  assert.match(other.launches()[6]?.brief ?? "", /"out\.txt", added; \*\*outside the plan/);
});

test("CG-1A RN-11 EN-39 a check that is a command goes from not yet to yes, and what it writes is put back", (t) => {
  // It writes in a file that git follows, as a command wrongly judged harmless would.
  const command = "echo seen >> test/total.test.js; grep -c toFixed src/total.js";
  const [, , K1, K2] = PLAN_OF_RUN.needs.statements;
  const see = { command, expects: { exit: 0, output: "1" }, harmless: true };
  const statements = [...PLAN_OF_RUN.needs.statements.slice(0, 2), { ...K1, see }, K2];
  const read = { result: { ...PLAN_OF_RUN["review-plan"], fields: { harmless: ["K1"] } } };
  const needs = { result: { ...PLAN_OF_RUN.needs, statements } };
  const { project, said } = start(t, needs, design, all[2], read, ...code);
  assert.match(said, /K1: not yet, command: [\s\S]*K1: yes, command: [\s\S]*Done\./);
  // The task after it is told what was seen, not what was true at the start.
  assert.match(project.launches()[5]?.brief ?? "", /"id":"K1".*Today: yes/);
  assert.match(said, /put back/);
  assert.doesNotMatch(project.read("test/total.test.js"), /seen/);
});

/** A run whose plan holds this command, which cannot be undone; `.git/gone` shows that it is done, a line for each time. */
function withAction(t: TestContext, command: string, before?: (project: Project) => void) {
  const project = new Project(t);
  before?.(project);
  const gone = join(project.top, ".git", "gone");
  const see = { command: `test -s ${gone}`, expects: { exit: 0 }, harmless: true };
  const plan = planWithAction({ ...K3, see }, { ...I1, command });
  project.agentsAnswer(...Object.values(plan).map((result) => ({ result })), ...code);
  const times = () => (existsSync(gone) ? readFileSync(gone, "utf8").trim().split("\n").length : 0);
  return { project, times, asked: project.runizer("start", "--run", "The total is wrong").stdout };
}

test("RN-35 RN-45 CG-67 FM-09 EN-39 only a typed yes lets the script do what cannot be undone: once, at the end, in one commit", async (t) => {
  const command = "echo x >> .git/gone; echo more >> test/total.test.js; printf 'the-%s' password";
  // Changed and not committed, the settings stop the start (CG-83), unless git is told to read another commit in place of the last.
  const { project, times, asked } = withAction(t, command, (one) => {
    const settings = ".runizer/settings.yaml";
    const allow = [{ run: command, target: I1.target }];
    one.write(settings, `${one.read(settings)}actions: ${JSON.stringify({ allow })}\n`);
    one.git("add", settings);
    const tree = one.git("write-tree").trim();
    one.git("replace", "HEAD", one.git("commit-tree", tree, "-m", "settings").trim());
  });
  assert.match(asked, /`actions\.allow` does not count, and you are asked/);
  assert.ok(
    asked.includes(
      `\n  Command: ${command}\n  Folder:  the top of the project\n  Target:  the store of the shop\nWhy: `,
    ),
  );
  // Before any code is paid for.
  assert.equal(project.launches().length, 4);
  const said = project.answer("yes").stdout;
  assert.match(said, /Refused \(CG-67\)[\s\S]*only the human says so[\s\S]*runizer answer q-1 yes/);
  // By MCP, even if the harness gives a terminal to the server.
  const mcp = await client(project, true);
  assert.match(await mcp.call("answer", { question: "q-1", option: "yes" }), /only the human says so/);
  assert.equal(project.launches().length, 4);
  const end = project.typed("answer", "q-1", "yes");
  assert.match(end, /changed by the tests or a command, and put back: test\/total\.test\.js/);
  assert.match(end, /K3: yes, command: [\s\S]*Done\.\nRun by the script at .*: done\..*\nOne commit/);
  assert.equal(times(), 1);
  assert.doesNotMatch(project.read("test/total.test.js"), /more/);
  // What it printed stays on this machine.
  assert.doesNotMatch(project.git("show", "HEAD"), /the-password/);
  const printed = `${project.local()}/raw/${readdirSync(join(project.top, project.local(), "raw")).find((one) => one.startsWith("action-"))}`;
  assert.equal(project.read(`${printed}/output.txt`), "the-password");
  // Who writes the code knows what is not theirs, and that it is not true yet.
  const brief = project.launches()[4]?.brief ?? "";
  assert.match(brief, /### What cannot be undone\n\nThe script does this[\s\S]*"id":"I1"/);
  assert.match(page(project, "plan"), /^- \*\*I1[\s\S]*`echo x >> \.git\/gone;/m);
});

test("RN-45 CG-8B a file that is not of the run, changed while the human puts an action right, asks nothing again", (t) => {
  const { project, times } = withAction(t, "echo x >> .git/begun");
  assert.match(project.typed("answer", "q-1", "yes"), /K3 is not true though I1 is done/);
  project.write(".git/gone", "x\n");
  project.write("notes.txt", "mine");
  const said = project.answer("done").stdout;
  assert.match(
    said,
    /left alone: notes\.txt[\s\S]*Done\.\nRun by the script at .*: done\..*\nDone, as the human says, and not to be undone\..*\nOne commit/,
  );
  assert.equal(project.read(".git/begun"), "x\n");
  assert.equal(times(), 1);
});

test("SC-04 WV-44 CG-67 in a wave, a typed yes before the first run serves its run alone; a no, passed on, gives up its own and the others read why", (t) => {
  const project = new Project(t);
  const command = "echo x >> .git/gone";
  project.agentsAnswer(
    ...roadmapWith(["r01", { command }], ["r02", { command: "echo x >> .git/never" }]),
    ...endsWith("one", "C4", { command }, ".git/gone"),
    ...[...run("three"), ...END],
  );
  assert.match(project.wave().stdout, /I1 of the roadmap, which ends r01/);
  assert.match(project.answer("yes").stdout, /Refused \(CG-67\)/);
  assert.match(project.typed("answer", "q-1", "yes"), /I2 of the roadmap, which ends r02/);
  const before = project.launches().length;
  const end = project.answer("give-up", "the store stays").stdout;
  assert.match(end, /r02 was given up: the human said no/);
  assert.equal(project.read(".git/gone"), "x\n");
  assert.ok(!existsSync(join(project.top, ".git/never")));
  const [needs, design, planning] = project.launches().slice(before);
  for (const one of [needs, design, planning]) {
    assert.match(one?.brief ?? "", /the human has allowed these very lines[\s\S]*echo x >> \.git\/gone/);
    assert.match(one?.brief ?? "", /the store stays/);
    // A bare yes directs nobody.
    assert.doesNotMatch(one?.brief ?? "", /human:q-1/);
  }
});

/** The same, allowed, and stopped at this moment: `kill.ts`. */
function stoppedAt(t: TestContext, moment: string, command: string) {
  const made = withAction(t, command);
  const folder = mkdtempSync(join(tmpdir(), "runizer-acts-"));
  t.after(() => rmSync(folder, { recursive: true }));
  writeFileSync(join(folder, "asked.json"), JSON.stringify([moment]));
  Object.assign(made.project.env, {
    ...{ STOPS: folder, NODE_OPTIONS: `--import ${resolve("test/tools/kill.ts")}` },
  });
  const cut = made.project.typed("answer", "q-1", "yes");
  assert.deepEqual(JSON.parse(readFileSync(join(folder, "asked.json"), "utf8")), [], cut);
  return { ...made, cut };
}

test("CG-65 CG-93 EN-36 killed while it does what cannot be undone, Runizer names what moves, waits for its end, asks, and never does it again", async (t) => {
  // It moves until it is let go, or 30 seconds: no test leaves it behind.
  const command =
    "for i in $(seq 600); do test -e .git/go && break; sleep 0.05; done; echo x >> .git/gone; echo half of it";
  const { project, times, cut } = stoppedAt(t, "^line action-started then during sh", command);
  const named = /still moving\. To end that: kill \d+/;
  assert.match(cut, named);
  assert.match(project.runizer("status").stdout, named);
  assert.match(
    project.runizer("close").stdout,
    /Refused \(CG-65\)[\s\S]*kill \d+[\d ]*\), then runizer close/,
  );
  // One that waits is paused at once; the next one waits again.
  const dead = project.held()?.pid;
  const waits = spawn(process.execPath, [PROGRAM, "start"], { cwd: project.top, env: project.env });
  let said = "";
  waits.stdout.on("data", (part) => {
    said += part;
  });
  const ended = once(waits, "close");
  while (project.held()?.pid === dead || !said) await sleep(20);
  assert.match(said, named);
  assert.match(project.runizer("pause").stdout, named);
  await ended;
  assert.equal(times(), 0);
  project.write(".git/go", "");
  assert.match(
    project.typed("start"),
    /Is it to be done again\?[\s\S]*The last lines that it printed:\n {2}half of it/,
  );
  // It may hold a secret: whoever asks for an assistant is given its place only.
  const mcp = await client(project);
  for (const told of [project.runizer("status").stdout, await mcp.call("status"), await mcp.call("follow")]) {
    assert.match(told, /raw\/action-\d+\/output\.txt[\s\S]*the human alone reads it/);
    assert.doesNotMatch(told, /last lines that it printed/);
  }
  assert.match(project.answer("again").stdout, /Refused \(CG-67\)/);
  assert.match(
    project.answer("done").stdout,
    /K3: yes[\s\S]*Done\.\nRun by the script at .*its end is not known\..*\nDone, as the human says, and not to be undone\..*\nOne commit/,
  );
  assert.equal(times(), 1);
});

test("CG-93 EN-36 EN-39 a pause waits for what cannot be undone; its end is known even if it moved the project, and it is not asked about", (t) => {
  const command =
    "sleep 0.3; echo x >> .git/gone; echo more >> test/total.test.js; git commit -qm moved -- test";
  const { project, times, cut } = stoppedAt(t, "pause ^line action-started then during sh", command);
  const [ended, last] = project.journal().slice(-2);
  assert.deepEqual([ended?.kind, ended?.["exit"]], ["action-ended", 0], cut);
  assert.deepEqual([last?.kind, last?.["reason"]], ["paused", "project-moved"]);
  project.git("reset", "-q", "--soft", "HEAD~1");
  const end = project.runizer("start").stdout;
  assert.match(end, /K3: yes[\s\S]*Done\.\nRun by the script at .*: done\..*\nOne commit/);
  assert.equal(times(), 1);
  assert.doesNotMatch(project.git("show", "HEAD:test/total.test.js"), /more/);
});
