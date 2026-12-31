// The result of a launch, judged by the script on its form and on its links (CG-13): it believes nothing else.
import { AUTHOR, REVIEW, type Read, readAs } from "../form.ts";
import { LEARN_FORMS } from "../learn.ts";
import type { RunActivity } from "../line.ts";
import { type Instead, type Result, readAnswer } from "../result.ts";
import type { Statements } from "../statements.ts";
import { readWork, type Work } from "./code.ts";
import type { WhereStuck } from "./direction.ts";
import { type Needs, readNeeds } from "./needs.ts";
import { ofPlan, PLAN_FORMS, type PlanActivity, type Planned } from "./plan.ts";
import { readVerdict, type Verdict } from "./verdict.ts";
import type { Within } from "./within.ts";

/** What each activity returns, once read. */
export type Returned = { readonly [A in PlanActivity]?: Planned<A> } & {
  readonly [A in keyof typeof LEARN_FORMS]?: Read<(typeof LEARN_FORMS)[A]>;
} & {
  readonly needs?: Needs;
  readonly work?: Work;
  readonly verdict?: Verdict;
  /** Of the run that its diagnosis asks for (CG-52). */
  readonly "review-request"?: Read<typeof REVIEW>;
  /** What each task that has passed returned, by its name. */
  readonly tasks?: Readonly<Record<string, Planned<"task">>>;
  /** What the reading of the whole before this one said (CG-42). */
  readonly found?: Statements["F"];
  /** Not returned either: where the run is stuck, for the diagnosis. */
  readonly stuck?: WhereStuck;
  /** Of a run of a wave only: not returned, but received. */
  readonly within?: Within;
};

export type RunJudged =
  { readonly errors: string[] } | Instead | { readonly result: Result; readonly returned: Returned };

/** `before`: the results accepted before this one, which it must agree with. */
export function judgeRun(activity: RunActivity, value: unknown, before: Returned): RunJudged {
  if (ofPlan(activity)) {
    const judged = readAs(PLAN_FORMS[activity], value);
    return "returned" in judged ? { ...judged, returned: { [activity]: judged.returned } } : judged;
  }
  if (activity === "retrospective" || activity === "knowledge" || activity === "review-knowledge") {
    // The knowledge of a closing is read and used as a retrospective is.
    const name = activity === "knowledge" ? "retrospective" : activity;
    const judged = readAs(LEARN_FORMS[name], value);
    return "returned" in judged ? { ...judged, returned: { [name]: judged.returned } } : judged;
  }
  const answer = readAnswer(OUTCOMES[activity], value);
  if ("errors" in answer || "instead" in answer) return answer;
  const { result } = answer;
  switch (activity) {
    case "needs": {
      const needs = readNeeds(result);
      return "errors" in needs ? needs : { result, returned: { needs } };
    }
    case "light-work": {
      const work = readWork(result);
      return "errors" in work ? work : { result, returned: { work } };
    }
    case "verification": {
      if (!before.needs) throw new Error("a verification without the needs");
      const verdict = readVerdict(result, before.needs, before.found);
      return "errors" in verdict ? verdict : { result, returned: { verdict } };
    }
  }
}

const OUTCOMES: Record<
  Exclude<RunActivity, PlanActivity | keyof typeof LEARN_FORMS | "knowledge">,
  readonly Result["outcome"][]
> = {
  needs: AUTHOR,
  "light-work": AUTHOR,
  verification: REVIEW.outcomes,
};
