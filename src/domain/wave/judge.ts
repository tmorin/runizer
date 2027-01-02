// The result of any launch, judged by the script (CG-13), and those accepted so far.

import { z } from "zod";
import { unnamed } from "../commands.ts";
import { type Rounds, wrongFindings, wrongNames } from "../document.ts";
import { againstHuman, cited, type Seen } from "../evidence.ts";
import { ownWays } from "../form.ts";
import { unnamedIn, wrongLearning } from "../learn.ts";
import { type Activity, isReader, ofPart, ofPhase, ofWave, type Part, type WaveActivity } from "../line.ts";
import type { Instead, Result } from "../result.ts";
import { refusedInPlan, unknownTests } from "../run/chain.ts";
import { wrongDirection } from "../run/direction.ts";
import { judgeRun, type Returned } from "../run/judge.ts";
import { everyOne, findingForm } from "../statements.ts";
import { namesUnstable } from "../tests.ts";
import type { Fault } from "./added.ts";
import { refusedBy } from "./chain.ts";
import { judgeStep, type Step } from "./steps.ts";

/** What each activity returned, once read: those of a run, those of a wave. `faults`: all that its closings said. */
export type Results = Returned & { readonly [A in WaveActivity]?: Step<A> } & Rounds<Results> & {
    readonly faults?: readonly Fault[];
  };

export type Judged =
  { readonly errors: string[] } | Instead | { readonly result: Result; readonly returned: Results };

/** `before`: the results accepted before this one, which it must agree with. */
export function judge(activity: Activity, value: unknown, before: Results, seen: Seen): Judged {
  const judged = readAgain(activity, value, before);
  if (!("returned" in judged)) return judged;
  const errors = disagrees(activity, judged.result.outcome, judged.returned, before, seen);
  const { [activity as Part]: part, work, design } = judged.returned;
  const against = againstHuman((part ?? work)?.statements.D ?? [], design?.fields.items_false ?? [], seen, [
    before.within?.line.id,
    before.within?.part?.of,
  ]);
  if (errors.length + against.errors.length > 0) return { errors: [...errors, ...against.errors] };
  return against.instead ? { result: judged.result, instead: against.instead } : judged;
}

/** What is wrong once compared with the results before it: all at once, as it is asked once more only (CG-15). */
function disagrees(
  activity: Activity,
  outcome: Result["outcome"],
  returned: Results,
  before: Results,
  seen: Seen,
): string[] {
  if ((activity === "retrospective" || activity === "knowledge") && returned.retrospective)
    return seen.learn?.strict ? wrongLearning(returned.retrospective.fields, seen.learn.world) : [];
  if (isReader(activity))
    return [
      ...(activity === "review-knowledge" && returned["review-knowledge"]
        ? unnamedIn(before.retrospective?.fields.operations ?? [], returned["review-knowledge"])
        : []),
      ...unnamed(outcome, readBy(activity, before), returned[activity]),
      ...wrongFindings(activity, returned[activity]?.statements.F ?? [], before),
      ...(ofWave(activity) ? refusedBy(activity, returned, before, seen) : []),
    ];
  if (activity === "diagnosis" && returned.diagnosis)
    return wrongDirection(returned.diagnosis.fields, before);
  if (activity === "light-work")
    return [
      ...wrongNames(activity, everyOne(returned.work?.statements), before, cited(seen)),
      ...unknownTests(returned.work?.fields.partial, before, seen),
    ];
  const mine = ofPart(activity) && returned[activity];
  if (!mine) return [];
  const { C, K, T } = mine.statements;
  return [
    ...wrongNames(activity, everyOne(mine.statements), before, cited(seen)),
    ...(activity === "task" ? unknownTests(returned.task?.fields.partial, before, seen) : []),
    ...namesUnstable([...C, ...K, ...ownWays(T)], seen.known),
    ...(ofWave(activity) ? refusedBy(activity, returned, before, seen) : []),
    ...(ofPhase(activity) ? refusedInPlan(activity, returned, before, seen) : []),
  ];
}

/** The checks and the criteria that this reader reads before any of their commands is run. */
function readBy(reader: Activity, { needs, planning, objective }: Results) {
  if (reader === "review-analysis") return objective?.statements.C ?? [];
  if (reader !== "review-plan") return [];
  return [...(needs?.statements.K ?? []), ...ownWays(planning?.statements.T ?? [])];
}

/** A result accepted before, read again: what it was compared with then may have changed since. */
export function readAgain(activity: Activity, value: unknown, before: Results): Judged {
  if (!ofWave(activity)) return judgeRun(activity, value, before);
  const judged = judgeStep(activity, value);
  return "returned" in judged ? { ...judged, returned: { [activity]: judged.returned } } : judged;
}

/** What a reading said, whatever it read. */
export const readingOf = (result: unknown) =>
  z.object({ outcome: z.string(), statements: z.array(findingForm) }).parse(result);
