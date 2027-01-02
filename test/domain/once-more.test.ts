import assert from "node:assert/strict";
import { test } from "node:test";
import type { Line, LineContent } from "../../src/domain/index.ts";
import { evolve, newRun } from "../../src/domain/run/state.ts";
import { exampleOf } from "../tools/lines.ts";
import { after as stateOf } from "../tools/state.ts";

const started = (launch: string, other: object = {}): LineContent => ({
  ...exampleOf("launch-started"),
  launch,
  ...other,
});
const after = (...lines: LineContent[]) => stateOf(exampleOf("created"), exampleOf("state"), ...lines);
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

test("CG-83 only a file of the human that a pause has named goes in the commit, and only while it is changed", () => {
  const line = { n: 9, at: "" };
  const begun = newRun(exampleOf("created"));
  const files = [{ path: "notes.txt", how: "changed" }] as const;
  const changed = { ...line, ...exampleOf("changed"), files, yours: ["notes.txt"] };
  const wrote = { ...begun, state: "running", changed } as unknown as typeof begun;
  const why = { ...line, ...exampleOf("paused"), reason: "yours-changed" } as Line;
  const named = evolve(wrote, why);
  assert.deepEqual(named.allowed, ["notes.txt"]);
  // The start that gave a new limit stopped there: it holds all the same (CG-75).
  assert.equal(evolve(wrote, { ...why, limit: { total: 5, by: "typed" } } as Line).limit, 5);
  // Paused for files of the work, this one is not named.
  assert.deepEqual(evolve(wrote, { ...why, reason: "files-changed" } as Line).allowed, []);
  const resumed = { ...line, ...exampleOf("resumed") };
  assert.deepEqual(evolve(named, resumed).allowed, ["notes.txt"]);
  const whole = { ...named, changed: { ...changed, files: [], count: 0 } };
  assert.deepEqual(evolve(whole, resumed).allowed, []);
});
