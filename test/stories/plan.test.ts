// A run that is not light: its needs, its design and its planning, read together before any code.
import assert from "node:assert/strict";
import { test } from "node:test";
import { PLAN_EXAMPLES } from "../../src/agents/plan-forms.ts";
import { page } from "../tools/ends.ts";
import { Project } from "../tools/project.ts";
import { ask, E, FILES, K, N, needs, PLAN_OF_RUN, task, verdict, work } from "../tools/results.ts";

const all = Object.values(PLAN_OF_RUN).map((result) => ({ result }));
const [asked, design, planning, pass] = all;
const [F1] = PLAN_EXAMPLES["review-plan"].statements;
const refused = (...findings: object[]) => ({
  result: { ...PLAN_EXAMPLES["review-plan"], statements: findings.map((one) => ({ ...F1, ...one })) },
});
const closed = (...ids: string[]) => ({
  result: { ...pass?.result, statements: ids.map((id) => ({ ...F1, id, status: "closed" })) },
});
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
const CODE = ["task 1", "task 1", "verification 1"];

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

const [T1, T2] = PLAN_EXAMPLES.planning.statements;
const planned = (one: object, other: object = {}) => ({
  result: {
    ...PLAN_OF_RUN.planning,
    statements: [
      { ...T1, ...one },
      { ...T2, ...other },
    ],
  },
});
const found = (...findings: object[]) => ({
  result: {
    ...PLAN_EXAMPLES["read-task"],
    statements: findings.map((one) => ({ ...PLAN_EXAMPLES["read-task"].statements[0], ...one })),
  },
});

test("RN-42 CG-32 a task whose check is not true is done once more, on its files, and knows why @common", (t) => {
  const { project, said } = start(t, ...all, { result: task({ did: "nothing yet" }) }, ...code);
  assert.match(said, /K1: no[\s\S]*T1: refused, done again[\s\S]*Done\.\nOne commit/);
  assert.match(page(project), /^- T1: \*\*refused\*\* by the script, and done again: K1 not true$/m);
  assert.deepEqual(launched(project).slice(4), ["task 1", "task 2", "task 1", "verification 1"]);
  const briefs = project.launches().map((one) => one.brief);
  assert.match(
    briefs[5] ?? "",
    /K1: the script ran the test "total has two decimals" alone[\s\S]*nothing yet/,
  );
  // The next task knows what this one did, and receives nothing of its rounds.
  assert.match(briefs[6] ?? "", /Tasks done before.*\n\n- T1: /);
  assert.doesNotMatch(briefs[6] ?? "", /The round before|nothing yet/);
});

test("RN-42 a task refused twice: the run ends, says which one and why, and its work stays", (t) => {
  const nothing = { result: task(), files: { "src/other.js": "1" } };
  const { project, said } = start(t, ...all, nothing, nothing);
  assert.match(said, /Given up: T1, done 2 times, is still refused: K1 \(.*total has two decimals\): no/);
  assert.match(said, /Nothing is committed/);
  assert.match(page(project, "plan"), /^- \*\*T1, not done\./m);
  assert.match(project.status(), /src\/other\.js/);
});

test("RN-43 CG-42 a sensitive task is read at once; its finding is a round, that the reader closes", (t) => {
  const { project, said } = start(
    ...([t, asked, design, planned({ work: "sensitive" }), pass] as const),
    ...[code[0], found({}), { result: task() }, found({ status: "closed" }), ...code.slice(1)].map(
      (one, index) => (index === 3 ? { result: { ...one?.result, outcome: "pass" } } : one),
    ),
  );
  assert.match(said, /Done\.\nOne commit/);
  assert.deepEqual(launched(project).slice(4), [
    ...["task 1", "read-task 1", "task 2", "read-task 2"],
    ...["task 1", "verification 1"],
  ]);
  const briefs = project.launches().map((one) => one.brief);
  assert.match(briefs[5] ?? "", /"src\/total\.js", changed; \*\*outside the plan\*\*/);
  assert.match(briefs[6] ?? "", /Found by the agent who read it:\*\*\n\n- .*"id":"F1"/);
  assert.match(briefs[7] ?? "", /Found before:/);
});

