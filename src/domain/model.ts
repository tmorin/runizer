// The model and the effort of a launch: from the activity and the profile, never from an agent (CG-30).
import type { Activity, SettingsRead } from "./line.ts";

export const SIZES = ["small", "medium", "large"] as const;
export type Size = (typeof SIZES)[number];
export const EFFORTS = ["medium", "high"] as const;
export type Effort = (typeof EFFORTS)[number];
export type Profile = SettingsRead["profile"];

/** What each profile gives for each size that is needed (spec-01, section 6). */
const GIVEN: Record<Profile, Record<Size, Size>> = {
  LOW: { small: "small", medium: "medium", large: "medium" },
  MEDIUM: { small: "small", medium: "medium", large: "large" },
  HIGH: { small: "small", medium: "large", large: "large" },
};

const OF_A_LIGHT_RUN: readonly Activity[] = ["needs", "light-work", "verification"];

export function modelFor(activity: Activity, profile: Profile) {
  const light = OF_A_LIGHT_RUN.includes(activity);
  const size_wanted: Size = light ? "medium" : "large";
  const effort: Effort = light ? "medium" : "high";
  return { size_wanted, size: GIVEN[profile][size_wanted], effort };
}
