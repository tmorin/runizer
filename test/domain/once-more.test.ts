import assert from "node:assert/strict";
import { test } from "node:test";
import { type LineContent, stateAfter } from "../../src/domain/index.ts";
import { exampleOf } from "../tools/lines.ts";

const started = (launch: string, other: object = {}): LineContent => ({
  ...exampleOf("launch-started"),
  launch,
  ...other,
});
const after = (...lines: LineContent[]) =>
  stateAfter(
    [exampleOf("created"), exampleOf("state"), ...lines].map((line, index) => ({
      ...{ n: index + 1, at: "2026-12-24T10:00:00.000Z" },
      ...line,
    })),
  );
const again = { why: "malformed" };

test("CG-15 a launch follows another only to do it once more, and once only", () => {
  assert.equal(after(started("L1"), started("L2", again))?.refused?.started.launch, "L1");
  for (const lines of [
    [started("L1", again)],
    [started("L1"), started("L2")],
    [started("L1"), started("L2", { ...again, activity: "verification" })],
    [started("L1"), started("L2", again), started("L3", again)],
  ])
    assert.throws(() => after(...lines), /launch-started is impossible/);
});
