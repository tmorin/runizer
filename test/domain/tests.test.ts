import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isShown,
  type LineOf,
  longest,
  longestTool,
  nameOf,
  newlyRed,
  SILENT_MS,
  sampleOf,
  shortNames,
  stateAfter,
  type TestsSeen,
  together,
  tooMany,
  twice,
  whyNotAbsent,
  whyNotGreen,
  whyNotSeen,
} from "../../src/domain/index.ts";
import { exampleOf } from "../tools/lines.ts";

const green: TestsSeen = { exit: 0, passed: ["a"], failed: [], reported: true, words: "said" };

test("CG-A0 all the tests are green only with an exit 0, a report, a name that passed and none that failed", () => {
  assert.equal(whyNotGreen(green), null);
  for (const exit of [null, 126, 127]) {
    assert.match(whyNotGreen({ ...green, exit }) ?? "", /cannot run$/);
    assert.match(whyNotSeen({ ...green, exit }) ?? "", /cannot run$/);
  }
  assert.match(whyNotGreen({ ...green, exit: 1 }) ?? "", /ends with 1, and no red test/);
  assert.match(whyNotGreen({ ...green, reported: false }) ?? "", /no report/);
  assert.match(whyNotGreen({ ...green, passed: [] }) ?? "", /names no test/);
  assert.equal(whyNotSeen({ ...green, exit: 1 }), null);
});

test("spec-06 §8 the name of a test is what follows the first mark; the one tried first is of plain words", () => {
  assert.equal(nameOf("a.js › b › c"), "b › c");
  assert.equal(nameOf("alone"), "alone");
  assert.equal(sampleOf(["x (y)", "a/b", "two words"]), "two words");
  assert.equal(sampleOf(["x (y)", "a+b", "a/b"]), "a/b");
  assert.equal(sampleOf(["$(x)"]), "");
  // CG-AE: a suite without such a name is not tried, and does not stop the work.
  const ended = { seen: ["a"], problem: null } as unknown as LineOf<"tests-ended">;
  assert.ok(isShown({ sample: { names: ["", "a"], ended } } as unknown as Parameters<typeof isShown>[0]));
});

const lasted = (duration_ms: number) =>
  ({ whole: { pass: { duration_ms } } }) as Parameters<typeof longest>[0];
test("CG-AG three times the last whole pass, ten minutes at least, two hours when nothing is known", () => {
  const minute = 60_000;
  assert.equal(longest({ whole: null }), 120 * minute);
  assert.equal(longest(lasted(900)), 10 * minute);
  assert.equal(longest(lasted(6 * minute)), 18 * minute);
});

test("CG-16 a tool that runs is never given less than a silent agent", () => {
  assert.equal(longestTool(lasted(900)), SILENT_MS);
  assert.equal(longestTool({ whole: null }), longest({ whole: null }));
});

test("CG-AG a command that was stopped is no departure, and is not the way to run one test", () => {
  const stopped = { ...green, exit: null, stopped: "stopped after 10 min" };
  assert.equal(whyNotGreen(stopped), "stopped after 10 min");
  assert.equal(whyNotSeen(stopped), "stopped after 10 min");
  assert.equal(whyNotAbsent(stopped), "stopped after 10 min");
});

const known = { red: ["old"], unstable: ["early", "late"] };
test("CG-A7 red twice is already red, once only is unstable, and neither counts afterwards", () => {
  const first = { ...green, exit: 1, passed: ["a", "late"], failed: ["old", "early"] };
  const both = twice(first, { ...first, passed: ["a", "early"], failed: ["old", "late"] });
  assert.deepEqual(both.known, known);
  assert.deepEqual(both.passed, ["a"]);
  assert.equal(whyNotGreen(both), null);
  assert.equal(newlyRed(["old", "late"], known), null);
  assert.equal(newlyRed(["old", "a"], known)?.why, "tests are red: a");
  // Those left out are said.
  const many = newlyRed([..."abcdefghijkl"], known)?.newly;
  assert.deepEqual([many?.length, many?.at(-1)], [11, "and 2 more"]);
});

test("CG-A9 a second test of the same name, in another suite or another file, is not hidden by the red one", () => {
  const { failed } = together([
    { passed: ["b"], failed: ["old"] },
    { passed: [], failed: ["old"] },
  ]);
  assert.equal(newlyRed(failed, known)?.why, "tests are red: old");
  assert.equal(newlyRed(failed, { red: ["old", "old"], unstable: [] }), null);
  const first = { ...green, exit: 1, failed: ["old", "old"] };
  assert.deepEqual(twice(first, { ...first, failed: ["old"] }).known, { red: ["old"], unstable: ["old"] });
});

test("CG-A7 no list from a second pass that cannot be believed, nor from too many red tests; and no red test explains a crash", () => {
  const first = { ...green, exit: 1, failed: ["old"] };
  assert.match(whyNotGreen(twice(first, { ...first, reported: false })) ?? "", /no report/);
  assert.match(whyNotGreen({ ...first, passed: [] }) ?? "", /^too many tests are red: none passes, old$/);
  assert.match(whyNotGreen({ ...first, exit: 134 }) ?? "", /ends with 134, and no red test/);
  const names = (many: number) => Array.from({ length: many }, (_, index) => `t${index}`);
  assert.equal(tooMany({ red: names(999), unstable: ["x"] }), null);
  assert.match(tooMany({ red: names(1000), unstable: ["x"] }) ?? "", /red: 1000, and 1 unstable.*: t0, t1/);
});

test("CG-90 FM-52 a launch that ended and was not compared is done again after a cut, not after a pause", () => {
  for (const after of ["cut", "pause"] as const) {
    const lines = [
      exampleOf("created"),
      {
        kind: "state",
        of: "run",
        from: "not-started",
        to: "running",
        phase: "needs",
        why: "launch-accepted",
      },
      exampleOf("launch-started"),
      exampleOf("launch-ended"),
      { ...exampleOf("resumed"), after },
    ] as const;
    const state = stateAfter(lines.map((line, n) => ({ n: n + 1, at: "2026-12-24T10:00:00.000Z", ...line })));
    assert.equal(state?.launch?.cut, after === "cut");
  }
});

test("of several suites, the three slowest names are kept in the journal, each once with its longest", () => {
  const timed = (name: string, duration_ms: number) => ({ name, duration_ms });
  const suite = (...slowest: ReturnType<typeof timed>[]) => ({ passed: [], failed: [], slowest });
  const { slowest } = together([
    suite(timed("a", 1), timed("b", 5)),
    suite(timed("a", 9), timed("c", 3), timed("d", 2)),
  ]);
  assert.deepEqual(shortNames(slowest), [timed("a", 9), timed("b", 5), timed("c", 3)]);
  // A character of two halves at the cut stays whole: a half would not be read back from the journal.
  assert.equal(shortNames([timed(`${"n".repeat(199)}😀tail`, 1)])?.[0]?.name, `${"n".repeat(199)}😀`);
});
