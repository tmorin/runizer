import assert from "node:assert/strict";
import { test } from "node:test";
import { nameOf, sampleOf, type TestsSeen, whyNotGreen, whyNotSeen } from "../../src/domain/index.ts";

const green: TestsSeen = { exit: 0, passed: ["a"], failed: [], reported: true, words: "said" };

test("CG-A0 all the tests are green only with an exit 0, a report, a name that passed and none that failed", () => {
  assert.equal(whyNotGreen(green), null);
  for (const exit of [null, 126, 127]) {
    assert.match(whyNotGreen({ ...green, exit }) ?? "", /cannot run: said/);
    assert.match(whyNotSeen({ ...green, exit }) ?? "", /cannot run: said/);
  }
  assert.match(whyNotGreen({ ...green, exit: 1 }) ?? "", /ends with 1, and no test failed/);
  assert.match(whyNotGreen({ ...green, reported: false }) ?? "", /no report/);
  assert.match(whyNotGreen({ ...green, failed: ["b"] }) ?? "", /red: b/);
  assert.match(whyNotGreen({ ...green, passed: [] }) ?? "", /names no test/);
  assert.equal(whyNotSeen({ ...green, exit: 1 }), null);
});

test("spec-06 §8 the name of a test is what follows the first mark; the one tried first is of plain words", () => {
  assert.equal(nameOf("a.js › b › c"), "b › c");
  assert.equal(nameOf("alone"), "alone");
  assert.equal(sampleOf(["x (y)", "a+b", "two words"]), "two words");
  assert.equal(sampleOf(["x (y)", "a+b"]), "a+b");
  assert.equal(sampleOf(["$(x)"]), "");
});
