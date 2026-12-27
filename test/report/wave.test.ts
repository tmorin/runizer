import assert from "node:assert/strict";
import { test } from "node:test";
import { type Results, type Run, shortly, type Wave } from "../../src/domain/index.ts";
import { sourcesOf } from "../../src/report/documents.ts";
import { pageOfWave } from "../../src/report/wave.ts";

const created = {
  ...{
    id: "w",
    title: "a need",
    need: "a need",
    harness: "claude-code",
    settings: { profile: "LOW", test: [{}] },
  },
  repositories: { main: { origin: "main", commit: "abc", branch: "b" } },
};
const wave = (more: object = {}): Wave =>
  ({
    ...{ what: "wave", state: "closed", created, runs: [], checks: {}, today: {}, accepted: {} },
    ...{ reason: null, result: "partly", unseen: null, complete: null },
    ...more,
  }) as unknown as Wave;
const NONE = Object.fromEntries(
  [..."NECUXODFrTK"]
    .map((one) => [one, []])
    .concat([
      ["FR", []],
      ["NFR", []],
    ]),
);
const C = [
  { id: "C1", text: "one", from: ["N1", "D1"], today: "no", see: { test: "t › one" } },
  { id: "C2", text: "two", from: [], today: "no", see: { read: "a.js", why: "no test" } },
];
const steps = {
  findings: {
    statements: {
      ...NONE,
      N: [{ id: "N1", text: "a need", from: [], sources: [{ resource: "human", quote: "a need" }] }],
    },
    fields: {},
  },
  objective: {
    statements: { ...NONE, C, D: [{ id: "D2", text: "a file", from: ["N1"], set_aside: ["a page"] }] },
    fields: {},
  },
  roadmap: {
    statements: {
      ...NONE,
      r: [
        { id: "r01", text: "first", from: ["C1", "C2"], after: [], run_form: "light" },
        { id: "r02", text: "second", from: ["C1"], after: [], run_form: "light" },
      ],
    },
    fields: {},
  },
} as unknown as Results;
const K = [
  { id: "K1", text: "it holds", from: ["C1"], see: { test: "t › one" } },
  { id: "K2", text: "it reads well", from: ["C1"], see: { read: "a.js", why: "no test" } },
];
const D = [{ id: "D1", text: "a choice", from: [] }];
const needs = {
  statements: { ...NONE, K, D },
  fields: { other_needs: [{ title: "PDF", text: "later" }] },
};
const F = [{ id: "F1", status: "open", text: "a word", severity: "noted", place: "x" }];
const r01 = (more: object = {}): Run =>
  ({
    ...{ what: "run", state: "done", within: { run: "r01" }, checks: { K1: "yes", K2: "yes" }, reason: null },
    ...{ full: false, committed: true, created, added: [] },
    ...more,
  }) as unknown as Run;
const its = (more: object = {}): Results =>
  ({
    needs,
    work: { statements: NONE, fields: { subject: "feat: one", design: "", did: "", other_needs: [] } },
    "review-plan": { statements: { ...NONE, F } },
    ...more,
  }) as unknown as Results;
const page = (run: Run, results: Results, more: object = {}) =>
  pageOfWave([], wave({ runs: [run], ...more }), steps, [[run, results]]);

test("CG-CA CG-C2 the page says what each run brings, and where it is", () => {
  const said = page(r01(), its());
  assert.match(
    said,
    /- C1, \*\*not observed\*\*(.*\n)* {2}- promised by \[r01\]\(runs\/r01\/result\.md\), done: K1 yes, K2 yes\n/,
  );
  assert.match(said, /- C2, .*(\n {2}- .*)*r01\]\(.*\), done: no check\n/);
  assert.match(said, /asked by: N1 “a need”; and comes from D1\n/);
  assert.match(said, / {2}- promised by r02, not started\n/);
  assert.match(
    said,
    /in the runs done\n\n- \[r01\]\(.*\): K2 is read by an agent, not by a test: it reads well\n\n/,
  );
  assert.match(said, /by the readers\n\n- \[r01\]\(.*\): 1 not acted on, told on its page/);
  assert.match(said, /not done when it was said\n\n- \[r01\]\(.*\), PDF: later/);
  assert.match(said, /- \[r01\]\(.*\): 1 in \[needs\]\(runs\/r01\/needs\.md\)/);
  assert.match(said, /\*\*D2\.\*\* a file\n {2}- from N1\n {2}- set aside: a page\n/);
  assert.match(said, /- its commit: feat: one\n/);
  assert.ok(said.endsWith("\n"));
});

test("CG-CA what has not been done, or seen, is not said to be", () => {
  const given_up = r01({
    state: "given-up",
    committed: false,
    checks: { K1: "not-yet" },
    full: true,
    reason: "enough",
  });
  // Its needs were being done again.
  const said = page(given_up, { earlier: its() }, { state: "supervising" });
  assert.match(said, /- C1, \*\*not looked at yet\*\*/);
  assert.match(said, /given up: K1 not yet, K2 not answered\n/);
  assert.match(said, /- r01\. first(\n {2}- .*)*\n {2}- full\n/);
  assert.doesNotMatch(said, /its commit|in the runs done/);
  const lines = [
    { n: 1, at: "", kind: "checked", check: "C1", answer: "cannot-tell", proof: "test: t › one" },
  ];
  const last = pageOfWave(lines as never, wave({ checks: { C1: "cannot-tell" } }), steps, []);
  assert.match(last, /at the end: the script saw no test at all, among/);
});

test("WV-91 a reason that ends the steps and the closing is said once", () => {
  const why = "the harness is unavailable";
  const said = pageOfWave([], wave({ reason: why, unseen: why, result: "not-reached" }), steps, []);
  assert.match(said, /^\*\*Closed, objective not reached:\*\* the harness is unavailable$/m);
});

test("a long command is cut on the pages, a short one is not", () => {
  const from = (resource: string) => sourcesOf({ sources: [{ resource }] } as never);
  assert.equal(from("command:npm test"), "command:npm test");
  assert.equal(from(`command:${"x".repeat(200)}`), `command:${"x".repeat(92)}…`);
});

test("a long reason is cut at a word, a short one is whole", () => {
  assert.equal(shortly("it cannot be made"), "it cannot be made");
  assert.equal(shortly(`${"word ".repeat(60)}`), `${"word ".repeat(47)}word…`);
});
