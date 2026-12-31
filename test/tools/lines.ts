// One line of each kind that this version writes: a kind added without its example does not compile.
import type { LineContent, LineOf } from "../../src/domain/index.ts";

const examples: { readonly [K in LineContent["kind"]]: LineOf<K> } = {
  created: {
    kind: "created",
    form: 20,
    runizer: "0.0.1",
    what: "run",
    id: "20261222-total-91bd",
    title: "total",
    need: "The total shows 0.30000000000000004",
    settings: {
      harness: null,
      profile: "LOW",
      instruction: null,
      test: [{ run: "npm test", in: ".", one: "npm test -- {test}", report: "build/junit.xml" }],
      commit_trailer: null,
      cost: null,
      models: {},
    },
    harness: "claude-code",
    harness_version: "2.1.357",
    models: { small: "haiku", medium: "sonnet", large: "opus" },
    repositories: {
      main: {
        path: ".",
        origin: "main",
        branch: "runizer/20261222-total-91bd",
        commit: "3f2a9c1",
        foreign: ["notes.txt"],
        foreign_count: 1,
      },
    },
    files: "4b825dc642cb6eb9a060e54bf8d69288fbee4904",
  },
  state: {
    kind: "state",
    of: "run",
    from: "not-started",
    to: "running",
    phase: "needs",
    why: "launch-accepted",
  },
  "question-opened": {
    ...{
      kind: "question-opened",
      question: "q-1",
      phase: "needs",
      cause: "handed-back",
      why: "x",
      asks: "How?",
    },
    options: [
      { id: "go-on", option: "go on", follows: "it goes on", goes_on_at: "needs" },
      { id: "give-up", option: "give up", follows: "it ends", goes_on_at: null },
    ],
    ...{ advice: "go on", files: "4b825dc642cb6eb9a060e54bf8d69288fbee4904" },
  },
  "question-closed": {
    ...{ kind: "question-closed", question: "q-1", option: "go-on", words: "round it", by: "passed-on" },
  },
  "launch-started": {
    kind: "launch-started",
    launch: "L1",
    activity: "needs",
    why: "first",
    attempt: 1,
    ...{ size_wanted: "medium", size: "medium", effort: "medium", model_asked: "sonnet" },
    inputs_bytes: 2100,
    may_change: false,
    restore: "4b825dc642cb6eb9a060e54bf8d69288fbee4904",
  },
  changed: {
    ...{ kind: "changed", launch: "L1", count: 1, files: [{ path: "a b.js", how: "changed" }] },
    ...{
      after: "4b825dc642cb6eb9a060e54bf8d69288fbee4904",
      yours: [],
      ignored: [],
      ignored_count: 0,
      undone: true,
      saved: ".runizer/local/waves/x/saved/L1",
      moved: null,
    },
  },
  "launch-ended": {
    kind: "launch-ended",
    launch: "L1",
    ended: "answered",
    figures: {
      duration_ms: 129000,
      tokens: { m: { input: 1, output: 2, cache_read: null, cache_write: 0 } },
    },
    tools_refused: [{ to: "run", what: "Bash make" }],
  },
  judged: {
    kind: "judged",
    launches: ["L1"],
    by: "script",
    passed: false,
    errors: ["fields.files: missing"],
  },
  accepted: {
    kind: "accepted",
    launch: "L1",
    activity: "needs",
    result: { outcome: "done", statements: [{ id: "N1" }] },
  },
  "tests-started": {
    kind: "tests-started",
    tests: "P1",
    scope: "complete",
    names: ["two decimals"],
    restore: "4b825dc642cb6eb9a060e54bf8d69288fbee4904",
  },
  "tests-ended": {
    ...{ kind: "tests-ended", tests: "P1", duration_ms: 41000, exit: 0, passed: 12, failed: 0 },
    ...{
      seen: ["two decimals"],
      samples: ["pages"],
      problem: null,
      files: "4b825dc642cb6eb9a060e54bf8d69288fbee4904",
    },
  },
  checked: { kind: "checked", check: "K1", answer: "yes", proof: "test: total.test.js › two decimals" },
  "statement-written": {
    kind: "statement-written",
    statement: {
      ...{
        type: "T",
        id: "T1",
        text: "Settle it",
        from: [],
        files: ["src/total.js"],
        after: [],
        work: "other",
      },
      check: { read: "the whole change", why: "all is verified again" },
    },
  },
  "foreign-change": { kind: "foreign-change", put_back: false, files: ["a.txt"], saved: null },
  paused: { kind: "paused", reason: "asked", text: "asked", files: "a1b2" },
  resumed: { kind: "resumed", after: "cut", saved: null },
  "knowledge-changed": { kind: "knowledge-changed", applied: [], dropped: [], files: "x" },
  noted: { kind: "noted", what: "submodules", text: "The inside of the submodule `lib` is not covered." },
};
export const ONE_OF_EACH: readonly LineContent[] = Object.values(examples);
export const exampleOf = <K extends LineContent["kind"]>(kind: K): LineOf<K> => examples[kind];
