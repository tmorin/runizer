// A run that is not light: its needs, its design and its planning, read together before any code.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { PLAN_EXAMPLES } from "../../src/agents/plan-forms.ts";
import { page } from "../tools/ends.ts";
import { Project } from "../tools/project.ts";
import { FILES, PLAN_OF_RUN, planned, task, verdict } from "../tools/results.ts";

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

test("RN-45 CG-64 a run alone stops to say the command; the human does it, says so, and the work ends with what it gave", (t) => {
  const project = new Project(t);
  const gone = join(project.top, ".git", "gone");
  const see = { command: `test -e ${gone}`, expects: { exit: 0 }, harmless: true };
  const { needs, planning, "review-plan": review } = PLAN_OF_RUN;
  const K3 = { ...needs.statements[2], id: "K3", see };
  const answers = ["K1", "K2", "K3"].map((check) => ({ check, how: "so" }));
  const I1 = {
    ...{ type: "I", id: "I1", text: "The old column is removed", from: ["K3"], command: "./remove old" },
    ...{ target: "the store of the shop", other_way: "the law says to remove it" },
  };
  project.agentsAnswer(
    { result: { ...needs, statements: [...needs.statements, K3] } },
    { result: { ...PLAN_OF_RUN.design, fields: { ...PLAN_OF_RUN.design.fields, answers } } },
    { result: { ...planning, statements: [...planning.statements, I1] } },
    { result: { ...review, fields: { harmless: ["K3"] } } },
    ...code,
  );
  const { stdout } = project.runizer("start", "--run", "The total is wrong");
  assert.match(stdout, /On the store of the shop, in the top of the project, type: \.\/remove old/);
  // Who writes the code knows what is not theirs, and that it is not true yet.
  assert.match(
    project.launches()[4]?.brief ?? "",
    /### What cannot be undone\n\nThe human does this by hand[\s\S]*"id":"I1"/,
  );
  const launched_before = project.launches().length;
  writeFileSync(gone, "");
  assert.match(project.answer("done").stdout, /K3: yes, command: [\s\S]*Done\.\nOne commit/);
  // No agent reads or writes again after it.
  assert.equal(project.launches().length, launched_before);
  assert.match(page(project, "plan"), /^- \*\*I1[\s\S]*`\.\/remove old`/m);
});
