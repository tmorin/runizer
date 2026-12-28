// A verdict said again, after a stop between it and its acceptance: played in memory.
import assert from "node:assert/strict";
import { test } from "node:test";
import { type LineContent, stateAfter } from "../../src/domain/index.ts";
import { doJudge } from "../../src/engine/work.ts";
import { exampleOf } from "../tools/lines.ts";

test("CG-15 EN-35 what was passed, and does not pass once judged again, is written: the work does not loop", async () => {
  const lines: LineContent[] = [
    exampleOf("created"),
    { kind: "state", of: "run", from: "not-started", to: "running", phase: "needs", why: "launch-accepted" },
    exampleOf("launch-started"),
    exampleOf("launch-ended"),
    { ...exampleOf("judged"), launches: [exampleOf("launch-started").launch], passed: true, errors: [] },
  ];
  const numbered = () =>
    lines.map((line, index) => ({ n: index + 1, at: "2026-12-24T10:00:00.000Z", ...line }));
  const state = stateAfter(numbered());
  assert.ok(state?.launch?.judged?.passed);
  const journal = {
    raw: () => ({}),
    read: () => ({ lines: numbered(), unreadable: [] }),
    clean: <T>(value: T): T => value,
    add: (line: LineContent) => ({ n: lines.push(line), at: "2026-12-24T10:00:00.000Z", ...line }),
  };
  const { launch: name, activity } = state.launch.started;
  await doJudge({ top: "/nowhere", journal }, state, {}, { do: "judge", launch: name, activity });
  assert.equal(stateAfter(numbered())?.launch?.judged?.passed, false);
});
