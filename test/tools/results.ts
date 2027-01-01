// Results of agents, right by default.

import { PLAN_EXAMPLES } from "../../src/agents/plan-forms.ts";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import { givenTo, judge, type Question, type Results, readAgain, STEPS } from "../../src/domain/index.ts";

/** A project of one line: `N`, below, quotes it. */
export const NOWHERE = {
  need: "",
  textOf: (path: string) => (path === "src/total.js" ? "export const total" : undefined),
  answers: [],
  closed: () => false,
  known: null,
  items: [],
};
export const N = {
  ...{ type: "N", id: "N1", text: "The total has two decimals", from: [] },
  ...{
    sources: [{ resource: "repo:src/total.js", quote: "export const total" }],
    for_whom: null,
    what_for: null,
  },
};
export const K = {
  ...{ type: "K", id: "K1", text: "Does 0.1 three times give 0.3?", from: ["N1"] },
  see: { test: "test/total.test.js › total has two decimals" },
};
const result = { outcome: "done", reason: "", statements: [] as object[], fields: {}, question: null };

/** Nothing has to be done around the change, and a fact shows it. */
export const E = {
  ...{ type: "E", id: "E1", text: "Nothing else reads the total", from: [] },
  sources: [{ resource: "repo:src/total.js", quote: "export const total" }],
};
export const AROUND = [{ what: "those who call the total", by: ["E1"] }];

/** The change that makes the checks true, as the second agent makes it. */
export const FILES = {
  "src/total.js":
    "export const total = (prices) => Number(prices.reduce((sum, price) => sum + price, 0).toFixed(2));\n",
  "test/total.test.js": `import assert from "node:assert";
import { test } from "node:test";
import { total } from "../src/total.js";

test("total of nothing", () => assert.equal(total([]), 0));
test("total of one price", () => assert.equal(total([2]), 2));
test("total has two decimals", () => assert.equal(total([0.1, 0.1, 0.1]), 0.3));
`,
};
export const work = (fields: object = {}) => ({
  ...result,
  fields: {
    ...{ did: "The total is rounded", design: "One rounding, at the end.", subject: "fix: round the total" },
    ...{ files_added: [], partial: [], effect: "known", ...fields },
  },
});

export const needs = (other: { statements?: object[]; fields?: object } = {}) => ({
  ...result,
  statements: [N, E, K],
  fields: { run_form: "light", files: ["src/total.js", "test/total.test.js"], around: AROUND },
  ...other,
});

/** A check that only a reader can answer. */
export const READ = {
  ...{ type: "K", id: "K2", text: "Does the file say why it rounds?", from: ["N1"] },
  see: { read: "src/total.js", why: "no test can say that a text is clear" },
};
export const verdict = (other: object = {}) => ({
  ...result,
  outcome: "pass",
  fields: { answers: [] },
  ...other,
});
/** What a reader of the change finds. */
export const F = {
  ...{ type: "F", id: "F1", text: "A negative price is wrong", from: [], place: "src/total.js:1" },
  ...{ severity: "serious", status: "open" },
};
/** The three answers of a run that goes well. */
export const ALL_WELL = [{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }];

