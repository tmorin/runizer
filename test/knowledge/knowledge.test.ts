import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { TEST_ITEM } from "../../src/domain/index.ts";
import { rememberedTest, testItem } from "../../src/knowledge/index.ts";

for (const [what, put] of [
  ["a folder", (path: string) => mkdirSync(path)],
  ["a link that leads out", (path: string) => symlinkSync("/etc/hostname", path)],
  [
    "a file in the place of its folder",
    (path: string) => {
      rmSync(dirname(path), { recursive: true });
      writeFileSync(dirname(path), "");
    },
  ],
] as const)
  test(`KN-27 ${what} at the place of the item: nothing is read nor written, and nothing crashes`, (t) => {
    const top = mkdtempSync(join(tmpdir(), "runizer-knowledge-"));
    t.after(() => rmSync(top, { recursive: true }));
    mkdirSync(dirname(join(top, TEST_ITEM)), { recursive: true });
    put(join(top, TEST_ITEM));
    assert.deepEqual(rememberedTest(top), { test: [] });
    assert.equal(testItem(top, { test: [] }, "x", "2026-12-29T00:00:00.000Z"), null);
  });

test("KN-27 what makes a copy ready is a source of the item too, and nobody says that it is harmless", (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-knowledge-"));
  t.after(() => rmSync(top, { recursive: true }));
  const prepare = { run: "npm ci", in: "." };
  const { text = "" } = testItem(top, { test: [], prepare }, "x", "2026-12-29T00:00:00.000Z") ?? {};
  assert.match(
    text,
    /sources:\n {2}- resource: command:npm ci\n {4}x-runizer-in: \.\n(?! {4}x-runizer-harmless)/,
  );
});
