import assert from "node:assert/strict";
import { test } from "node:test";
import { judge, whyNotLight } from "../../src/domain/index.ts";
import { E, K, N, NOWHERE, needs, work } from "../tools/results.ts";

function why(value: unknown): string | null {
  const judged = judge("needs", value, {}, NOWHERE);
  assert.ok("returned" in judged && judged.returned.needs, JSON.stringify(judged));
  return whyNotLight(judged.returned.needs);
}
const fields = (more: object) => needs({ fields: { ...needs().fields, ...more } });

test("CG-1A a name of test that a command could misread is refused", () => {
  const named = (name: string) => {
    const judged = judge(
      "needs",
      needs({ statements: [N, E, { ...K, see: { test: `a.js › ${name}` } }] }),
      {},
      NOWHERE,
    );
    return "errors" in judged ? judged.errors.join() : "";
  };
  assert.equal(named("naïve café: 1 › 2, a/b = 50%"), "");
  for (const name of [
    "$(rm)",
    "a $HOME",
    "a `b`",
    "a\\",
    "a; b",
    'a" ; b',
    "(a)",
    "l'a",
    "--all",
    "a\nb",
    "1 + 1",
  ])
    assert.match(named(name), /see\.test/, name);
});

test("RN-30 a light run names no file that sets up a harness, nor knowledge", () => {
  const seen = { ...NOWHERE, closed: (path: string) => path === ".claude/settings.json" };
  const judged = judge("needs", fields({ files: ["a.js", ".claude/settings.json"] }), {}, seen);
  assert.match("errors" in judged ? judged.errors.join() : "", /^fields: files: \.claude\/settings\.json/);
});

test("RN-14 RN-92 what a light run is, and what it is not", () => {
  assert.equal(why(needs()), null);
  assert.equal(why(fields({ files: ["1", "2", "3", "4", "5"] })), null);
  assert.match(why(fields({ files: ["1", "2", "3", "4", "5", "6"] })) ?? "", /6 files/);
  assert.match(why(fields({ run_form: "full", not_light: "a contract" })) ?? "", /a contract/);
  assert.match(why(fields({ not_light: "private data" })) ?? "", /private data/);
});

test("CG-C1 a requirement or a check leads to a demand or a choice, by links that exist", () => {
  const X = { type: "X", id: "X1", text: "all", from: ["N1"], why: "no" };
  const E = { type: "E", id: "E1", text: "it is", from: [], sources: N.sources };
  const D = { type: "D", id: "D1", text: "so", from: ["E1"], principle: 5 };
  const FR = (from: string[]) => ({ type: "FR", id: "FR1", text: "must", from });
  const wrong = (...statements: object[]) => {
    const judged = judge("needs", needs({ statements: [N, X, E, ...statements] }), {}, NOWHERE);
    return "errors" in judged ? judged.errors.join("; ") : "";
  };
  assert.equal(wrong(FR(["N1"]), { ...K, from: ["FR1"] }), "");
  assert.equal(wrong(D, { ...K, from: ["D1"] }), "");
  for (const from of [[], ["K1"], ["E1"], ["X1"]]) assert.match(wrong({ ...K, from }), /K1: nobody asked/);
  assert.match(wrong(FR(["K1"]), { ...K, from: ["FR1"] }), /FR1: nobody asked.*K1: nobody asked/);
  for (const name of ["Z1", "item:a", "test:a"])
    assert.match(wrong({ ...K, from: [name] }), /does not exist/);
});

test("CG-08 CG-C1 the choices of the code have their own names, and links that exist", () => {
  const asked = judge("needs", needs(), {}, NOWHERE);
  const wrong = (...statements: object[]) => {
    const judged = judge(
      "light-work",
      { ...work(), statements },
      "returned" in asked ? asked.returned : {},
      NOWHERE,
    );
    return "errors" in judged ? judged.errors.join("; ") : "";
  };
  const D = { type: "D", id: "D1", text: "so", from: ["K1"], principle: 5 };
  assert.equal(wrong(D), "");
  const met = judge(
    "light-work",
    work({ other_needs: [{ title: "t", text: "x" }] }),
    "returned" in asked ? asked.returned : {},
    NOWHERE,
  );
  assert.ok("returned" in met);
  assert.match(wrong(D, D), /D1: this name is given twice/);
  assert.match(wrong({ ...D, from: ["Z9"] }), /Z9 does not exist/);
  assert.match(wrong({ ...D, principle: 9 }), /principle/);
  assert.match(wrong(K), /type K; allowed here: E, D/);
});
