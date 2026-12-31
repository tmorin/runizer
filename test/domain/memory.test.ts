// What a work leaves of the tests to the next one (FM-55): the pass that it keeps, what is not green, and the clock.
import assert from "node:assert/strict";
import { test } from "node:test";
import { decide, type LineContent, memoryOf, readMemory, resultsOf } from "../../src/domain/index.ts";
import { lookUp } from "../../src/domain/tests.ts";
import { exampleOf } from "../tools/lines.ts";
import { after } from "../tools/state.ts";

const created = exampleOf("created");
const first = exampleOf("state");
const names = { passed: ["green"], failed: ["old"] };
const known = { red: ["old"], unstable: [] };
const pass = (tests: string, scope: "complete" | "sample", more: object): LineContent[] => [
  { ...exampleOf("tests-started"), tests, scope, names: scope === "sample" ? ["green"] : [] },
  { ...exampleOf("tests-ended"), tests, passed: 1, failed: 1, samples: ["green"], problem: null, ...more },
];
/** Of an agent that worked for so long. */
const worked = (launch: string, duration_ms: number): LineContent[] => [
  { ...exampleOf("launch-started"), launch, activity: "needs" },
  { ...exampleOf("launch-ended"), launch, figures: { duration_ms, tokens: {} } },
  { ...exampleOf("changed"), launch },
  { ...exampleOf("judged"), launches: [launch], passed: true, errors: [] },
  { ...exampleOf("accepted"), launch, activity: "needs" },
];
/** What was seen of the files before it does not hold any more. */
const coded = (launch: string): LineContent[] => [
  { ...first, from: "running", phase: "code" } as LineContent,
  ...worked(launch, 0).map(
    (one) => ("activity" in one ? { ...one, activity: "light-work", may_change: true } : one) as LineContent,
  ),
];
const gives_up = { kind: "state", of: "run", from: "running", to: "given-up", why: "x" } as LineContent;
const leftBy = (...lines: LineContent[]) => {
  const state = after(...lines);
  assert.ok(state);
  return memoryOf(state, () => ({ ...names, words: "" }));
};
const left = (...lines: LineContent[]) => {
  const memory = leftBy(...lines);
  assert.ok(memory);
  return memory;
};
const begun = [
  created,
  first,
  ...pass("P1", "complete", { files: "f1", known }),
  ...pass("P2", "sample", { seen: ["green"] }),
];
const memory = left(...begun, ...worked("L1", 100));

test("CG-A1 CG-A3 FM-55 a work begins from the pass that the last one kept, and the clock goes on until a new one", () => {
  assert.deepEqual([memory.pass.files, memory.pass.worked_ms], ["f1", 100]);
  const next = { ...created, tests: memory.pass };
  const state = after(next, first);
  assert.deepEqual(state && [state.known, state.complete], [known, null]);
  assert.equal(after({ ...next, files: "f1" }, first)?.complete?.tests, "P0");
  // The next one is tried by its sample at once, and nothing else is run.
  const tried = [next, first, ...pass("P1", "sample", { seen: ["green"] }), ...worked("L1", 50)];
  const action = state && decide(state, resultsOf);
  assert.deepEqual(action?.do === "test" && [action.scope, action.names], ["sample", ["green"]]);
  assert.equal(left(...tried).pass.worked_ms, 150);
  // Made on what a run then gives up, a pass says nothing of the files that stay.
  const again = [...tried, ...coded("L2"), ...pass("P2", "complete", { files: "f2" })];
  assert.deepEqual([left(...again).pass.files, left(...again).pass.worked_ms], ["f2", 0]);
  assert.deepEqual(
    [left(...again, gives_up).pass.files, left(...again, gives_up).pass.worked_ms],
    ["f1", 150],
  );
});

test("CG-A8 FM-55 a red test that only a partial pass saw repaired counts in the next work, and the clock is not set back", () => {
  const some = pass("P3", "complete", { files: "f3", fixed: ["old"] });
  const memory = left(
    ...begun,
    ...worked("L1", 100),
    ...coded("L2"),
    { ...some[0], scope: "partial" } as LineContent,
    { ...some[1], samples: undefined } as LineContent,
  );
  assert.deepEqual([memory.pass.files, memory.pass.worked_ms, memory.pass.known.red], ["f1", 100, []]);
  assert.deepEqual([memory.names.passed, memory.names.failed], [["green", "old"], []]);
  assert.deepEqual(readMemory(JSON.stringify(memory), created.settings.test), memory);
});

