// The model and the effort of a launch: from the activity and the profile, never from an agent (CG-30).
import { type Activity, ofWave, type SettingsRead } from "./line.ts";
import type { WorkKind } from "./statements.ts";

export const SIZES = ["small", "medium", "large"] as const;
export type Size = (typeof SIZES)[number];
export const EFFORTS = ["medium", "high"] as const;
export type Effort = (typeof EFFORTS)[number];
export type Profile = SettingsRead["profile"];

/** Another agent reads it as soon as it is done; the others are read with the whole (RN-43, S-171). */
export const isReadAlone = (work: WorkKind): boolean => work === "sensitive";
/** It asks for a large model (CG-30). */
export const isDelicate = (work: WorkKind | undefined): boolean => work === "hard" || work === "sensitive";

/** `enlarged`: after the first `retry`, whatever the profile (CG-32). */
export function modelFor(activity: Activity, profile: Profile, work?: WorkKind, enlarged = false) {
  const size_wanted = enlarged ? "large" : wanted(activity, work);
  const size: Size = !enlarged && profile === "LOW" && size_wanted === "large" ? "medium" : size_wanted;
  // A high effort makes a smaller model better for little, and a large one hardly better (S-164).
  const effort: Effort = size === "large" ? "medium" : "high";
  return { size_wanted, size, effort };
}

/** The table of spec-01, section 6. */
function wanted(activity: Activity, work: WorkKind | undefined): Size {
  // The closing looks, and is read, as any reading.
  const step =
    ofWave(activity) && !["observation", "review-observation", "review-request"].includes(activity);
  if (step || activity === "diagnosis" || isDelicate(work)) return "large";
  return activity === "task" && work === "mechanical" ? "small" : "medium";
}
