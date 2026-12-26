import assert from "node:assert/strict";
import { test } from "node:test";
import { judge } from "../../src/domain/index.ts";
import { E, K, N, NOWHERE, needs, READ, verdict } from "../tools/results.ts";

const asked = judge("needs", needs({ statements: [N, E, K, READ] }), {}, NOWHERE);
const before = "returned" in asked ? asked.returned : {};
const wrong = (value: object): string => {
  const judged = judge("verification", value, before, NOWHERE);
  return "errors" in judged ? judged.errors.join("; ") : "";
};
const yes = { check: "K2", answer: "yes", place: "src/total.js:1" };
const F = {
  ...{ type: "F", id: "F1", text: "wrong with a negative price", from: [], place: "src/total.js:1" },
  ...{ severity: "serious", status: "open" },
};

test("RN-53 a verdict answers each check by reading, once, and says the same as its details", () => {
  assert.equal(wrong(verdict({ fields: { answers: [yes] } })), "");
  assert.equal(wrong(verdict({ fields: { answers: [yes] }, statements: [{ ...F, severity: "noted" }] })), "");
  assert.equal(wrong(verdict({ outcome: "rework", fields: { answers: [yes] }, statements: [F] })), "");
  assert.equal(
    wrong(verdict({ outcome: "rework", fields: { answers: [{ ...yes, answer: "cannot-tell" }] } })),
    "",
  );
});

test("what nothing reads yet never loses a good verdict, whatever its form", () => {
  for (const other of ["none", ["none"], [{ before: "", after: null }], undefined])
    assert.equal(wrong(verdict({ fields: { answers: [yes], renamed: other, harmless: other } })), "");
});

const REFUSED: [string, object, RegExp][] = [
  ["a check not answered", {}, /K2 must be answered, once/],
  ["answered twice", { fields: { answers: [yes, yes] } }, /K2 must be answered, once/],
  [
    "a check that the script has seen",
    { fields: { answers: [yes, { ...yes, check: "K1" }] } },
    /K1 is not a check by reading/,
  ],
  ["a yes without a place", { fields: { answers: [{ ...yes, place: "" }] } }, /place/],
  ["pass against a serious finding", { fields: { answers: [yes] }, statements: [F] }, /pass, against F1/],
  [
    "a finding closed at once",
    { fields: { answers: [yes] }, statements: [{ ...F, status: "closed" }] },
    /F1: status: closed, though/,
  ],
  ["pass against a no", { fields: { answers: [{ ...yes, answer: "no" }] } }, /pass, against K2: no/],
  ["rework without a reason", { outcome: "rework", fields: { answers: [yes] } }, /rework, without/],
  [
    "the word of an author",
    { outcome: "done", fields: { answers: [yes] } },
    /outcome: done; allowed here: pass, rework/,
  ],
];
for (const [what, other, said] of REFUSED)
  test(`RN-53 ${what} is refused`, () => assert.match(wrong(verdict(other)), said));
