import assert from "node:assert/strict";
import { test } from "node:test";
import {
  longest,
  nameOf,
  sampleOf,
  type TestsSeen,
  whyNotAbsent,
  whyNotGreen,
  whyNotSeen,
} from "../../src/domain/index.ts";

const green: TestsSeen = { exit: 0, passed: ["a"], failed: [], reported: true, words: "said" };

test("CG-A0 all the tests are green only with an exit 0, a report, a name that passed and none that failed", () => {
  assert.equal(whyNotGreen(green), null);
  for (const exit of [null, 126, 127]) {
    assert.match(whyNotGreen({ ...green, exit }) ?? "", /cannot run$/);
    assert.match(whyNotSeen({ ...green, exit }) ?? "", /cannot run$/);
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
  assert.equal(sampleOf(["x (y)", "a/b", "two words"]), "two words");
  assert.equal(sampleOf(["x (y)", "a+b", "a/b"]), "a/b");
  assert.equal(sampleOf(["$(x)"]), "");
});

test("CG-AG three times the last whole pass, ten minutes at least, two hours when nothing is known", () => {
  const minute = 60_000;
  assert.equal(longest({ lasted_ms: null }), 120 * minute);
  assert.equal(longest({ lasted_ms: 900 }), 10 * minute);
  assert.equal(longest({ lasted_ms: 6 * minute }), 18 * minute);
});

test("CG-AG a command that was stopped is no departure, and is not the way to run one test", () => {
  const stopped = { ...green, exit: null, stopped: "stopped after 10 min" };
  assert.equal(whyNotGreen(stopped), "stopped after 10 min");
  assert.equal(whyNotSeen(stopped), "stopped after 10 min");
  assert.equal(whyNotAbsent(stopped), "stopped after 10 min");
});
