// What a direction may say, by where the run is stuck (CG-51).
import assert from "node:assert/strict";
import { test } from "node:test";
import { PLAN_EXAMPLES } from "../../src/agents/plan-forms.ts";
import { judge, type Returned, type WhereStuck, whereStuck } from "../../src/domain/index.ts";
import { ASK, askAt, NOWHERE, needs, retry } from "../tools/results.ts";

const { returned } = judge("needs", needs(), {}, { ...NOWHERE, need: "The total" }) as { returned: Returned };
const F = {
  id: "F2",
  text: "Too slow",
  from: [] as string[],
  on: "K1",
  place: "a.js:1",
  status: "open" as const,
};
const stuck: WhereStuck = {
  ...{ phase: "verification", why: "not-verified", reason: "slow" },
  ...{ places: ["needs", "design", "code", "verification"], may_replan: true, broken: null, done: [] },
  open: [
    { ...F, type: "F", severity: "serious" },
    { ...F, type: "F", id: "F3", severity: "noted" },
  ],
};
const said = (result: object): string => {
  const judged = judge("diagnosis", result, { ...returned, stuck }, NOWHERE);
  return "errors" in judged ? judged.errors.join("\n") : "";
};
const settled = [{ finding: "F2", how: "upheld", why: "seen" }];
const of = (fields: object) => ({ ...ASK, fields: { ...ASK.fields, settled, ...fields } });

test("CG-51 FM-40 the example of the diagnosis is accepted", () => {
  assert.equal(said(PLAN_EXAMPLES.diagnosis), "");
});

test("CG-50 RN-34 where it may go on: at the latest where it stopped, and never at what would be the same", () => {
  const places = (phase: string, why: string, run: object = {}) =>
    whereStuck(
      {
        stuck: { phase, why, reason: "x" },
        accepted: {},
        changed: null,
        directions: [],
        added: [],
        ...run,
      } as never,
      returned,
    )?.places;
  const planned = { accepted: { design: {} } };
  const changed = { changed: { files: [{ path: "a.js" }] } };
  assert.deepEqual(places("needs", "malformed"), ["needs"]);
  assert.deepEqual(places("planning", "handed-back", planned), ["needs", "design", "planning"]);
  assert.deepEqual(places("code", "handed-back"), ["needs", "design", "code"]);
  assert.deepEqual(places("code", "not-light"), ["needs", "design"]);
  // Nothing was written: nothing to repair.
  assert.deepEqual(places("verification", "not-verified"), ["needs", "design", "verification"]);
  assert.deepEqual(places("verification", "tests-not-green", changed), ["needs", "design", "code"]);
  assert.deepEqual(places("verification", "commit-refused", { ...planned, ...changed }), [
    ...["needs", "design", "planning", "code", "verification"],
  ]);
});

test("CG-54 what asked for a rework is still open while it is not read again, but not once its code is put back", () => {
  const open = (phase: string, results: object, added: readonly object[] = []) => {
    const run = {
      stuck: { phase, why: "malformed", reason: "x" },
      accepted: {},
      changed: null,
      directions: [],
      added,
    };
    return whereStuck(run as never, results as never)?.open.length;
  };
  const F = [{ id: "F1", status: "open" }];
  assert.equal(open("needs", { earlier: { "review-plan": { statements: { F } } } }), 1);
  assert.equal(open("code", { earlier: { "read-task": { statements: { F } } } }), 1);
  assert.equal(open("code", { found: F }, [{ id: "T2" }]), 1);
  assert.equal(open("code", { found: F }), 0);
});

test("CG-51 a direction holds what it needs, and nothing of another one", () => {
  assert.equal(said(of({})), "");
  assert.match(said(of({ question: null })), /question: needed by `ask`/);
  assert.match(said(of({ goes_on_at: "code" })), /goes_on_at: null, unless the direction is `retry`/);
  assert.match(said(retry("design", { settled, different: null })), /different: needed by `retry`/);
  const check_wrong = { check: "K9", what: "a", right: "b" };
  const wrong = of({ direction: "replan", question: null, check_wrong });
  assert.match(said(wrong), /^fields\.check_wrong: K9: not a check of this run$/);
  const right = of({ direction: "replan", question: null, check_wrong: { ...check_wrong, check: "K1" } });
  assert.equal(said(right), "");
  const again = judge("diagnosis", right, { ...returned, stuck: { ...stuck, may_replan: false } }, NOWHERE);
  assert.deepEqual("errors" in again && again.errors, [
    "fields.check_wrong: not allowed: once for a run, never in the steps of a wave",
  ]);
});

test("RN-72 a refused commit is verified again as it is only by an answer of the human", () => {
  const refused = { ...stuck, why: "commit-refused", open: [] };
  const errors = (result: object) => {
    const judged = judge("diagnosis", result, { ...returned, stuck: refused }, NOWHERE);
    return "errors" in judged ? judged.errors.join() : "";
  };
  assert.match(errors(retry("verification")), /verification: .* only an answer of the human leads there/);
  assert.equal(errors(retry("code")), "");
  assert.equal(errors(askAt("verification")), "");
});

test("CG-51 CG-42 it goes on where it can, and each serious finding is upheld or closed", () => {
  assert.match(said(retry("planning", { settled })), /planning: one of needs, design, code, verification/);
  assert.match(said(retry("code")), /settled: F2: serious, and to be upheld or closed, once/);
  assert.match(said(retry("code", { settled: [...settled, ...settled] })), /F2: serious/);
  assert.match(
    said(retry("code", { settled: [...settled, { ...settled[0], finding: "F9" }] })),
    /F9: not a finding still open/,
  );
  assert.match(said(retry("verification", { settled })), /a finding upheld asks for other work/);
  assert.equal(said(retry("verification", { settled: [{ ...settled[0], how: "closed" }] })), "");
});
