import assert from "node:assert/strict";
import { test } from "node:test";
import type { LineContent, LineOf } from "../../src/domain/index.ts";
import { exampleOf, ONE_OF_EACH } from "../tools/lines.ts";
import { after } from "../tools/state.ts";

const created: LineContent = { ...exampleOf("created"), what: "wave" };
const moves = (from: string, to: string, more: object = {}): LineContent =>
  ({ kind: "state", of: "wave", from, to, why: "x", ...more }) as LineOf<"state">;
const first = moves("not-started", "analysing", { step: 1 });
const launched = { ...exampleOf("launch-started"), activity: "findings" } as const;
const found: LineContent[] = [
  launched,
  { ...exampleOf("launch-ended") },
  { ...exampleOf("changed") },
  { ...exampleOf("judged"), passed: true, errors: [] },
  { ...exampleOf("accepted"), activity: "findings" },
];
const closing = moves("analysing", "closing");

test("WV-10 a wave takes no move that its table does not hold", () => {
  assert.equal(after(created, first, launched)?.launch?.started.activity, "findings");
  const closed = moves("closing", "closed", { result: "not-reached" });
  assert.equal(after(created, first, closing, closed)?.state, "closed");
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
  ];
  for (const [what, lines] of REFUSED)
    assert.throws(() => after(created, ...lines), /is impossible while the wave is/, what);
});

test("WV-10 no test, no check, no commit in a wave yet", () => {
  for (const line of ONE_OF_EACH.filter((one) => /^(tests-|checked|committed)/.test(one.kind)))
    assert.throws(() => after(created, first, line), /is impossible while the wave is analysing/);
});
