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

test("WV-10 no test, no check, no commit in a wave yet", () => {
  for (const line of ONE_OF_EACH.filter((one) => /^(tests-|checked|committed)/.test(one.kind)))
    assert.throws(() => after(created, first, line), /is impossible while the wave is analysing/);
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
