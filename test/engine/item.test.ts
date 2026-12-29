// When the item of the test command, written by us and not committed, passes for ours (KN-27, CG-24).
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { TEST_ITEM } from "../../src/domain/index.ts";
import { itemOfWork, setUpChanged } from "../../src/engine/compare.ts";
import type { Journal } from "../../src/journal/index.ts";
import { played } from "../tools/player.ts";
import { command, PASSED } from "../tools/search.ts";

test("KN-27 CG-24 written by us, the item is let in only once the work has ended well, its commit to make", (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-item-"));
  t.after(() => rmSync(top, { recursive: true }));
  const { lines } = played({ untold: true }, { result: command() }, { result: PASSED });
  const done = lines.findIndex((one) => one.kind === "state" && one.to === "given-up");
  const ending = { kind: "state", of: "run", from: "running", to: "done" } as (typeof lines)[number];
  const changed = (until: readonly (typeof lines)[number][]) => {
    const kept = join(top, ".runizer/waves/x");
    const journal = {
      read: () => ({ lines: until }),
      clean: (text: string) => text,
      kept,
    } as unknown as Journal;
    mkdirSync(dirname(join(top, TEST_ITEM)), { recursive: true });
    writeFileSync(join(top, TEST_ITEM), "");
    writeFileSync(join(top, TEST_ITEM), itemOfWork({ top, journal })?.text ?? "");
    return setUpChanged({ top, journal, set_up: new Map() } as unknown as Parameters<typeof setUpChanged>[0]);
  };
  const tried = lines.slice(0, done);
  assert.deepEqual(changed(tried), [TEST_ITEM]);
  assert.deepEqual(changed([...tried, ending]), []);
});
