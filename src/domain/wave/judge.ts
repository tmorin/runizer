// The result of any launch, judged by the script (CG-13), and those accepted so far.
import { z } from "zod";
import { isAgainst } from "../form.ts";
import { type Activity, ANALYSIS, ofWave, STEPS, type WaveActivity } from "../line.ts";
import type { Instead, Result } from "../result.ts";
import { judgeRun, type Returned } from "../run/judge.ts";
import { closedAtOnce } from "../run/verdict.ts";
import { everyOne, type Statements } from "../statements.ts";
import { type Quoted, refusedBy } from "./chain.ts";
import { judgeStep, type Step } from "./steps.ts";

/** What each activity returned, once read: the three of a run, those of a wave. */
export type Results = Returned & { readonly [A in WaveActivity]?: Step<A> } & {
  /** In a rework: what the round before had given, for what is done again. */
  readonly earlier?: Results;
  /** The names of all the results that a rework has put aside, whatever the round. */
  readonly used?: readonly string[];
};

export type Judged =
  { readonly errors: string[] } | Instead | { readonly result: Result; readonly returned: Results };

/** `before`: the results accepted before this one, which it must agree with. */
export function judge(activity: Activity, value: unknown, before: Results, seen: Quoted): Judged {
  const judged = readAgain(activity, value, before);
  if (!ofWave(activity) || !("returned" in judged)) return judged;
  const step = judged.returned[activity];
  const F = step?.statements.F ?? [];
  const found = before.earlier?.[activity]?.statements.F ?? [];
  const errors = [
    ...(activity === "review-analysis" ? notPlaced(F, before) : []),
    ...(step ? refusedBy(activity, step, before, seen) : []),
    ...forgotten(F, found),
    ...closedAtOnce(F, found),
  ];
  return errors.length > 0 ? { errors } : judged;
}

/** A result accepted before, read again: what it was compared with then may have changed since. */
export function readAgain(activity: Activity, value: unknown, before: Results): Judged {
  if (!ofWave(activity)) return judgeRun(activity, value, before);
  const judged = judgeStep(activity, value);
  return "returned" in judged ? { ...judged, returned: { [activity]: judged.returned } } : judged;
}

/** The number of the step that a finding is on: by its name, or by one of its statements, a rework having perhaps
 * taken it out. */
export function stepHolding(name: string | undefined, results: Results): number | null {
  const { earlier } = results;
  const index = ANALYSIS.findIndex(
    (step) =>
      step === name ||
      [results[step], earlier?.[step]].some((of) => everyOne(of?.statements).some((one) => one.id === name)),
  );
  return index < 0 ? null : index + 1;
}

/** Without it, the script does not know which step to do again. */
const notPlaced = (findings: Statements["F"], before: Results): string[] =>
  findings
    .filter((one) => isAgainst(one) && !stepHolding(one.on, before))
    .map((one) => `${one.id}: on: ${one.on ?? "missing"}; the name of a statement read, or of its step`);

/** From the second reading, each finding still open is answered, and a serious one stays so until it is closed (CG-42). */
const forgotten = (findings: Statements["F"], earlier: Statements["F"]): string[] =>
  earlier
    .filter((old) => old.status === "open")
    .flatMap((old) => {
      const now = findings.find((one) => one.id === old.id);
      if (!now) return [`${old.id}: a finding of the reading before; say if it is open or closed`];
      return isAgainst(old) && now.status === "open" && now.severity !== "serious"
        ? [
            `${old.id}: severity: it was serious, and is open; leave it serious, or close it and say what is left in a new finding`,
          ]
        : [];
    });

/** The names of the statements that a rework changed, added or took out: what a reader looks at first (CG-42). */
export function changedSinceRound(now: Results): string[] {
  const texts = (results: Results | undefined) =>
    new Map(
      STEPS.flatMap((step) =>
        everyOne(results?.[step]?.statements).map((one) => [one.id, JSON.stringify(one)]),
      ),
    );
  const before = texts(now.earlier);
  const after = texts(
    Object.fromEntries(STEPS.filter((step) => now.earlier?.[step]).map((step) => [step, now[step]])),
  );
  return [...new Set([...before.keys(), ...after.keys()])].filter((id) => before.get(id) !== after.get(id));
}

/** What a reading said, whatever it read: for the measures. */
export const readingOf = (result: unknown) =>
  z
    .object({
      outcome: z.string(),
      statements: z.array(z.object({ severity: z.string(), status: z.string().default("open") })),
    })
    .parse(result);
