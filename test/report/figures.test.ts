import assert from "node:assert/strict";
import { test } from "node:test";
import type { Line, LineOf } from "../../src/domain/index.ts";
import { figures } from "../../src/report/page.ts";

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
  const tests = { kind: "tests-ended", tests: "T1", duration_ms: 1000, passed: 1, failed: 0 } as Line;
  assert.equal(figures([tests]).at(-1), "In all: 1.0 s.");
});