test("CG-83 a reader of a task sees what this task changed; the commit holds what all of them did", (t) => {
  const { project } = start(
    ...([t, asked, design, planned({}, { work: "sensitive" }), pass, code[0]] as const),
    ...[{ result: task(), files: { "docs/help.md": "How to export\n" } }, pass, code[2]],
  );
  const read = project.launches()[6]?.brief ?? "";
  assert.match(read, /Files changed, seen by the script:\*\*\n\n- "docs\/help\.md", added\n\n/);
  const names = project.git("show", "--name-only", "--format=", "HEAD");
  for (const name of ["docs/help.md", "src/total.js", "test/total.test.js"])
    assert.ok(names.includes(name), name);
});

test("RN-43 what the reader of a task only notes is given to the tasks after, not to its own", (t) => {
  const one = { severity: "noted", on: undefined };
  const note = found({ ...one, id: "F1", text: "One case is not tested" });
  const { project, said } = start(
    ...([t, asked, design, planned({ work: "sensitive" }), pass] as const),
    ...[code[0], { result: { ...note.result, outcome: "pass" } }, ...code.slice(1)],
  );
  assert.match(said, /Done\./);
  const briefs = project.launches().map((one) => one.brief);
  assert.match(
    briefs[6] ?? "",
    /the tasks before\.\*\*[^\n]*\n\n- \{"text":"One case is not tested"[^\n]*\n\n/,
  );
  assert.doesNotMatch(briefs[4] ?? "", /readers of the tasks before/);
});

test("RN-30 a task with a test of its own is seen by it; one with a reading waits for its reader", (t) => {
  const own = planned(
    { check: { test: "test/total.test.js › total of one price" } },
    { check: { read: "src/total.js", why: "a text" } },
  );
  const { project, said } = start(t, asked, design, own, pass, ...code);
  assert.match(project.launches().at(-1)?.brief ?? "", /a reading, that is yours\n\n.*\n\n- \{"id":"T2"/);
  assert.match(said, /T1: yes, .*"total of one price"/);
  assert.match(said, /T2: begins\n(.*L6.*\n)+.*T2: passed/);
});

test("CG-42 CG-45 CG-47 a finding on the design: the design and the planning are done again, not the needs", (t) => {
  const noted = { id: "F2", severity: "noted", on: "K1" };
  const { project, said } = start(
    t,
    ...all.slice(0, 3),
    refused({ on: "T1" }, { id: "F3", on: "D2" }, noted),
    design,
    planning,
    {
      result: { ...pass?.result, statements: [...closed("F1", "F3").result.statements, { ...F1, ...noted }] },
    },
  );
  assert.match(said, /design, again: refused by its reader/);
  assert.deepEqual(launched(project).slice(0, 7), [...FIRST, "design 2", "planning 2", "review-plan 2"]);
  const [author = "", , reader = ""] = project
    .launches()
    .slice(4)
    .map((one) => one.brief);
  assert.match(author, /### The needs/);
  assert.doesNotMatch(author, /### Accepted/);
  assert.match(author, /### The round before[\s\S]*"id":"F3"[\s\S]*Your result:[\s\S]*`approach`/);
  assert.match(
    reader,
    /Found before:[\s\S]*"id":"F3"[\s\S]*Changed since, added or taken out,\*\* statements then fields: none$/m,
  );
  assert.match(
    page(project),
    /^- L4, review-plan: \*\*refused\*\*\n {2}- F\d+, serious: [\s\S]*^- L7, review-plan: passed\n {2}- F\d+, noted: /m,
  );
});

test("RN-11 RN-14 a finding on the needs: their checks are looked for again, and a run once read stays full", (t) => {
  const other = needs({ statements: [...needs().statements, { ...K, id: "K2" }] });
  const { project } = start(
    t,
    ...all.slice(0, 3),
    refused({ on: "needs" }),
    { result: other },
    design,
    planning,
    closed("F1"),
  );
  assert.deepEqual(launched(project).slice(4, 8), ["needs 2", "design 2", "planning 2", "review-plan 2"]);
  const checked = project
    .journal()
    .flatMap((one) => (one.kind === "checked" ? [`${one["check"]} ${one["answer"]}`] : []));
  assert.deepEqual(checked, ["K1 not-yet", "K2 already-true", "K1 not-yet", "K2 not-yet"]);
  // All the tests once, and one of them alone: nothing more, whatever the number of checks and of rounds.
  assert.equal(project.journal().filter((one) => one.kind === "tests-started").length, 2);
});

test("CG-40 S-167 a plan read three times and still refused: the run ends, says why, and shows the plan", (t) => {
  const again = [planning, refused({ on: "planning" })];
  const { project, said } = start(t, asked, design, ...again, ...again, ...again, { result: ask("F1") });
  assert.match(said, /Given up: the plan was read 3 times, and still refused: F1: /);
  assert.deepEqual(launched(project).slice(-3), ["planning 3", "review-plan 3", "diagnosis 1"]);
  assert.match(page(project, "plan"), /^- \*\*T1, not done\./m);
});

test("CG-C1 CG-15 a design that cites nothing known is asked once more, and what it wrote is put back", (t) => {
  const [choice] = PLAN_EXAMPLES.design.statements;
  const wrong = { result: { ...PLAN_OF_RUN.design, statements: [{ ...choice, from: ["K9"] }] } };
  const { project, said } = start(t, asked, { ...wrong, files: { "src/total.js": "broken" } }, wrong);
  assert.match(said, /Given up: design, asked twice, gave a wrong result: D2: from: K9 does not exist/);
  assert.equal(project.status(), "");
});

test("CG-02 a rework cut short: the page says which part is the one that was refused", (t) => {
  const back = { result: { ...PLAN_OF_RUN.planning, outcome: "handed-back", reason: "it cannot be cut" } };
  const { project } = start(t, ...all.slice(0, 3), refused({ on: "design" }), design, back);
  assert.doesNotMatch(page(project, "design"), /Of the round before/);
  assert.match(page(project, "plan"), /^Of the round before: the plan was refused/m);
  assert.match(
    page(project),
    /^The plan was refused.* Of the round before: planning\.\n\nChosen without you, not confirmed: \d+ in \[design\]/m,
  );
  assert.match(page(project), /review-plan: \*\*refused\*\*\n {2}- F\d+, serious/);
});

test("RN-14 the script says that a run is not light, whatever its author says", (t) => {
  const many = needs({ fields: { ...needs().fields, files: ["1", "2", "3", "4", "5", "6"] } });
  const { project } = start(t, { result: many }, { result: work() });
  assert.deepEqual(launched(project).slice(0, 2), ["needs 1", "design 1"]);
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

test("RN-43 RN-51 S-171 a hard task waits for the last reader, who is told what each task left", (t) => {
  const first = { ...code[0], files: { ...FILES, "left.log": "x" }, unnamed: ["left.log"] };
  const { project, said } = start(
    ...([t, asked, design, planned({ work: "hard" }), pass, first, ...code.slice(1)] as const),
  );
  assert.match(said, /Done\.\nOne commit/);
  assert.deepEqual(launched(project).slice(4), ["task 1", "task 1", "verification 1"]);
  assert.match(project.launches().at(-1)?.brief ?? "", /Put back by the script,.*"left\.log"/);
});

test("CG-C2 the test of a task, taken out by a later one, is missed at the verification", (t) => {
  const own = planned({ check: { test: "test/total.test.js › total of one price" } });
  const without = FILES["test/total.test.js"].replace(/^test\("total of one price.*\n/m, "");
  const second = { result: task(), files: { "test/total.test.js": without } };
  const { project, said } = start(t, asked, design, own, pass, code[0], second, code[0], code[2]);
  assert.match(said, /T3, made .*no test that passes has the name of these checks: T1 \([\s\S]*Done\./);
  assert.match(project.launches().at(-1)?.brief ?? "", /never to be weakened/);
});

test("CG-08 a task knows the names that the rounds of another one have used", (t) => {
  const D3 = PLAN_EXAMPLES.task.statements.at(-1);
  const chose = (...ids: string[]) => ({
    ...task(),
    statements: ids.map((id) => ({ ...D3, id, from: ["K1"] })),
  });
  const { project } = start(
    t,
    ...all,
    { result: chose("D3", "D4") },
    { ...code[0], result: chose("D3") },
    ...code.slice(1),
  );
  assert.match(project.launches()[6]?.brief ?? "", /never to be given to something new:\*\* D3, D4\n/);
});

test("RN-70 CG-C1 the page goes from each demand to its proof, and says first what is not proven", (t) => {
  const { statements, ...rest } = PLAN_OF_RUN.needs;
  const more = [
    ...[N, E, { ...N, id: "N2", text: "An empty bill is said to be empty" }],
    { type: "FR", id: "FR1", text: "The total is rounded once", from: ["N1"] },
    { type: "X", id: "X1", text: "Other currencies", from: ["N1"], why: "nobody has any" },
    { type: "D", id: "D1", text: "Euros", from: [], principle: 2, set_aside: ["cents"] },
    { type: "FR", id: "FR2", text: "Cents are not written", from: ["D1"] },
    { ...K, from: ["FR1"] },
    { ...K, id: "K3", from: ["FR2"] },
    { ...K, id: "K2", from: ["N1", "N2"], see: { read: "src/total.js", why: "a text" } },
  ];
  const fields = PLAN_EXAMPLES.design.fields as { answers: object[] };
  const each = [...fields.answers, { ...fields.answers[0], check: "K3" }];
  const answers = { result: { ...PLAN_EXAMPLES.design, fields: { ...fields, answers: each } } };
  const plan = planned({ check: ["K1", "K3"], files: ["src/total.js"] });
  const no = { check: "K2", answer: "no", place: "src/total.js:1" };
  const refuses = { result: verdict({ outcome: "rework", fields: { answers: [no] } }) };
  const asks = { result: { ...rest, statements: more } };
  const { project } = start(t, asks, answers, plan, pass, ...code.slice(0, 2), refuses, code[1], refuses);
  const said = page(project);
  assert.match(said, /^## Not proven\n\n- K2 is not true: .*\n\n## Each demand/m);
  assert.match(
    said,
    /N1\. .*\n {2}- FR1, required: .*\n {4}- K1\. .*\(T1\)\n {2}- K2\. .*\*\*no\*\*.*\n {2}- X1, \*\*left out\*\*: .*\n- \*\*N2\. .*\n {2}- K2, above$/m,
  );
  assert.match(said, /^- `src\/total\.js`, changed, planned for T1$/m);
  assert.match(said, /no demand\*\*\n {2}- FR2, required: .*\n {4}- K3\. /);
  assert.match(page(project, "needs"), /not confirmed\n\n- \*\*D1\.\*\* Euros\n {2}- set aside: cents/);
  assert.match(
    page(project, "needs"),
    /## Around the change, asked by nobody\n\n- those who call the total: E1\n/,
  );
});

test("CG-C1 the author of a task may cite the finding that it was given", (t) => {
  const left = { result: { ...pass?.result, statements: [{ ...F1, severity: "noted" }] } };
  const cites = PLAN_EXAMPLES.design.statements.map((one) => ({ ...one, id: "D9", from: ["T1", "F1"] }));
  const first = { result: { ...task(), statements: cites }, files: FILES };
  const { project, said } = start(t, asked, design, planning, left, first, ...code.slice(1));
  assert.match(
    project.launches()[4]?.brief ?? "",
    /Left open by the agent who read the plan[\s\S]*"id":"F1"/,
  );
  assert.match(said, /Done\.\nOne commit/);
});
