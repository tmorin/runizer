// A wave of three runs, each with its criterion, as the agents answer it.
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import type { Answer } from "./false-claude.ts";
import { K, needs, STEPS_OF_WAVE, verdict, work } from "./results.ts";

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

/** What the author of the observation says, then its reader. */
export const observed = (...answers: object[]): Answer => ({
  result: { ...EXAMPLES.observation, fields: { answers, to_try: ["Open the page, and choose Export"] } },
});
export const END: readonly Answer[] = [observed(), { result: PASS }];
