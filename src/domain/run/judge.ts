// The result of a launch, judged by the script on its form and on its links (CG-13): it believes nothing else.
import type { Activity } from "../line.ts";
import { type Result, readOuter } from "../result.ts";
import { readWork, type Work } from "./code.ts";
import { type Needs, readNeeds } from "./needs.ts";
import { readVerdict, type Verdict } from "./verdict.ts";

/** What each activity returns, once read. */
export interface Returned {
  readonly needs?: Needs;
  readonly work?: Work;
  readonly verdict?: Verdict;
}

export type Judged =
  | { readonly errors: string[] }
  /** Handed back, or a question to the human: an answer, but not the one awaited. */
  | { readonly result: Result; readonly instead: string }
  | { readonly result: Result; readonly returned: Returned };

/** `before`: the results accepted before this one, which it must agree with. */
export function judge(activity: Activity, value: unknown, before: Returned): Judged {
  const result = readOuter(OUTCOMES[activity], value);
  if ("errors" in result) return result;
  if (result.outcome === "handed-back") {
    if (result.reason === "") return { errors: ["reason: empty; it says why the work is handed back"] };
    return { result, instead: `handed back: ${result.reason}` };
  }
  if (result.question)
    return { result, instead: `a question to the human: ${JSON.stringify(result.question)}` };
  switch (activity) {
    case "needs": {
      const needs = readNeeds(result);
      return "errors" in needs ? needs : { result, returned: { needs } };
    }
    case "light-work": {
      if (!before.needs) throw new Error("a light work without the needs");
      const work = readWork(result, before.needs);
      return "errors" in work ? work : { result, returned: { work } };
    }
    case "verification": {
      if (!before.needs) throw new Error("a verification without the needs");
      const verdict = readVerdict(result, before.needs);
      return "errors" in verdict ? verdict : { result, returned: { verdict } };
    }
  }
}

const OUTCOMES: Record<Activity, readonly Result["outcome"][]> = {
  needs: ["done", "handed-back"],
  "light-work": ["done", "handed-back"],
  verification: ["pass", "rework"],
};
