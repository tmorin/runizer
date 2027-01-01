import assert from "node:assert/strict";
import { test } from "node:test";
import { type Results, type Run, shortly, stateOfCriterion, type Wave } from "../../src/domain/index.ts";
import { sectionsOf } from "../../src/report/dashboard.ts";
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
    ...{ what: "wave", added: [], state: "closed", created, runs: [], checks: {}, today: {}, accepted: {} },
    ...{ stuck: null, directions: [], answers: [] },
    ...{ reason: null, result: "partly", unseen: null, complete: null },
    ...more,
  }) as unknown as Wave;
const NONE = Object.fromEntries(
  [..."NECUXODFrTIK"]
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
    ...{ full: false, committed: true, created, added: [], deeds: [], question: null },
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
  assert.match(said, /- C1, \*\*not started\*\*/);
  assert.match(said, /given up: K1 not yet, K2 not answered\n/);
  assert.match(said, /- r01\. first(\n {2}- .*)*\n {2}- full\n/);
  assert.doesNotMatch(said, /its commit|in the runs done/);
  const lines = [
    { n: 1, at: "", kind: "checked", check: "C1", answer: "cannot-tell", proof: "test: t › one" },
  ];
  const last = pageOfWave(lines as never, wave({ checks: { C1: "cannot-tell" }, complete: {} }), steps, []);
  assert.match(last, /at the end: the script saw no test at all, among/);
});

test("CG-CA each state of a criterion: the first that applies", () => {
  const [C1, C2] = C as never as Parameters<typeof stateOfCriterion>[0][];
  const of = (begun: Run[], more: object = {}, one = C1) =>
    stateOfCriterion(
      one as never,
      wave({ runs: begun, state: "supervising", ...more }),
      steps,
      begun.map((run) => [run, its()] as const),
    );
  const under = (more: object = {}) => r01({ state: "running", checks: {}, ...more });
  const r02 = r01({ within: { run: "r02" } });
  assert.deepEqual(
    [
      of([], { checks: { C1: "yes" } }),
      of([r01(), r02], { checks: { C1: "no" } }),
      of([], { checks: { C1: "no" } }),
      of([], { checks: { C1: "cannot-tell" } }),
      of([r01({ state: "given-up" })], {}, C2),
      of([under({ checks: { K1: "no" } })]),
      of([under({ question: { closed: null } })]),
      of([], { checks: { C1: "already-true" } }),
      of([r01()]),
      of([r01(), r02]),
      of([r01()], {}, C2),
    ],
    [
      ...["confirmed", "false", "not reached", "not observed", "no run", "seen false", "waiting"],
      ...["not started", "under way", "seen true", "checks passed"],
    ],
  );
});

test("CG-95 the dashboard gives each criterion its runs and their proof, and the tasks of the run that moves", () => {
  const moves = r01({ state: "running", phase: "code", task: { id: "T2" }, tasks: { T1: {} }, added: [] });
  const planning = { statements: { T: ["T1", "T2", "T3"].map((id) => ({ id, text: id })) } };
  const task = { kind: "state", of: "task", task: "T2", to: "running" };
  const lines = [{ kind: "state", run: "r01" }, task, task];
  const said = sectionsOf(wave({ runs: [moves], state: "supervising" }), lines as never, (state) =>
    state.what === "wave" ? steps : its({ planning }),
  );
  const html = said.map((one) => one.html).join("");
  assert.match(html, /<strong>under way<\/strong>: C1\. one\. To be seen by the test t › one\./);
  assert.match(html, /r01, in code<ul><li>K1 yes, by the test one: it holds<\/li>/);
  assert.match(html, /<li>r02, not started<\/li>/);
  assert.match(html, /T1 passed\. T1.*T2 under way, asked 2 times\. T2.*T3 not begun/);
  // The closing has answered, the wave is not over: its proof is there, as it is written.
  const checked = { kind: "checked", check: "C1", answer: "yes", proof: "my_file.ts" };
  const closing = sectionsOf(wave({ checks: { C1: "yes" } }), [checked] as never, () => steps);
  assert.match(closing.map((one) => one.html).join(""), /<li>at the end: my_file\.ts<\/li>/);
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