test("CG-A9 WV-66 FM-55 a green test that a partial pass shows broken by a finished run, that nobody may repair, is red in what is left", () => {
  const [begins, ends] = pass("P3", "complete", { samples: undefined });
  const broken = { red: ["green"], green: [], earlier: ["green"] };
  const lines = [...begun, ...coded("L1"), { ...begins, scope: "partial" }, { ...ends, before: broken }];
  const state = after(...(lines as LineContent[]));
  assert.ok(state);
  const memory = memoryOf(state, () => ({ passed: ["green", "other"], failed: ["old"] }));
  assert.deepEqual([memory?.names.passed, memory?.names.failed], [["other"], ["old", "green"]]);
  assert.deepEqual([memory?.pass.passed, memory?.pass.failed], [1, 2]);
});

test("CG-A3 FM-55 what is cut, of another test command, or does not agree with itself is not believed", () => {
  const { test } = created.settings;
  const read = (change: object) => readMemory(JSON.stringify({ ...memory, ...change }), test);
  assert.deepEqual(read({}), memory);
  // They run in no complete pass: once given, the memory still holds.
  const more = test.map((one) => ({ ...one, related: "t {files}", fast: "t", share: 5 }));
  assert.ok(readMemory(JSON.stringify(memory), more));
  assert.equal(readMemory(JSON.stringify(memory).slice(0, -9), test), null);
  // Not even of none: the command to be found would get no pass of its own.
  assert.equal(readMemory(JSON.stringify({ ...memory, test: [] }), []), null);
  // A break hidden by who wrote the file: a red test that the list does not hold.
  assert.equal(read({ names: { ...names, failed: ["new"] } }), null);
  // Its sample goes in a command: one for each suite, that passed, and that a command may be given.
  const odd = "+(x)";
  const sampled = (samples: string[], passed = ["green"]) =>
    read({ names: { ...names, passed }, pass: { ...memory.pass, passed: passed.length, samples } });
  assert.ok(sampled([""]));
  for (const [samples, passed] of [[["other"]], [[odd], [odd]], [["green", "green"]], [[]]] as const)
    assert.equal(sampled([...samples], passed && [...passed]), null, samples.join());
});

test("CG-A3 FM-55 a command looked for again leaves nothing: the passes of the journal are of another one", () => {
  const refused = [
    { ...created, test_remembered: true } as LineContent,
    first,
    ...pass("P1", "complete", { files: "f1", known }),
    ...pass("P2", "sample", { seen: [] }),
  ];
  assert.ok(leftBy(...refused));
  const again = { kind: "state", of: "run", from: "running", to: "running", why: "rework" } as LineContent;
  assert.equal(leftBy(...refused, again), null);
});

test("CG-A3 RN-11 a memory whose sample is not seen here is dropped; if it is, a check is run alone at the start", () => {
  const next = { ...created, tests: memory.pass };
  const lost = after(next, first, ...pass("P1", "sample", { seen: [] }));
  const action = lost && decide(lost, resultsOf);
  assert.deepEqual(action?.do === "test" && [action.scope, action.tests], ["complete", "P2"]);
  let isVain: ((id: string) => boolean) | undefined;
  const looks = (...lines: LineContent[]) => {
    const state = after(next, first, ...pass("P1", "sample", { seen: ["green"] }), ...lines);
    return state && lookUp(state, [{ id: "K1", test: "a.js › new", name: "new" }], isVain);
  };
  const alone = looks();
  assert.deepEqual(alone?.do === "test" && [alone.scope, alone.names], ["check", ["new"]]);
  const ended = (more: object) => {
    const [started, end] = pass("P2", "sample", { seen: [], ...more });
    const said = looks({ ...started, scope: "check", names: ["new"] } as LineContent, end as LineContent);
    return said?.do === "write" && (said.line.kind === "checked" ? said.line.answer : said.line);
  };
  assert.equal(ended({}), "not-yet");
  assert.equal(ended({ seen: ["new"] }), "already-true");
  assert.match(JSON.stringify(ended({ problem: "cannot run" })), /check-not-run.*K1: cannot run/);
  // WV-90 WV-91: at a closing, it is an answer, and nothing stops there.
  isVain = () => false;
  assert.deepEqual([{}, { seen: ["new"] }, { problem: "cannot run" }].map(ended), [
    "no",
    "yes",
    "cannot-tell",
  ]);
  isVain = () => true;
  assert.deepEqual([{}, { seen: ["new"] }].map(ended), ["no", "cannot-tell"]);
});
