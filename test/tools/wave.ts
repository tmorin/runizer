// A wave of three runs, each with its criterion, as the agents answer it.
import assert from "node:assert/strict";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import type { Answer } from "./false-claude.ts";
import { I1, K, K3, needs, PLAN_OF_RUN, retry, STEPS_OF_WAVE, task, verdict, work } from "./results.ts";

const { findings, cause, objective: before, solution, roadmap: cut } = STEPS_OF_WAVE;
/** Each run makes one criterion true, seen by the test that it adds. */
const PROMISES = { one: ["C4", "r01"], two: ["C1", "r02"], three: ["C2", "r03"] } as const;
type Name = keyof typeof PROMISES;
const testOf = (name: string) => `test/${name}.test.js › the file of ${name}`;
const changed = <T extends { statements: object[] }>(step: T, at: 0 | 1, by: (name: Name) => object): T => ({
  ...step,
  statements: step.statements.map((one) => {
    const name = (Object.keys(PROMISES) as Name[]).find((key) => "id" in one && PROMISES[key][at] === one.id);
    return name ? { ...one, ...by(name) } : one;
  }),
});
export const objective = changed(before, 0, (name) => ({ see: { test: testOf(name) } }));
export const roadmap = changed(cut, 1, (name) => ({
  ...{ from: [PROMISES[name][0]], run_form: "light", not_light: "" },
}));
export const PASS = { ...EXAMPLES["review-analysis"], outcome: "pass", statements: [] };
/** The answers that lead a wave to its three runs. */
export const ROADMAP = [findings, cause, objective, solution, PASS, roadmap, PASS].map((result) => ({
  result,
}));

export const STOP = { result: { ...needs(), outcome: "handed-back", reason: "enough", statements: [] } };
/** A light run that adds a file and its test. */
export function run(name: Name): [Answer, Answer, Answer] {
  const file = `test/${name}.test.js`;
  const check = { ...K, from: [PROMISES[name][0]], see: { test: testOf(name) } };
  const fields = { run_form: "light", files: [`src/${name}.js`, file] };
  return [
    { result: needs({ statements: [check], fields }) },
    {
      result: work({ subject: `feat: ${name}` }),
      files: {
        [`src/${name}.js`]: `export const name = "${name}";\n`,
        [file]: `import assert from "node:assert";\nimport { test } from "node:test";\nimport { name } from "../src/${name}.js";\n\ntest("the file of ${name}", () => assert.equal(name, "${name}"));\n`,
      },
    },
    { result: verdict() },
  ];
}

/** The same in the full form, in one task, its design making these items of knowledge false. */
export function inFull(
  name: Name,
  items_false: readonly string[],
  from: readonly string[] = ["C1", "C4"],
): Answer[] {
  const { design, planning, "review-plan": review } = PLAN_OF_RUN;
  const [, made, read] = run(name);
  const check = { ...K, from, see: { test: testOf(name) } };
  const fields = { run_form: "full", not_light: "a contract changes", files: [] };
  const answers = [{ check: "K1", how: "a file says it" }];
  const T1 = { ...planning.statements[0], from: ["K1"], files: Object.keys(made.files ?? {}) };
  const planned = { ...planning.fields, subject: `feat: ${name}`, protected_tests: [] };
  return [
    { result: needs({ statements: [check], fields }) },
    { result: { ...design, fields: { ...design.fields, answers, items_false }, statements: [] } },
    { result: { ...planning, statements: [T1], fields: planned } },
    { result: review },
    { result: { ...task(), statements: [] }, files: made.files ?? {} },
    read,
  ];
}

/** What the author of the observation says, then its reader. */
export const observed = (...answers: object[]): Answer => ({
  result: { ...EXAMPLES.observation, fields: { answers, to_try: ["Open the page, and choose Export"] } },
});
export const END: readonly Answer[] = [observed(), { result: PASS }];

type Seen = Readonly<Record<string, object>>;
/** The answers of the steps, some criteria being seen in another way, and the roadmap being another one. */
export const steps = (see: Seen, other: object = roadmap): Answer[] =>
  ROADMAP.map(({ result }) => {
    if (result === roadmap) return { result: other };
    if (result !== objective) return { result };
    const statements = objective.statements.map((one) =>
      "id" in one && see[String(one.id)] ? { ...one, see: see[String(one.id)] } : one,
    );
    return { result: { ...objective, statements } };
  });
/** C2, of the last run, is seen by reading. */
export const C2_READ = { C2: { read: "src/three.js", why: "no test opens a page" } };
/** The same criteria, all promised by one run: what the closing does is seen in half the time. */
const from = ["C1", "C2", "C4"];
const by_three = { test: testOf("three") };
export const SHORT = steps(
  { ...C2_READ, C1: by_three, C4: by_three },
  { ...roadmap, statements: [{ ...roadmap.statements[0], from }] },
);
/** The closing sees it. */
export const SEEN: readonly [Answer, Answer] = [
  observed({ check: "C2", answer: "yes", place: "src/three.js:1: its name" }),
  { result: PASS },
];
const fields = { run_form: "light", files: [] };
export const ONLY: readonly [Answer, Answer, Answer] = [
  { result: needs({ statements: [{ ...K, from, see: by_three }], fields }) },
  run("three")[1],
  run("three")[2],
];

