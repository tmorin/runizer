import assert from "node:assert/strict";
import { test } from "node:test";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import { type Activity, judge, judgeStep, type LineContent, type LineOf } from "../../src/domain/index.ts";
import { exampleOf, ONE_OF_EACH } from "../tools/lines.ts";
import { NOWHERE } from "../tools/results.ts";
import { after } from "../tools/state.ts";

const created: LineContent = { ...exampleOf("created"), what: "wave" };
const moves = (from: string, to: string, more: object = {}): LineContent =>
  ({ kind: "state", of: "wave", from, to, why: "x", ...more }) as LineOf<"state">;
const first = moves("not-started", "analysing", { step: 1 });
const launched = { ...exampleOf("launch-started"), activity: "findings" } as const;
const by = (activity: Activity, launch = "L1"): LineContent[] => [
  { ...launched, activity, launch },
  { ...exampleOf("launch-ended"), launch },
  { ...exampleOf("changed"), launch },
  { ...exampleOf("judged"), launches: [launch], passed: true, errors: [] },
  { ...exampleOf("accepted"), activity, launch },
];
const found = by("findings");
const step = (step: number) => moves("analysing", "analysing", { step });
const toTheEnd = [
  ...[first, ...found, step(2), ...by("cause", "L2"), step(3), ...by("objective", "L3"), step(4)],
  ...[...by("solution", "L4"), ...by("review-analysis", "L5"), step(5), ...by("roadmap", "L6")],
  ...by("review-roadmap", "L7"),
];
const closing = moves("analysing", "closing");

test("WV-10 a wave takes no move that its table does not hold", () => {
  assert.equal(after(created, first, launched)?.launch?.started.activity, "findings");
  const closed = moves("closing", "closed", { result: "not-reached" });
  assert.equal(after(created, first, closing, closed)?.state, "closed");
  const redone = after(created, ...toTheEnd, step(5));
  assert.ok(redone?.what === "wave" && redone.readings === 1 && !redone.accepted.roadmap);
  const REFUSED: [string, LineContent[]][] = [
    ["a step before it starts", [launched]],
    ["the second step first", [moves("not-started", "analysing", { step: 2 })]],
    ["the next step without a result", [first, moves("analysing", "analysing", { step: 2 })]],
    ["the agent of another step", [first, { ...launched, activity: "cause" }]],
    ["the agent of a run", [first, { ...launched, activity: "needs" }]],
    ["closed without its closing", [first, moves("analysing", "closed", { result: "not-reached" })]],
    ["closed without its result", [first, closing, moves("closing", "closed")]],
    ["an agent during the closing", [first, closing, launched]],
    ["anything after its end", [first, closing, closed, moves("closed", "closing")]],
    ["a step after its end", [first, ...found, closing, closed, moves("closed", "analysing", { step: 2 })]],
    ["the state of a run", [{ ...first, of: "run" } as LineContent]],
    ["a step after its closing", [first, ...found, closing, moves("closing", "analysing", { step: 2 })]],
    ["created twice", [created]],
    ["back to a step without its reader", [first, ...found, step(1)]],
    ["back from the roadmap to the analysis", [...toTheEnd, step(3)]],
  ];
  for (const [what, lines] of REFUSED)
    assert.throws(() => after(created, ...lines), /is impossible while the wave is/, what);
});

