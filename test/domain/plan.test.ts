// What the script refuses in the form of a design, a planning, a task and their readers.
import assert from "node:assert/strict";
import { test } from "node:test";
import { PLAN_EXAMPLES } from "../../src/agents/plan-forms.ts";
import { judge, type PlanActivity, type Results } from "../../src/domain/index.ts";
import { AROUND, E, K, N, NOWHERE, task, work } from "../tools/results.ts";

const seen = { ...NOWHERE, closed: (path: string) => path.startsWith(".claude") };
/** What the examples of the design and of the planning cite. */
const cited = {
  needs: {
    statements: [N, E, K, { ...K, id: "K2" }],
    fields: { run_form: "full", not_light: "a contract", files: [], around: AROUND },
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
  const judged = judge(activity, changed, before(activity), seen);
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
  ["a subject of two lines", "planning", { subject: "a\nb" }, {}, /fields\.subject: one line/],
  [
    "a task that names its files in another way",
    "task",
    { files_added: ["a.js"] },
    {},
    /fields\.files_added/,
  ],
  ["a reader who refuses for nothing", "read-task", {}, { severity: "noted" }, /outcome: rework, without/],
  ["a reader of the plan who repairs", "review-plan", {}, { type: "T", id: "T9" }, /type T; allowed here: F/],
  [
    "a check that the design does not answer",
    "design",
    { answers: [] },
    {},
    /answers: K1 must be .*K2 must be/,
  ],
  [
    "an answer to a check that does not exist",
    "design",
    { answers: ["K1", "K2", "K9"].map((check) => ({ check, how: "so" })) },
    {},
    /^fields\.answers: K9 is not a check of the needs; those are: K1, K2$/,
  ],
  [
    "a task that waits for a later one",
    "planning",
    {},
    { after: ["T2"] },
    /T1: after: T2 is not a task listed before/,
  ],
  ["a task that waits for itself", "planning", {}, { after: ["T1"] }, /T1: after: T1 is not/],
  [
    "a task for a check that does not exist",
    "planning",
    {},
    { check: ["K9"] },
    /T1: check: K9 is not a check/,
  ],
  [
    "a task that changes a harness",
    "planning",
    {},
    { files: [".claude/x"] },
    /T1: files: \.claude\/x sets up/,
  ],
  ...["../x", " ../x", "src/.. ", "/etc/x", " /x"].map((file): (typeof REFUSED)[number] => [
    `a task outside the project (${file})`,
    "planning",
    {},
    { files: [file] },
    /T1: files\.0: a file of the project/,
  ]),
  [
    "an unknown item of knowledge to a task",
    "planning",
    {},
    { items: ["domain/x"] },
    /items: domain\/x is not an item/,
  ],
  [
    "an unknown item declared false",
    "design",
    { items_false: ["domain/x"] },
    {},
    /items_false: domain\/x is not/,
  ],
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

test("CG-A5 the tests that a change can break are known, or are those of a check; an effect that is not said is unknown", () => {
  const tests = ["stays sorted", "a+b"];
  const plan = (fields: object) =>
    judge(
      "planning",
      { ...PLAN_EXAMPLES.planning, fields: { ...PLAN_EXAMPLES.planning.fields, ...fields } },
      before("planning"),
      { ...seen, tests },
    );
  const errors = (...partial: string[]) => {
    const judged = plan({ partial });
    return "errors" in judged ? judged.errors.join() : "";
  };
  assert.equal(errors("l.js › stays sorted", "total has two decimals"), "");
  for (const name of ["test/list*", "a+b"]) assert.match(errors(name), /no command may be given this name/);
  assert.match(errors("l.js › other"), /^fields\.partial: "l\.js › other": no pass of the tests knows it/);
  const silent = plan({ partial: undefined, effect: undefined });
  assert.ok("returned" in silent);
  assert.equal(silent.returned.planning?.fields.effect, "unknown");
  for (const [activity, result] of [
    ["light-work", work({ partial: ["other"] })],
    ["task", task({ partial: ["other"] })],
  ] as const) {
    const judged = judge(activity, result, before("planning"), { ...seen, tests });
    assert.match("errors" in judged ? judged.errors.join() : "", /no pass of the tests knows it/, activity);
  }
});

test("FM-40 a task may have its own way to be seen", () => {
  for (const check of [["K1", "K2"], { test: "a.js › one name" }, { read: "a.md", why: "it is a text" }])
    assert.equal(said("planning", {}, { check }), "");
  assert.equal(said("planning", {}, { items: [], skills: [] }), "");
  assert.equal(said("design", { items_false: [] }), "");
  assert.doesNotMatch(said("task", { files_added: undefined }), /files_added/);
});

const [first, ...others] = PLAN_EXAMPLES.planning.statements;
const judged = (activity: "design" | "planning", value: object, results: Results): string => {
  const result = judge(activity, value, results, seen);
  return "errors" in result ? result.errors.join() : "";
};

test("CG-C1 a fact of the design whose words are nowhere is refused", () => {
  const E = (quote: string) => ({
    ...{ type: "E", id: "E9", text: "it is", from: [] },
    sources: [{ resource: "repo:src/total.js", quote }],
  });
  const design = (quote: string) =>
    judged("design", { ...PLAN_EXAMPLES.design, statements: [E(quote)] }, before("design"));
  assert.match(design("no such words"), /^E9: .*not in src\/total\.js/);
  assert.equal(design("export const total"), "");
});

test("RN-25 the architecture document that the design names exists, and is changed by a task", () => {
  const { needs, design } = before("planning");
  assert.ok(design);
  const named = (architecture_document: string) =>
    judged(
      "design",
      { ...PLAN_EXAMPLES.design, fields: { ...design.fields, architecture_document } },
      before("design"),
    );
  for (const wrong of ["none", "docs/no.md", ".claude/a.md", "src/total.js, section Total"])
    assert.match(named(wrong), /^fields\.architecture_document: .*or null$/, wrong);
  assert.equal(named("./src//total.js"), "");
  const fields = { ...design.fields, architecture_document: "src/total.js" };
  const plan = (files: string[]) =>
    judged("planning", { ...PLAN_EXAMPLES.planning, statements: [{ ...first, files }, ...others] }, {
      needs,
      design: { ...design, fields },
    } as Results);
  assert.match(plan(["a.js"]), /^no task changes src\/total\.js, which the design says to change$/);
  assert.equal(plan(["a.js", "./src/./total.js"]), "");
});

test("RN-45 RN-46 what cannot be undone says why there is no other way, and what its command alone makes true, seen by one that only looks", () => {
  const see = { command: "cat gone", expects: { exit: 0, output: null }, harmless: true };
  const { needs, design } = before("planning");
  const results = {
    design,
    needs: {
      ...needs,
      statements: { ...needs?.statements, K: [K, { ...K, id: "K2" }, { ...K, id: "K3", see }] },
    },
  } as Results;
  const I1 = {
    ...{ type: "I", id: "I1", text: "the old column is removed", from: ["K3"], command: "./remove old" },
    ...{ target: "the store of the shop", other_way: "the law says to remove it" },
  };
  const plan = (...actions: object[]) =>
    judged("planning", { ...PLAN_EXAMPLES.planning, statements: [first, ...others, ...actions] }, results);
  assert.equal(plan(I1), "");
  assert.match(plan({ ...I1, other_way: "" }), /^I1: other_way/);
  assert.match(plan({ ...I1, target: undefined }), /^I1: target/);
  // What the human reads around the command may not pass for another one.
  for (const key of ["text", "target"])
    for (const sign of ["\n", "\r", "\u202e"])
      assert.match(
        plan({ ...I1, [key]: `the store${sign}  Command: ls` }),
        new RegExp(`^I1: ${key}: one line, without any hidden`),
      );
  assert.match(plan({ ...I1, from: ["D2"] }), /^I1: from: names a check/);
  assert.match(
    plan({ ...I1, from: ["K1"] }),
    /^I1: from: K1 is seen by no command.*T1: check: only I1 makes it true/,
  );
  assert.match(plan(I1, { ...I1, id: "I2" }), /^I2: from: K3 is that of an action before it/);
});
