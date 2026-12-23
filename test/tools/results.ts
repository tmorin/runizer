// Results of agents, right by default.
export const N = {
  ...{ type: "N", id: "N1", text: "The total has two decimals", from: [] },
  ...{
    sources: [{ resource: "human", quote: "The total shows 0.30000000000000004" }],
    for_whom: null,
    what_for: null,
  },
};
export const K = {
  ...{ type: "K", id: "K1", text: "Does 0.1 three times give 0.3?", from: ["N1"] },
  see: { test: "test/total.test.js › total has two decimals" },
};
const result = { outcome: "done", reason: "", statements: [] as object[], fields: {}, question: null };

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
    ...{ tests_written: ["total has two decimals"], files_added: [], ...fields },
  },
});

export const needs = (other: { statements?: object[]; fields?: object } = {}) => ({
  ...result,
  statements: [N, K],
  fields: { run_form: "light", files: ["src/total.js", "test/total.test.js"] },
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
/** The three answers of a run that goes well. */
export const ALL_WELL = [{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }];
