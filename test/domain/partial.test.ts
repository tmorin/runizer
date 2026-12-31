import assert from "node:assert/strict";
import { test } from "node:test";
import { touchedTests } from "../../src/domain/index.ts";

test("CG-A5 CG-A6 those that failed, those just written, then from the fastest to the slowest: each source is there, once", () => {
  const nothing = { checks: [], failed: [], planned: [], changed: [], names: [], slowest: [] };
  const names = ["cart > adds", "keeps [2]", "slow", "address", "l'été", "elsewhere"];
  const all = touchedTests({
    ...nothing,
    ...{ checks: ["new one"], failed: ["red"], planned: ["planned", "slow", "red"], names },
    changed: [
      {
        old: "test('adds')\ntest('keeps', [1, 2])\ntest('slow')",
        now: "test('adds to')\ntest('keeps', [1, 2])\ntest('slow')",
      },
      { old: "", now: 'test("l\'été")\n// add' },
    ],
    slowest: [
      { name: "slow", duration_ms: 900 },
      { name: "keeps [2]", duration_ms: 5 },
    ],
  });
  assert.deepEqual(
    all.map((one) => one.name),
    ["red", "new one", "cart > adds", "l'été", "keeps [2]", "slow", "planned"],
  );
  assert.deepEqual(
    all.filter((one) => one.always || !one.speakable || one.lasts_ms > 0),
    [
      { name: "new one", lasts_ms: 0, speakable: true, always: true },
      { name: "cart > adds", lasts_ms: 0, speakable: false, always: false },
      { name: "l'été", lasts_ms: 0, speakable: false, always: false },
      { name: "keeps [2]", lasts_ms: 5, speakable: false, always: false },
      { name: "slow", lasts_ms: 900, speakable: true, always: false },
    ],
  );
});
