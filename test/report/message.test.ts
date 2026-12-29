// Which lines the human is told of (CG-6A), in memory.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { LineContent } from "../../src/domain/index.ts";
import { messageOf } from "../../src/report/index.ts";
import { exampleOf } from "../tools/lines.ts";
import { lineAt } from "../tools/player.ts";

const told = (...after: LineContent[]) =>
  messageOf(
    [exampleOf("created"), ...after].map((one, at) => lineAt(at + 1, one)),
    "/work",
    after.at(-1)?.kind === "resumed" ? "ended" : undefined,
  )?.reason ?? null;

test("CG-6A a harness wait is told once, and no pause nor close of the human", () => {
  const paused = exampleOf("paused");
  const away: LineContent = { ...paused, reason: "harness-unavailable" };
  assert.equal(told(paused), null);
  assert.equal(told(away), "paused");
  assert.equal(told(away, exampleOf("resumed"), away), null);
  const answered: LineContent = { ...exampleOf("launch-ended"), ended: "answered" };
  const launched = [exampleOf("state"), exampleOf("launch-started"), answered];
  assert.equal(told(away, exampleOf("resumed"), ...launched, away), "paused");
  assert.equal(told({ ...exampleOf("resumed"), close: "typed" }), null);
  assert.equal(messageOf([lineAt(1, exampleOf("created"))], "/work", "defect")?.reason, "defect");
});