/** What the author of a task gives. */
export const task = (fields: object = {}) => ({
  ...result,
  fields: { ...PLAN_EXAMPLES.task.fields, files_added: [], ...fields },
});
/** The plan of a run that is not light, and the reader who has nothing against it. */
export const PLAN_OF_RUN = {
  needs: needs({
    statements: [N, E, K, { ...K, id: "K2", see: { test: "test/total.test.js › total of nothing" } }],
    fields: { run_form: "full", not_light: "a contract changes", files: [], around: AROUND },
  }),
  design: PLAN_EXAMPLES.design,
  // The project of the stories has none of the tests of the example.
  planning: { ...PLAN_EXAMPLES.planning, fields: { ...PLAN_EXAMPLES.planning.fields, partial: [] } },
  "review-plan": { ...PLAN_EXAMPLES["review-plan"], outcome: "pass", statements: [] as object[] },
};
/** A check that only what cannot be undone makes true, and the action that the plan names. */
export const K3 = {
  ...{ type: "K", id: "K3", text: "Is the old column gone?", from: ["N1"] },
  see: { command: "cat out/gone", expects: { exit: 0 }, harmless: true },
};
export const I1 = {
  ...{ type: "I", id: "I1", text: "The old column is removed", from: ["K3"], command: "./remove old" },
  ...{ in: ".", target: "the store of the shop", other_way: "the law says to remove it" },
};
export const planWithAction = (look: object = K3, action: object = I1, ...others: { id: string }[]) => ({
  needs: { ...PLAN_OF_RUN.needs, statements: [...PLAN_OF_RUN.needs.statements, look, ...others] },
  design: {
    ...PLAN_OF_RUN.design,
    fields: {
      ...PLAN_OF_RUN.design.fields,
      answers: ["K1", "K2", "K3", ...others.map((one) => one.id)].map((check) => ({ check, how: "so" })),
    },
  },
  planning: { ...PLAN_OF_RUN.planning, statements: [...PLAN_OF_RUN.planning.statements, action] },
  "review-plan": {
    ...PLAN_OF_RUN["review-plan"],
    fields: { harmless: ["K3", ...others.map((one) => one.id)] },
  },
});
const [T1, T2] = PLAN_EXAMPLES.planning.statements;
/** The same planning, its two tasks being a little different. */
export const planned = (one: object, other: object = {}) => ({
  result: {
    ...PLAN_OF_RUN.planning,
    statements: [
      { ...T1, ...one },
      { ...T2, ...other },
    ],
  },
});

export const NEED = "let users export their invoices";
const { findings, cause, objective, solution, roadmap } = EXAMPLES;
const [asked, fact] = findings.statements as object[];
const [r01, r02] = roadmap.statements as object[];
const place = { sources: [{ resource: "repo:src/total.js", quote: "export const total" }] };
/** A wave whose steps agree, made from the examples: each of them is for another need. */
export const STEPS_OF_WAVE = {
  findings: {
    ...findings,
    statements: [
      { ...asked },
      { ...asked, id: "N3" },
      { ...fact, ...place },
      { ...fact, ...place, id: "E2" },
    ],
  },
  cause,
  objective: {
    ...objective,
    statements: [
      ...objective.statements.map((one) => ("sources" in one ? { ...one, ...place } : one)),
      { ...objective.statements[0], id: "C4" },
    ],
  },
  solution,
  roadmap: {
    ...roadmap,
    statements: [
      { ...r01 },
      { ...r02 },
      { ...r02, id: "r03", text: "The file opens in a table", after: [{ run: "r02", why: "its file" }] },
    ],
  },
};

/** What the steps of a wave gave, as the engine reads it again. */
export const readSteps = (steps: Readonly<Record<(typeof STEPS)[number], object>>): Results =>
  STEPS.reduce<Results>((all, step) => {
    const read = readAgain(step, steps[step], all);
    if (!("returned" in read)) throw new Error(JSON.stringify(read));
    return Object.assign(all, read.returned);
  }, {});

/** The needs of a run of a wave, judged with what it receives. */
export const needsWithin = (
  value: unknown,
  run: string,
  steps: Parameters<typeof readSteps>[0],
  answers: readonly Question[] = [],
) => judge("needs", value, { within: givenTo(run, readSteps(steps), [], []) }, { ...NOWHERE, answers });

const told = { shown_by: "`src/total.js:1`", learnt: "the rounding is right", settled: [] };
/** The diagnosis that sends the work back there, or that asks the human. */
export const retry = (goes_on_at: string, fields: object = {}) => ({
  ...result,
  fields: {
    ...{ ...told, direction: "retry", goes_on_at, different: "round once, at the end" },
    ...{ check_wrong: null, run_at_fault: null, question: null, ...fields },
  },
});
/** `upheld`: the serious findings still open, that a direction must answer. */
export const ask = (...upheld: string[]) => askAt("needs", ...upheld);
export const askAt = (goes_on_at: string, ...upheld: string[]) => ({
  ...result,
  fields: {
    ...{
      ...told,
      direction: "ask",
      goes_on_at: null,
      different: null,
      check_wrong: null,
      run_at_fault: null,
    },
    settled: upheld.map((finding) => ({ finding, how: "upheld", why: "it is so" })),
    question: {
      ask: "How many decimals?",
      options: [
        { option: "two", follows: "as today", goes_on_at },
        { option: "three", follows: "the invoices change", goes_on_at },
      ],
      advice: "two: it is money",
    },
  },
});
export const ASK = ask();
