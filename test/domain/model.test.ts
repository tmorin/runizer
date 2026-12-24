import assert from "node:assert/strict";
import { test } from "node:test";
import { type Activity, modelFor } from "../../src/domain/index.ts";

test("CG-30 CG-31 the size and the effort: what the activity needs, brought down to what the profile gives", () => {
  const given = (activity: Activity) =>
    (["LOW", "MEDIUM", "HIGH"] as const).map((profile) => {
      const { size_wanted, size, effort } = modelFor(activity, profile);
      return `${size_wanted} ${size} ${effort}`;
    });
  for (const activity of ["findings", "roadmap", "review-analysis", "review-roadmap"] as const)
    assert.deepEqual(given(activity), ["large medium high", "large large high", "large large high"]);
  for (const activity of ["needs", "light-work", "verification"] as const)
    assert.deepEqual(given(activity), [
      "medium medium medium",
      "medium medium medium",
      "medium large medium",
    ]);
});
