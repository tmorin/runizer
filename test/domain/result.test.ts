import assert from "node:assert/strict";
import { test } from "node:test";
import { judge, OUTER_FORM } from "../../src/domain/index.ts";
import { K, N, NONE, NOWHERE, needs } from "../tools/results.ts";

const errors = (value: unknown) => {
  const judged = judge("needs", value, {}, NOWHERE);
  return "errors" in judged ? judged.errors.join("\n") : "";
};
const instead = (value: unknown) => {
  const judged = judge("needs", value, {}, NOWHERE);
  return "instead" in judged ? judged.instead : "";
};

test("FM-40 a wrong outer form is refused, with the key and what is allowed", () => {
  assert.equal(errors(needs()), "");
  assert.match(errors({ ...needs(), outcome: "ok" }), /outcome: .*done/);
  assert.match(errors({ ...needs(), outcome: "pass" }), /outcome: pass; allowed here: done, handed-back/);
  assert.match(errors({ ...needs(), more: 1 }), /more/);
  assert.match(errors({ ...needs(), statements: [{ type: "K", id: "K1" }] }), /statements\.0\.text/);
  assert.match(errors("done"), /the result/);
  assert.match(errors(null), /the result/);
});

test("spec-06 §8 the form given to the harness asks for the same five keys", () => {
  assert.match(
    JSON.stringify(OUTER_FORM),
    /"required":\["outcome","reason","statements","fields","question"\]/,
  );
  // Claude Code 2.1.357 refuses a form that names the version of its own form (tried).
  assert.doesNotMatch(JSON.stringify(OUTER_FORM), /\$schema/);
});

test("AG-21 CG-61 handed back, or a question: an answer, but not the one awaited", () => {
  assert.match(instead({ ...needs(), outcome: "handed-back", reason: "already met" }), /already met/);
  assert.match(errors({ ...needs(), outcome: "handed-back" }), /reason: empty/);
  assert.match(instead({ ...needs(), question: { asks: "Which one?" } }), /question.*Which one/);
});

const FR = { type: "FR", id: "FR1", text: "two decimals", from: ["N1"] };
const WRONG: [string, unknown, RegExp][] = [
  [
    "CG-C1 a link to nothing",
    needs({ statements: [N, { ...K, from: ["N1", "E7"] }] }),
    /K1: from: E7 does not exist/,
  ],
  [
    "CG-C1 a check that nobody asked for",
    needs({ statements: [N, K, { ...K, id: "K2", from: [] }] }),
    /K2: nobody asked/,
  ],
  [
    "CG-C1 a demand without an answer",
    needs({ statements: [N, { ...N, id: "N2" }, K] }),
    /N2: no requirement/,
  ],
  ["CG-C1 a requirement without a check", needs({ statements: [N, K, FR] }), /FR1: no check/],
  ["CG-08 a name given twice", needs({ statements: [N, K, K] }), /K1: this name is given twice/],
  ["no demand", needs({ statements: [{ ...K, from: ["K1"] }] }), /no demand/],
  [
    "no check",
    needs({ statements: [N, { type: "X", id: "X1", text: "all", from: ["N1"], why: "no" }] }),
    /no check/,
  ],
  [
    "FM-41 a choice confirmed by an agent",
    needs({
      statements: [N, K, { type: "D", id: "D1", text: "x", from: ["N1"], principle: 5, confirmed: true }],
    }),
    /D1: confirmed: .*only the human/,
  ],
  [
    "a type not allowed here",
    needs({ statements: [N, K, { type: "T", id: "T1", text: "x" }] }),
    /T1: type T; allowed here: N, E/,
  ],
  [
    "a check without its way to observe",
    needs({ statements: [N, { ...K, see: { tests: "x" } }] }),
    /K1: see: one of .*no command/,
  ],
  ["a name that is not its type", needs({ statements: [N, { ...K, id: "C1" }] }), /C1: id: K and a number/],
  [
    "a field too many",
    needs({ fields: { run_form: "light", files: [], subjects: NONE, notes: "x" } }),
    /notes/,
  ],
  [
    "a subject without its answer",
    needs({ fields: { run_form: "light", files: [], subjects: NONE.slice(1) } }),
    /^fields\.subjects: speed must be answered, once$/,
  ],
  [
    "a subject concerned, without the requirement that it gives",
    needs({
      fields: {
        run_form: "light",
        files: [],
        subjects: [{ ...NONE[0], answer: "concerned", by: "K1" }, ...NONE.slice(1)],
      },
    }),
    /speed: concerned: by: name its requirement \(NFR\)/,
  ],
  [
    "a file outside the project",
    needs({ fields: { run_form: "light", files: ["../x"], subjects: NONE } }),
    /fields\.files\.0: a file of the project/,
  ],
];
for (const [what, value, expected] of WRONG)
  test(`${what} is refused`, () => assert.match(errors(value), expected));
