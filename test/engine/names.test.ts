import assert from "node:assert/strict";
import { test } from "node:test";
import { wrongNames } from "../../src/domain/document.ts";
import { resultsOf } from "../../src/domain/wave/results.ts";
import { noLonger } from "../../src/engine/compare.ts";
import { readReport } from "../../src/shell/report.ts";
import { exampleOf } from "../tools/lines.ts";
import { after } from "../tools/state.ts";

test("CG-C1 a task made by the script may be cited as one of the plan", () => {
  const made = {
    ...{ type: "T" as const, id: "T7", text: "Settle it", files: [], from: [], after: [] },
    ...{ work: "other" as const, check: { read: "the whole change", why: "all is verified again after it" } },
  };
  const state = after(exampleOf("created"), exampleOf("state"));
  assert.ok(state?.what === "run");
  const chosen = { type: "D" as const, id: "D23", text: "A sentence", from: ["T7"], principle: 2 };
  const statements = [{ ...chosen, set_aside: ["a list"], confirmed: false }];
  assert.deepEqual(wrongNames("task", statements, resultsOf({ ...state, added: [made] }), []), []);
});

test("RN-51 a test that passed before and is left aside now is said skipped", () => {
  const before = readReport('<testsuite><testcase name="kept"/><testcase name="left"/></testsuite>');
  const now = readReport('<testsuite><testcase name="left"><skipped/></testcase></testsuite>');
  const journal = { raw: (name: string) => (name === "P1" ? before : now) };
  const run = { departure: "P1", complete: { tests: "P2" } };
  assert.deepEqual(noLonger(journal as never, run as never), ["kept", "left (skipped)"]);
  // What a run done since has added is in its partial pass only.
  const added = { raw: (name: string) => ({ passed: name === "P2" ? ["added"] : ["kept"] }) };
  const later = {
    ...{ departure: "P1", complete: { tests: "P3" } },
    within: { before: [{ state: "done", partial: { tests: "P2" } }] },
  };
  assert.deepEqual(noLonger(added as never, later as never), ["added"]);
});
