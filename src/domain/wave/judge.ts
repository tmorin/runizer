// The result of any launch, judged by the script (CG-13), and those accepted so far.
import { type Activity, ofWave, type WaveActivity } from "../line.ts";
import type { Instead, Result } from "../result.ts";
import { judgeRun, type Returned } from "../run/judge.ts";
import { judgeStep, type Step } from "./steps.ts";

/** What each activity returned, once read: the three of a run, those of a wave. */
export type Results = Returned & { readonly [A in WaveActivity]?: Step<A> };

export type Judged =
  { readonly errors: string[] } | Instead | { readonly result: Result; readonly returned: Results };

/** `before`: the results accepted before this one, which it must agree with. */
export function judge(activity: Activity, value: unknown, before: Results): Judged {
  if (!ofWave(activity)) return judgeRun(activity, value, before);
  const judged = judgeStep(activity, value);
  return "returned" in judged ? { ...judged, returned: { [activity]: judged.returned } } : judged;
}
