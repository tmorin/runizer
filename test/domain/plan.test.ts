// What the script refuses in the form of a design, a planning, a task and their readers.
import assert from "node:assert/strict";
import { test } from "node:test";
import { PLAN_EXAMPLES } from "../../src/agents/plan-forms.ts";
import { judge, type PlanActivity, type Results } from "../../src/domain/index.ts";
import { K, N, NOWHERE } from "../tools/results.ts";

/** What the examples of the design and of the planning cite. */
const cited = {
  needs: {
    statements: [N, K, { ...K, id: "K2" }],
    fields: { run_form: "full", not_light: "a contract", files: [] },
  },
  design: PLAN_EXAMPLES.design,
};
const before = (activity: PlanActivity): Results => {
  if (activity === "task" || activity === "read-task") return {};
  const parts = activity === "design" ? (["needs"] as const) : (["needs", "design"] as const);
  return parts.reduce<Results>((all, part) => {
    const judged = judge(part, { ...PLAN_EXAMPLES.design, ...cited[part] }, all, NOWHERE);
    assert.ok("returned" in judged, JSON.stringify(judged));
    return Object.assign(all, judged.returned);
  }, {});
};
const said = (activity: PlanActivity, fields: object, statement: object = {}): string => {
  const example = PLAN_EXAMPLES[activity];
  const [first, ...others] = example.statements;
  const changed = {
    ...example,
    statements: [{ ...first, ...statement }, ...others],
    fields: { ...example.fields, ...fields },
  };
  const judged = judge(activity, changed, before(activity), NOWHERE);
  return "errors" in judged ? judged.errors.join("; ") : "";
};

const REFUSED: [string, PlanActivity, object, object, RegExp][] = [
  ["a design without an approach", "design", { approach: undefined }, {}, /fields\.approach/],
  ["a check answered by nothing", "design", { answers: [{ check: "K1", how: "" }] }, {}, /answers\.0\.how/],
  [
    "a requirement made by the design",
    "design",
    {},
    { type: "FR", id: "FR1" },
    /type FR; allowed here: D, E/,
  ],
  ["a task without a file", "planning", {}, { files: [] }, /T1: files/],
  ["a task without a way to be seen", "planning", {}, { check: [] }, /T1: check: /],
  ["a task seen by a command", "planning", {}, { check: { command: "make" } }, /T1: check: a list of checks/],
  [
    "a test that no command may be given",
    "planning",
    {},
    { check: { test: "a.js › $(rm)" } },
    /T1: see\.test: a name/,
  ],
  ["a kind of work that does not exist", "planning", {}, { work: "easy" }, /T1: work/],
  ["an action", "planning", {}, { type: "I", id: "I1" }, /type I; allowed here: T/],
  ["a subject of two lines", "planning", { subject: "a\nb" }, {}, /fields\.subject: one line/],
  ["a task that does not say its tests", "task", { tests_written: undefined }, {}, /fields\.tests_written/],
  ["a reader who refuses for nothing", "read-task", {}, { severity: "noted" }, /outcome: rework, without/],
  ["a reader of the plan who repairs", "review-plan", {}, { type: "T", id: "T9" }, /type T; allowed here: F/],
  ["a link to nothing", "design", {}, { from: ["K9"] }, /D2: from: K9 does not exist/],
  ["a name of the needs given again", "design", {}, { id: "K1", type: "D" }, /K1: id: D and a number/],
  [
    "a finding that says no phase",
    "review-plan",
    {},
    { on: "code" },
    /F1: on: code; .*needs, design, planning/,
  ],
];
for (const [what, activity, fields, statement, expected] of REFUSED)
  test(`FM-40 ${what} is refused`, () => assert.match(said(activity, fields, statement), expected));

test("FM-40 a task may have its own way to be seen, and what a later version reads is not refused", () => {
  for (const check of [["K1", "K2"], { test: "a.js › one name" }, { read: "a.md", why: "it is a text" }])
    assert.equal(said("planning", { partial: ["a"], effect: "known" }, { check }), "");
  assert.equal(said("planning", {}, { items: ["operational/audit"], skills: [] }), "");
  assert.equal(said("design", { items_false: [] }), "");
});
