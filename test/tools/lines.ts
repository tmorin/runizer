// One line of each kind that this version writes: a kind added without its example does not compile.
import type { LineContent, LineOf } from "../../src/domain/index.ts";

const examples: { readonly [K in LineContent["kind"]]: LineOf<K> } = {
  created: {
    kind: "created",
    form: 1,
    runizer: "0.0.1",
    what: "run",
    id: "20261222-total-91bd",
    title: "total",
    need: "The total shows 0.30000000000000004",
    settings: {
      harness: null,
      profile: "LOW",
      instruction: null,
      test: { run: "npm test", in: ".", one: "npm test -- {test}", report: "build/junit.xml" },
      commit_trailer: null,
    },
    harness: "claude-code",
    repositories: { main: { path: ".", origin: "main", commit: "3f2a9c1", foreign: ["notes.txt"] } },
  },
  "worker-started": {
    kind: "worker-started",
    pid: 4121,
    boot: "9c1e",
    runizer: "0.0.1",
    harness_version: null,
  },
  "worker-ended": { kind: "worker-ended", why: "over" },
  state: {
    kind: "state",
    of: "run",
    from: "not-started",
    to: "running",
    phase: "needs",
    why: "launch-accepted",
  },
  "launch-started": {
    kind: "launch-started",
    launch: "L1",
    activity: "needs",
    attempt: 1,
    model_asked: null,
    inputs_bytes: 2100,
    may_change: false,
    restore: null,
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
  accepted: { kind: "accepted", launch: "L1", activity: "needs", sha256: "a".repeat(64) },
  "tests-started": { kind: "tests-started", tests: 1, scope: "complete" },
  "tests-ended": {
    kind: "tests-ended",
    tests: 1,
    duration_ms: 41000,
    complete: { exit: 0, passed: ["list › pages"], failed: [] },
  },
  checked: { kind: "checked", check: "K1", answer: "yes", proof: "test:total.test.js › two decimals" },
  committed: { kind: "committed", commit: "3f2a9c1", files: ["src/total.js"] },
  noted: { kind: "noted", what: "submodules", text: "The inside of the submodule `lib` is not covered." },
  decided: {
    kind: "decided",
    uses: ["L1"],
    lines: [
      { kind: "state", of: "run", from: "running", to: "running", phase: "code", why: "result-accepted" },
    ],
  },
};
export const ONE_OF_EACH: readonly LineContent[] = Object.values(examples);
