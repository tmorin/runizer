import assert from "node:assert/strict";
import { test } from "node:test";
import { type Activity, modelFor } from "../../src/domain/index.ts";

test("CG-30 CG-31 the size: what the activity needs, the medium one at most in LOW; the effort follows it", () => {
  const given = (activity: Activity) =>
    (["LOW", "HIGH"] as const).map((profile) => Object.values(modelFor(activity, profile)).join(" "));
  for (const activity of ["findings", "roadmap", "review-analysis", "review-roadmap"] as const)
    assert.deepEqual(given(activity), ["large medium high", "large large medium"]);
  for (const activity of [
    "needs",
    "design",
    "review-plan",
    "verification",
    "observation",
    "review-observation",
    "review-request",
  ] as const)
    assert.deepEqual(given(activity), ["medium medium high", "medium medium high"]);
});
