// A run that is not light: its needs, its design and its planning, read together before any code.
import assert from "node:assert/strict";
import { test } from "node:test";
import { PLAN_EXAMPLES } from "../../src/agents/plan-forms.ts";
import { Project } from "../tools/project.ts";
import { K, needs, PLAN_OF_RUN, work } from "../tools/results.ts";

const all = Object.values(PLAN_OF_RUN).map((result) => ({ result }));
const [asked, design, planning, pass] = all;
const [F1] = PLAN_EXAMPLES["review-plan"].statements;
const refused = (...findings: object[]) => ({
  result: { ...PLAN_EXAMPLES["review-plan"], statements: findings.map((one) => ({ ...F1, ...one })) },
});
const closed = (...ids: string[]) => ({
  result: { ...pass?.result, statements: ids.map((id) => ({ ...F1, id, status: "closed" })) },
});
const start = (t: ConstructorParameters<typeof Project>[0], ...answers: (object | undefined)[]) => {
  const project = new Project(t);
  project.agentsAnswer(...answers.map((one) => one ?? {}));
  return { project, said: project.runizer("start", "--run", "The total is wrong").stdout };
};
const launched = (project: Project) =>
  project
    .journal()
    .flatMap((one) => (one.kind === "launch-started" ? [`${one["activity"]} ${one["attempt"]}`] : []));
const page = (project: Project) => project.read(`${project.runs()[0]}/run.md`);
const FIRST = ["needs 1", "design 1", "planning 1", "review-plan 1"];

test("RN-02 RN-A2 a run that is not light is designed and cut into tasks, read whole, and its page shows them", (t) => {
  const { project, said } = start(t, ...all);
  assert.match(said, /Given up: the plan is ready; its code is not delivered yet\nNothing is committed\./);
  assert.deepEqual(launched(project), FIRST);
  assert.doesNotMatch(said, /git (switch|branch)/);
  assert.equal(project.git("branch", "--show-current"), "main");
  assert.equal(project.git("status", "--porcelain"), "");
  const briefs = project.launches().map((one) => one.brief);
  // Each phase receives those before it, and what the checks answer today.
  assert.deepEqual(
    briefs.map((brief) => [...brief.matchAll(/^### (The needs|Accepted: \w+)$/gm)].map((one) => one[1])),
    [
      [],
      ["The needs"],
      ["The needs", "Accepted: design"],
      ["The needs", "Accepted: design", "Accepted: planning"],
    ],
  );
  assert.match(briefs[1] ?? "", /"id":"K1".*Today: not yet\n.*"id":"K2".*Today: already true/);
  assert.doesNotMatch(briefs[1] ?? "", /do not change any more|Files named/);
  assert.match(page(project), /, full form, /);
  assert.match(page(project), /^## How it would be built\n\n.*src\/export\.js/m);
  assert.match(
    page(project),
    /^- T1\. .*\n {2}- seen by: K1\n {2}- files: .*\n- T2\. .*\n(.*\n)* {2}- after T1$/m,
  );
  const measures = project.read(`.runizer/local/metrics/${project.runs()[0]?.split("/").at(-1)}.jsonl`);
  assert.match(measures, /"run_form":"full"/);
  assert.match(measures, /"launches":\["L1","L2","L3"\],"by":"L4","passed":true/);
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
  assert.match(said, /the plan is ready/);
  assert.match(said, /design, again: refused by its reader/);
  assert.deepEqual(launched(project), [...FIRST, "design 2", "planning 2", "review-plan 2"]);
  const [author = "", , reader = ""] = project
    .launches()
    .slice(4)
    .map((one) => one.brief);
  assert.match(author, /### The needs/);
  assert.doesNotMatch(author, /### Accepted/);
  assert.match(author, /### The round before[\s\S]*"id":"F3"[\s\S]*Your result:[\s\S]*`approach`/);
  assert.match(reader, /Found before:[\s\S]*"id":"F3"[\s\S]*taken out:\*\* none/);
  assert.match(page(project), /who read the plan, and still open\n\n- noted: /);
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
  assert.deepEqual(launched(project).slice(4), ["needs 2", "design 2", "planning 2", "review-plan 2"]);
  const checked = project
    .journal()
    .flatMap((one) => (one.kind === "checked" ? [`${one["check"]} ${one["answer"]}`] : []));
  assert.deepEqual(checked, ["K1 not-yet", "K2 already-true", "K1 not-yet", "K2 not-yet"]);
  // All the tests once, and one of them alone: nothing more, whatever the number of checks and of rounds.
  assert.equal(project.journal().filter((one) => one.kind === "tests-started").length, 2);
});

test("CG-40 S-167 a plan read three times and still refused: the run ends, says why, and shows the plan", (t) => {
  const again = [planning, refused({ on: "planning" })];
  const { project, said } = start(t, asked, design, ...again, ...again, ...again);
  assert.match(said, /Given up: the plan was read 3 times, and still refused: F1: /);
  assert.deepEqual(launched(project).slice(-2), ["planning 3", "review-plan 3"]);
  assert.match(page(project), /^- T1\. /m);
});

test("CG-C1 CG-15 a design that cites nothing known is asked once more, and what it wrote is put back", (t) => {
  const [choice] = PLAN_EXAMPLES.design.statements;
  const wrong = { result: { ...PLAN_OF_RUN.design, statements: [{ ...choice, from: ["K9"] }] } };
  const { project, said } = start(t, asked, { ...wrong, files: { "src/total.js": "broken" } }, wrong);
  assert.match(said, /Given up: design, asked twice, gave a wrong result: D2: from: K9 does not exist/);
  assert.equal(project.git("status", "--porcelain"), "");
});

test("CG-02 a rework cut short: the page says which part is the one that was refused", (t) => {
  const back = { result: { ...PLAN_OF_RUN.planning, outcome: "handed-back", reason: "it cannot be cut" } };
  const { project } = start(t, ...all.slice(0, 3), refused({ on: "design" }), design, back);
  assert.match(page(project), /## How it would be built\n\n`src/);
  assert.match(page(project), /## The tasks, in order\n\nOf the round before/);
  assert.match(page(project), /still open\n\nOf the round before.*\n\n- serious/);
});

test("RN-14 the script says that a run is not light, whatever its author says", (t) => {
  const many = needs({ fields: { ...needs().fields, files: ["1", "2", "3", "4", "5", "6"] } });
  const { project } = start(t, { result: many }, { result: work() });
  assert.deepEqual(launched(project).slice(0, 2), ["needs 1", "design 1"]);
});

test("RN-30 CG-C3 a task may not touch what sets up a harness, whatever the way it is written; the rest is shown to the reader", (t) => {
  const [T1, T2] = PLAN_EXAMPLES.planning.statements;
  const plan = (one: object) => ({
    result: { ...PLAN_OF_RUN.planning, statements: [{ ...T1, ...one }, T2] },
  });
  const wrong = plan({ files: ["./.runizer/settings.yaml", "docs/knowledge/a.md"] });
  const without = plan({ check: { read: "src/export.js", why: "a preparation" } });
  const { project, said } = start(t, asked, design, wrong, without, pass);
  assert.match(said, /the plan is ready/);
  const briefs = project.launches().map((one) => one.brief);
  const refusals = briefs[3]?.match(/^- "T1: files: .*$/gm);
  assert.equal(refusals?.length, 2);
  assert.match(
    briefs[4] ?? "",
    /for you to judge\n\n- K1: no task makes this check true\n- no demand quotes: "The total is wrong"/,
  );
});