/** The reader of the observation gives what is false to a finished run, or to none. */
export const atFault = (run: string | null, ...breaks: string[]): Answer => ({
  result: { ...PASS, fields: { run_at_fault: [{ run, breaks, defect: `the name is lost by ${run}` }] } },
});

/** The diagnosis gives what is red to a finished run: one more would repair it. */
export const blames = (run: string, ...breaks: string[]): Answer => ({
  result: {
    ...retry("code"),
    fields: {
      ...retry("code", { different: null }).fields,
      ...{ direction: "replan", goes_on_at: null },
      run_at_fault: [{ run, breaks, defect: `the name is lost by ${run}` }],
    },
  },
});
/** The run added repairs what r01 made, so that this test passes again. */
export const repairs = (
  files: Readonly<Record<string, string>>,
  test = testOf("one"),
  from = "r01/K1",
): Answer[] => {
  const [, ...others] = inFull("one", []);
  const check = { ...K, from: [from], see: { test } };
  const fields = { run_form: "full", not_light: "a contract changes", files: [] };
  return [
    { result: needs({ statements: [check], fields }) },
    ...others.map((one) => (one.files ? { ...one, files } : one)),
  ];
};

/** A defect that only the commit of r01 shows: r02 finds it. In the project from the start, green until then. */
export const HIDDEN = {
  path: "test/page.test.js",
  text: `import { existsSync, globSync, readFileSync } from "node:fs";
import { test } from "node:test";
test("the page", () => {
  const made = existsSync("src/one.js") && readFileSync("src/one.js", "utf8");
  if (globSync(".runizer/waves/*/runs/r01/result.md").length > 0 && !made.includes("repaired")) throw new Error("page");
});
`,
};
/** What the agents answer in a wave where it is found, then repaired. */
export const FOUND: Answer[] = [
  ...[...ROADMAP, ...run("one"), ...run("two").slice(0, 2), blames("r01", "the page"), { result: PASS }],
  ...repairs({ "src/one.js": 'export const name = "one"; // repaired\n' }, "test/page.test.js › the page"),
  ...[{ result: verdict() }, ...run("three")],
];

/** r03 does not need r02; r04 does. */
export const FOUR = ROADMAP.map(({ result }) => {
  if (result !== roadmap) return { result };
  const [r01, r02, r03] = roadmap.statements;
  const after = (run: string) => [{ run, why: "its file" }];
  const r04 = { ...r03, id: "r04", from: [], after: after("r02") };
  return { result: { ...roadmap, statements: [r01, r02, { ...r03, after: after("r01") }, r04] } };
});
export const NO = { result: { ...work(), outcome: "handed-back", reason: "it cannot be made" } };

/** A run of a wave that ends with this action; its check looks for `file`, which is there once it is done. */
export function endsWith(name: "one" | "two", criterion: string, action: object, file: string): Answer[] {
  const [needs, design, planning, review, ...code] = inFull(name, []).map(({ result, files }) => ({
    result: result as { statements: object[]; fields: object },
    ...(files ? { files } : {}),
  }));
  assert.ok(needs && design && planning && review);
  const see = { command: `cat ${file}`, expects: { exit: 0 }, harmless: true };
  const K2 = { ...K3, id: "K2", from: [criterion], see };
  const answers = ["K1", "K2"].map((check) => ({ check, how: "so" }));
  return [
    { result: { ...needs.result, statements: [...needs.result.statements, K2] } },
    { result: { ...design.result, fields: { ...design.result.fields, answers } } },
    {
      result: {
        ...planning.result,
        statements: [...planning.result.statements, { ...I1, from: ["K2"], ...action }],
      },
    },
    { result: { ...review.result, fields: { harmless: ["K2"] } } },
    ...code,
  ];
}

/** The roadmap of `FOUR`: r03 needs r01, and r04 needs r02. These runs end with what cannot be undone. */
export const roadmapWith = (...ends: readonly (readonly [string, object])[]): Answer[] =>
  FOUR.map((one, step) => {
    if (step !== 5) return one;
    const { statements, ...others } = one.result as { statements: { id: string }[] };
    const cut = statements.map((run) =>
      ends.some(([id]) => id === run.id) ? { ...run, run_form: "full", not_light: "it ends so" } : run,
    );
    const acts = ends.map(([run, action], at) => ({ ...I1, id: `I${at + 1}`, ...action, from: [run] }));
    return { result: { ...others, statements: [...cut, ...acts] } };
  });
