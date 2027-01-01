import assert from "node:assert/strict";
import { test } from "node:test";
import type { Line, LineOf } from "../../src/domain/index.ts";
import { saidAgain } from "../../src/report/index.ts";
import { figures } from "../../src/report/page.ts";
import { slowestSaid, timeSaid } from "../../src/report/suites.ts";
import { exampleOf } from "../tools/lines.ts";

const known = { input: 1000, output: 2500, cache_read: 0, cache_write: 0 };
const ended = (n: number, tokens: LineOf<"launch-ended">["figures"]["tokens"]): Line => ({
  ...{ n, at: "2026-12-22T10:00:00.000Z", kind: "launch-ended", launch: `L${n}`, ended: "answered" },
  ...{ figures: { duration_ms: 1000, tokens }, tools_refused: [] },
});

test("CG-72 what the harness does not give is unknown, in the total too; a real zero is zero", () => {
  const last = (second: Parameters<typeof ended>[1]) =>
    figures([ended(1, { m: known }), ended(2, second)]).at(-1);
  assert.equal(last({ m: known }), "In all: 2.0 s; 2,000 tokens read, 5,000 written.");
  assert.equal(
    last({ m: { ...known, cache_write: null } }),
    "In all: 2.0 s; unknown tokens read, 5,000 written.",
  );
  assert.equal(last({}), "In all: 2.0 s; unknown tokens read, unknown written.");
  const tests = { kind: "tests-ended", tests: "P1", duration_ms: 1000, passed: 1, failed: 0 } as Line;
  assert.equal(figures([tests]).at(-1), "In all: 1.0 s.");
});

test("CG-AH the time of all the tests, first and last; none for a first pass looked at twice", () => {
  const pass = (tests: string, duration_ms: number, passed: number, red: string[] = []) => [
    { kind: "tests-started", tests, scope: "complete" } as Line,
    {
      ...{ kind: "tests-ended", tests, duration_ms, passed, failed: red.length, problem: null },
      ...(tests === "P1" ? { known: { red, unstable: [] } } : {}),
    } as unknown as Line,
  ];
  assert.equal(timeSaid(pass("P1", 41000, 12)), null);
  assert.equal(
    timeSaid([...pass("P1", 41000, 12), ...pass("P2", 63000, 18)]),
    "All the tests: about 41 s before, 63 s now; 6 names more.",
  );
  assert.equal(
    timeSaid([...pass("P1", 80000, 11, ["old"]), ...pass("P2", 41000, 11)]),
    "All the tests: 41 s now; 1 name fewer.",
  );
  // Another test command sets its list again: what the old one took is not compared with it.
  const other = pass("P2", 20000, 5).map((one) => ({ ...one, known: { red: [], unstable: [] } }) as Line);
  assert.equal(
    timeSaid([...pass("P1", 41000, 12), ...other, ...pass("P3", 30000, 6)]),
    "All the tests: about 20 s before, 30 s now; 1 name more.",
  );
});

test("CG-AH the slowest tests are those of the last good complete pass, on a wave of the one it keeps", () => {
  const pass = (tests: string, name: string, problem: string | null = null) =>
    [
      { kind: "tests-started", tests, scope: "complete" },
      { kind: "tests-ended", tests, problem, slowest: [{ name, duration_ms: 12000 }] },
    ] as Line[];
  const lines = [...pass("P1", "kept"), ...pass("P2", "last"), ...pass("P3", "broken", "red")];
  assert.equal(slowestSaid(lines), "Slowest tests: `last`, 12 s.");
  assert.equal(slowestSaid(lines, undefined, "P1"), "Slowest tests: `kept`, 12 s.");
  assert.equal(slowestSaid([{ kind: "tests-ended", tests: "P1", problem: null } as Line]), null);
});

test("CG-94 of a long work, only the last lines are said again, and no pass that only tries a test", () => {
  const at = "2026-12-22T10:00:00.000Z";
  const check = (n: number) =>
    ({ at, kind: "checked", check: `K${n}`, answer: "yes", proof: "read" }) as Line;
  const sample = [
    { kind: "tests-started", tests: "P1", scope: "sample" } as Line,
    { at, kind: "tests-ended", tests: "P1", duration_ms: 1000, passed: 1, failed: 0 } as Line,
  ];
  const run = {
    at,
    kind: "state",
    of: "wave",
    from: "supervising",
    to: "running",
    run: "R2",
    phase: "code",
    why: "next",
  } as Line;
  const early = { at, kind: "checked", check: "K0", answer: "not-yet", proof: "read" } as Line;
  const broke = { at, kind: "tests-ended", tests: "P2", duration_ms: 1000, passed: 0, failed: 0 } as Line;
  const whole = { kind: "tests-started", tests: "P2", scope: "complete" } as Line;
  const checks = Array.from({ length: 21 }, (_, n) => check(n));
  const said = saidAgain([
    ...sample,
    early,
    ...checks,
    run,
    whole,
    { ...broke, problem: "no report" } as Line,
    { at, ...exampleOf("action-started") } as Line,
    { at, ...exampleOf("action-ended") } as Line,
  ]);
  assert.equal(said.length, 21);
  assert.match(
    said.join("\n"),
    /^5 earlier lines[\s\S]*R2 begins[^\n]*\n[^\n]*P2: 0 passed[^\n]*\n\s+no report\n[^\n]*run, once: node publish\.js\n[^\n]*it ended with 0[^\n]*$/,
  );
});
