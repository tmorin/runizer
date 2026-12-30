import assert from "node:assert/strict";
import { test } from "node:test";
import type { LineContent } from "../../src/domain/index.ts";
import { dashboardOf } from "../../src/report/index.ts";
import { exampleOf } from "../tools/lines.ts";
import { E, K, N, needs } from "../tools/results.ts";

const AT = "2026-12-30T10:00:00.000Z";
const running: LineContent[] = [
  { ...exampleOf("created"), title: "<script>a()</script>" },
  exampleOf("state"),
];
const result = needs({ statements: [N, E, { ...K, see: { test: "a.js › <img onerror=b()>" } }] });
const planned: LineContent[] = [
  ...running,
  exampleOf("launch-started"),
  exampleOf("launch-ended"),
  exampleOf("changed"),
  { ...exampleOf("judged"), passed: true, errors: [] },
  { ...exampleOf("accepted"), result },
];
const page = (all: readonly LineContent[], more: object = {}) => {
  const lines = all.map((one, index) => ({ n: index + 1, at: AT, ...one }));
  const work = { id: "w", lines, works: false, locked: true, defect: null, words: "", ...more };
  return dashboardOf(work, AT);
};

test("CG-95 CG-CB a text from elsewhere stays a text: the page holds no tag of an agent", () => {
  const said = page(planned);
  assert.match(said, /<title>stopped: &lt;script>a\(\)&lt;\/script><\/title>/);
  assert.match(said, /<li>N1\. The total[^<]*<ul><li>K1 not answered, by the test &lt;img onerror=b\(\)>/);
  assert.doesNotMatch(said, /<script|<img/);
});

test("CG-95 FM-09 the last words and a defect stay on the screen: the page says to type status", () => {
  const paused: LineContent = { ...exampleOf("paused"), reason: "right-missing", text: "a right" };
  const words = page([...running, paused], { words: "SECRET" });
  const defect = page(running, { defect: "SECRET" });
  for (const said of [words, defect]) {
    assert.doesNotMatch(said, /SECRET/);
    assert.match(said, /`runizer status` says more/);
  }
  assert.doesNotMatch(page(running), /says more/);
});
