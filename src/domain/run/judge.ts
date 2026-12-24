// The result of a launch, judged by the script on its form and on its links (CG-13): it believes nothing else.
import type { RunActivity } from "../line.ts";
import { type Instead, type Result, readAnswer } from "../result.ts";
import { readWork, type Work } from "./code.ts";
import { type Needs, readNeeds } from "./needs.ts";
import { readVerdict, type Verdict } from "./verdict.ts";

/** What each activity returns, once read. */
export interface Returned {
  readonly needs?: Needs;
  readonly work?: Work;
  readonly verdict?: Verdict;
}

export type RunJudged =
  { readonly errors: string[] } | Instead | { readonly result: Result; readonly returned: Returned };

/** `before`: the results accepted before this one, which it must agree with. */
export function judgeRun(activity: RunActivity, value: unknown, before: Returned): RunJudged {
  const answer = readAnswer(OUTCOMES[activity], value);
  if ("errors" in answer || "instead" in answer) return answer;
  const { result } = answer;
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

const OUTCOMES: Record<RunActivity, readonly Result["outcome"][]> = {
  needs: ["done", "handed-back"],
  "light-work": ["done", "handed-back"],
  verification: ["pass", "rework"],
};
