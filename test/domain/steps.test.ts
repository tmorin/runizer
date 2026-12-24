import assert from "node:assert/strict";
import { test } from "node:test";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import { judgeStep, SUBJECTS, type WaveActivity } from "../../src/domain/index.ts";

const ALL = Object.keys(EXAMPLES) as WaveActivity[];

test("CG-12 CG-13 FM-40 the example of each step and of each reader is in the right form", () => {
  for (const activity of ALL) {
    const judged = judgeStep(activity, EXAMPLES[activity]);
    assert.ok("returned" in judged, `${activity}: ${JSON.stringify(judged)}`);
  }
});

/** The example, with one statement changed, or its fields. */
const changed = (activity: WaveActivity, id: string | null, by: object) => {
  const { statements, fields, ...rest } = EXAMPLES[activity] as typeof EXAMPLES.cause;
  const other = (one: object) => ("id" in one && one.id === id ? { ...one, ...by } : one);
  return { ...rest, statements: statements.map(other), fields: id ? fields : { ...fields, ...by } };
};
const said = (activity: WaveActivity, value: unknown): string => {
  const judged = judgeStep(activity, value);
  return "errors" in judged ? judged.errors.join("; ") : "";
};

const REFUSED: [string, WaveActivity, string | null, object, RegExp][] = [
  ["a fact without evidence", "findings", "E1", { sources: [] }, /E1: sources/],
  ["a type of another step", "findings", "E1", { type: "K" }, /type K; allowed here: N, E/],
  ["a key that nobody knows", "findings", null, { found: 1 }, /fields.*found/],
  ["a name given twice", "solution", "O2", { id: "O1" }, /O1: this name is given twice/],
  ["a cause that nobody tried to prove wrong", "cause", "U1", { tried: "" }, /U1: tried/],
  ["a criterion by a command", "objective", "C1", { see: { command: "x" } }, /C1: see: .*no command/],
  [
    "a name of test that no command may be given",
    "objective",
    "C1",
    { see: { test: "a.js › the parent's type" } },
    /C1: see\.test/,
  ],
  ["a criterion without its value today", "objective", "C1", { today: undefined }, /C1: today/],
  ["a choice confirmed by an agent", "objective", "D1", { confirmed: true }, /only the human confirms/],
  ["a subject without its answer", "objective", null, { subjects: [] }, /speed must be answered, once/],
  [
    "a subject answered twice",
    "objective",
    null,
    { subjects: [...SUBJECTS, "speed"].map((subject) => ({ subject, answer: "covered", by: "C1" })) },
    /^fields\.subjects: speed must be answered, once$/,
  ],
  ["an option that does not exist", "solution", null, { chosen: "O9" }, /O9 is not an option/],
  ["an option without its risk", "solution", "O2", { risk: undefined }, /O2: risk/],
  ["a run without its form", "roadmap", "r01", { run_form: undefined }, /r01: run_form/],
  ["a name of run in another form", "roadmap", "r01", { id: "r1" }, /r1: id: r and two figures/],
  ["a dependency without its reason", "roadmap", "r02", { after: [{ run: "r01" }] }, /r02: after\.0\.why/],
  ["a repository, not delivered yet", "roadmap", "r01", { repository: "main" }, /r01:.*repository/],
];
for (const [what, activity, id, by, expected] of REFUSED)
  test(`CG-13 ${what} is refused`, () => assert.match(said(activity, changed(activity, id, by)), expected));

test("CG-43 a reader says the same as its findings, and only its own words", () => {
  const { statements, ...review } = EXAMPLES["review-roadmap"];
  const noted = statements.map((one) => ({ ...one, severity: "noted" }));
  assert.match(said("review-roadmap", { ...review, statements, outcome: "pass" }), /pass, against F1/);
  assert.match(said("review-roadmap", { ...review, statements: noted }), /rework, without a serious/);
  assert.match(said("review-roadmap", { ...review, statements, outcome: "done" }), /allowed here: pass/);
  assert.equal(said("review-roadmap", { ...review, statements: noted, outcome: "pass" }), "");
});

test("a step handed back says why", () => {
  const back = { ...EXAMPLES.cause, statements: [], outcome: "handed-back" };
  assert.match(said("cause", back), /reason: empty/);
  const judged = judgeStep("cause", { ...back, reason: "no cause can be shown" });
  assert.ok("instead" in judged && judged.instead === "handed back: no cause can be shown");
});
