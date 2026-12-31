// What the page says of the knowledge of a work, in memory.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Results } from "../../src/domain/index.ts";
import { knowledgeSaid } from "../../src/report/page.ts";

test("RN-60 an item that the design said false, and that nobody answered, is named on the page", () => {
  const results = {
    design: { fields: { items_false: ["domain/kept", "domain/forgotten"] } },
    retrospective: { fields: { operations: [], still_true: ["domain/kept"] } },
  } as unknown as Results;
  const said = knowledgeSaid([], { learnt: null }, results).join("\n");
  assert.match(said, /domain\/forgotten/);
  assert.doesNotMatch(said, /domain\/kept/);
});