test("WV-10 WV-40 WV-69 FM-08 the runs of a wave: one at a time, once each, and the numbers go on", () => {
  const roadmap = [...toTheEnd, moves("analysing", "supervising")];
  const begins = (run: string, commit = "c1") =>
    ({ ...exampleOf("state"), run, commit, why: "its-turn" }) as LineOf<"state">;
  const ends = (to: "done" | "given-up") =>
    ({ kind: "state", of: "run", from: "running", to, why: "x" }) as LineOf<"state">;
  const needs = by("needs", "L8");
  const state = after(created, ...roadmap, begins("r01"), ...needs, ends("done"), begins("r02", "c2"));
  assert.ok(state?.what === "wave");
  const [first_run, second] = state.runs;
  assert.deepEqual([state.launches, second?.launches, first_run?.state], [8, 8, "done"]);
  assert.equal(second?.created.repositories.main.commit, "c2");
  assert.match(second?.created.id ?? "", /-91bd-r02$/);
  assert.ok(!second?.accepted.needs && first_run?.accepted.needs);
  const REFUSED: [string, LineContent[]][] = [
    ["before the end of the roadmap", [...toTheEnd.slice(0, -1), moves("analysing", "supervising")]],
    ["a run before the runs", [...toTheEnd, begins("r01")]],
    ["two runs at a time", [...roadmap, begins("r01"), begins("r02")]],
    ["a run done again", [...roadmap, begins("r01"), ends("done"), begins("r01")]],
    ["a run after one given up", [...roadmap, begins("r01"), ends("given-up"), begins("r02")]],
    ["closed while a run moves", [...roadmap, begins("r01"), moves("supervising", "closing")]],
    ["a run without its commit", [...roadmap, { ...begins("r01"), commit: undefined } as LineOf<"state">]],
    ["a number given again", [...roadmap, begins("r01"), ...by("needs", "L1")]],
    ["back to the steps", [...roadmap, moves("supervising", "analysing", { step: 5 })]],
    ["a run after the closing", [...roadmap, moves("supervising", "closing"), begins("r01")]],
  ];
  for (const [what, lines] of REFUSED)
    assert.throws(() => after(created, ...lines), /is impossible while the (wave|run) is/, what);
});

test("CG-A3 the tests are for before the first agent, and a criterion is looked for once the objective is accepted", () => {
  const {
    "tests-started": started,
    "tests-ended": ended,
    checked,
  } = Object.fromEntries(ONE_OF_EACH.map((one) => [one.kind, one]));
  assert.ok(started && ended && checked);
  const refused = (...lines: LineContent[]) =>
    assert.throws(() => after(created, ...lines), /is impossible while the wave is/);
  assert.equal(after(created, first, started, ended)?.what, "wave");
  refused(started);
  refused(first, ended);
  refused(first, ...found, started);
  refused(first, checked);
  const objective = [first, ...found, step(2), ...by("cause", "L2"), step(3), ...by("objective", "L3")];
  const seen = after(created, ...objective, checked);
  assert.deepEqual(seen?.what === "wave" && Object.keys(seen.checks).length, 1);
  refused(...objective.slice(0, -1), checked);
  const read = [step(4), ...by("solution", "L4"), ...by("review-analysis", "L5")];
  const kept = (back: number) => {
    const state = after(created, ...objective, checked, ...read, step(back));
    return state?.what === "wave" && Object.keys(state.checks).length;
  };
  // The criteria that a rework may change are looked for again.
  assert.deepEqual([kept(5), kept(4), kept(3), kept(1)], [1, 1, 0, 0]);
  refused(...objective, ...read, checked);
});

test("CG-29 a reader of a wave closes only what was found before", () => {
  const { statements, ...review } = EXAMPLES["review-roadmap"];
  const closed = {
    ...review,
    outcome: "pass",
    statements: statements.map((one) => ({ ...one, status: "closed" })),
  };
  const first = judge("review-roadmap", closed, {}, NOWHERE);
  assert.match("errors" in first ? first.errors.join() : "", /F1: status: closed, though/);
  const read = judgeStep("review-roadmap", EXAMPLES["review-roadmap"]);
  assert.ok("returned" in read);
  const earlier = { "review-roadmap": read.returned };
  assert.ok("returned" in judge("review-roadmap", closed, { earlier }, NOWHERE));
});

test("CG-42 a finding still open keeps the statement that it was on, even taken out since", () => {
  const review = EXAMPLES["review-analysis"];
  const [asked] = review.statements;
  const on = (name: string) => ({ ...review, statements: [{ ...asked, on: name }] });
  const read = judgeStep("objective", EXAMPLES.objective);
  assert.ok("returned" in read);
  assert.ok(
    "returned" in judge("review-analysis", on("C1"), { earlier: { objective: read.returned } }, NOWHERE),
  );
  assert.ok("errors" in judge("review-analysis", on("C1"), {}, NOWHERE));
});
