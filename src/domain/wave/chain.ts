// What the script sees by itself in a step of a wave, before a reader is paid (spec-02, sections 3 and 4; CG-C1).
import { withoutAnswer } from "../around.ts";
import { cited, type Seen, withoutEvidence } from "../evidence.ts";
import { isAgainst } from "../form.ts";
import type { WaveActivity } from "../line.ts";
import { wrongAnswers } from "../run/verdict.ts";
import { leadsTo, type Named, NO_DEMAND, nobodyAsked } from "../statements.ts";
import { byReading } from "./closing.ts";
import type { Results } from "./judge.ts";
import type { Step } from "./steps.ts";

const REFUSED: {
  readonly [A in WaveActivity]?: (mine: Step<A>, before: Results, seen: Seen) => string[];
} = {
  findings: ({ statements: { N, E } }, _, seen) => [
    ...none(N, NO_DEMAND),
    ...withoutEvidence({ N, E }, seen),
  ],
  cause: ({ statements: { U, E } }, _, seen) => [
    ...none(U, "no cause (U)"),
    ...withoutEvidence({ N: [], E }, seen),
  ],
  objective: ({ statements: { C, X, D, E }, fields }, { findings, cause }, seen) => {
    const N = findings?.statements.N ?? [];
    const facts = [...(findings?.statements.E ?? []), ...(cause?.statements.E ?? []), ...E];
    return [
      ...none(C, "no criterion (C): nothing would say that it is reached"),
      ...C.filter((one) => !leadsTo(one, [...N, ...D, ...cited(seen)], C)).map((one) => nobodyAsked(one)),
      ...N.filter((one) => ![...C, ...X].some((other) => leadsTo(other, [one], [...C, ...D]))).map(
        (one) => `${one.id}: no criterion nor exclusion answers this demand`,
      ),
      ...withoutEvidence({ N: [], E }, seen),
      ...withoutAnswer(
        fields.around,
        [...C, ...facts, ...X],
        "a criterion (C), a fact (E) or an exclusion (X)",
      ),
    ];
  },
  solution: ({ statements: { O, D } }) => [
    ...(O.length < 2 ? ["two options (O) at least, to do nothing being one"] : []),
    ...none(D, "no choice (D): why this option was chosen is not said"),
  ],
  roadmap: ({ statements: { r, I } }, { objective }) => [
    ...none(r, "no run (r)"),
    ...(objective?.statements.C ?? [])
      .filter(({ id }) => !r.some((one) => one.from.includes(id)))
      .map(({ id }) => `${id}: no run makes this criterion true`),
    ...r.flatMap((one, place) => [
      ...one.after
        .filter(({ run }) => !r.slice(0, place).some(({ id }) => id === run))
        .map(({ run }) => `${one.id}: after: ${run} is not a run listed before it`),
      ...one.from
        .filter((name) => !name.startsWith("C"))
        .map(
          (name) => `${one.id}: from: ${name}; a run names the criteria that it makes true, and nothing else`,
        ),
      ...((one.run_form === "full") === (one.not_light.trim() === "")
        ? [`${one.id}: not_light: why it is full, or an empty text if it is light`]
        : []),
      ...(one.run_form === "light" && one.sensitive ? [`${one.id}: run_form: a sensitive run is full`] : []),
      ...(one.run_form === "light" && I.some(({ from }) => from.includes(one.id))
        ? [`${one.id}: run_form: a run that ends with what cannot be undone is full`]
        : []),
    ]),
    ...I.filter(({ from }) => from.length !== 1 || !r.some(({ id }) => id === from[0])).map(
      ({ id }) => `${id}: from: names the run (r) that ends with it, and nothing else`,
    ),
  ],
  observation: ({ fields: { answers } }, { objective }, { textOf }) => {
    const asked = byReading(objective?.statements.C ?? []).map((one) => one.id);
    return [
      ...wrongAnswers(answers, asked, "a criterion seen by reading"),
      // What is said to be there can be opened by the human (CG-CA).
      ...answers
        .filter(({ answer, place }) => answer === "yes" && !isThere(place, textOf))
        .map(
          ({ check, place }) =>
            `fields.answers: ${check}: place: starts with a file of the project; found: ${place}`,
        ),
    ];
  },
  "review-observation": ({ statements: { F }, fields: { run_at_fault } }, { objective }, { closing }) => {
    const names = [...byReading(objective?.statements.C ?? []).map((one) => one.id), "to_try"];
    const against = F.filter(isAgainst);
    // The observation is made again first.
    if (against.length > 0)
      return against
        .filter((one) => !names.includes(one.on ?? ""))
        .map((one) => `${one.id}: on: ${one.on ?? "missing"}; one of: ${names.join(", ")}`);
    const { failures = [], done = [] } = closing ?? {};
    const named = run_at_fault.flatMap((one) => one.breaks);
    return [
      ...failures
        .filter((one) => !named.includes(one))
        .map(
          (one) =>
            `fields.run_at_fault: ${one} is false: in the \`breaks\` of the finished run that caused it, or of \`null\``,
        ),
      ...named
        .filter((one) => !failures.includes(one))
        .map(
          (one) =>
            `fields.run_at_fault: breaks: ${one} is not false; those are: ${failures.join(", ") || "none"}`,
        ),
      ...run_at_fault
        .filter(({ run }) => run !== null && !done.includes(run))
        .map(
          ({ run }) =>
            `fields.run_at_fault: run: ${run} is not a finished run; those are: ${done.join(", ")}`,
        ),
    ];
  },
};
/** `<file>`, `<file>:<line>` or `<file>:<line>-<line>`, with words after it, and perhaps between marks of code. */
function isThere(place: string, textOf: Seen["textOf"]): boolean {
  const bare = place.replace(/^`+/, "");
  const [, name = "", line = "1"] = /^([^:`]+)(?::(\d+))?/.exec(bare) ?? [];
  const text = textOf(name.trim()) ?? textOf(name.split(/[\s,]/)[0] ?? "");
  return text !== undefined && Number(line) <= text.split("\n").length;
}

export function refusedBy<A extends WaveActivity>(
  activity: A,
  { [activity]: step }: { readonly [B in WaveActivity]?: Step<B> },
  before: Results,
  seen: Seen,
): string[] {
  const refused = REFUSED[activity];
  return refused && step ? refused(step, before, seen) : [];
}

const none = (all: readonly Named[], said: string): string[] => (all.length === 0 ? [said] : []);
