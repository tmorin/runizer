// What a run of a wave receives of it (WV-42), and what it owes to it (RN-10, CG-C1).
import type { Around } from "../around.ts";
import type { Command } from "../commands.ts";
import { leadsTo, type Named, type Statement, type Statements } from "../statements.ts";
import { nameOf, seenByTest } from "../tests.ts";
import type { Needs } from "./needs.ts";
import type { Deed } from "./state.ts";

export interface Within {
  /** Its line of the roadmap. */
  readonly line: Statement<"r">;
  /** What it ends with that cannot be undone, as the human has allowed it (WV-44). */
  readonly actions: readonly Statement<"I">[];
  /** The criteria that it promises. */
  readonly promised: readonly Statement<"C">[];
  /** Those whose test a later run owes, that promises them too, or another part of the same run. */
  readonly later: readonly string[];
  /** The criteria seen by a command that this run, or those done before it, must have met (CG-A2). */
  readonly due: readonly Command[];
  /** Of a run added: the checks of the finished runs, named from outside, that its own may restore (WV-66). */
  readonly restores?: readonly Statement<"K">[];
  /** Of a part of a run that was cut: that run, its other parts, and what the reader of the cut noted (RN-83). */
  readonly part?:
    | {
        readonly of: string;
        /** `tests`: those that its checks are seen by. */
        readonly others: readonly {
          readonly id: string;
          readonly text: string;
          readonly tests: readonly string[];
        }[];
        readonly noted: readonly string[];
      }
    | undefined;
  /** All that the steps of the wave wrote: the names go on after them (FM-08). */
  readonly given: Pick<Statements, "N" | "E" | "U" | "C" | "X" | "O" | "D">;
  /** The names that a rework of the wave took out: given to nothing else (CG-08). */
  readonly put_aside: readonly string[];
  readonly around: Around;
  /** The runs done before it, in order. */
  readonly before: readonly Before[];
  /** Those given up, and why: what they left is not there any more, but for what they did that cannot be undone. */
  readonly given_up: readonly {
    readonly run: string;
    readonly why: string;
    readonly deeds: readonly Deed[];
  }[];
}
export interface Before {
  readonly run: string;
  readonly did: string;
  /** What it began that cannot be undone, whatever its plan became. */
  readonly deeds: readonly Deed[];
  readonly choices: Statements["D"];
  /** What its readers noted, and that refused nothing. */
  readonly open: Statements["F"];
  /** Of its retrospective, for the runs after it: what knowledge does not hold (KN-26). */
  readonly advice: readonly string[];
  readonly proofs: readonly { readonly test: string; readonly proves: readonly string[] }[];
}

export const namesOf = ({ given, line, restores = [] }: Within): Named[] => [
  line,
  ...restores,
  ...Object.values(given).flat(),
];

/** What its requirements and its checks may come from: its own line only if it promises nothing, or is added (CG-C1). */
export const askedOf = ({ line, promised, restores, given: { N, D } }: Within): Named[] => [
  ...(promised.length > 0 ? promised : [line]),
  ...(restores ? [line, ...restores] : []),
  ...N,
  ...D,
];

/** The tests of a run done, each with its check, and the criteria that it comes from. */
export const proofsOf = (run: string, needs: Needs, C: Statements["C"]) =>
  seenByTest(needs.statements.K).map(({ id, test }) => ({
    test,
    proves: [
      `${id} of ${run}`,
      ...C.filter((one) => serving(needs, one).some((check) => check.id === id)).map((one) => one.id),
    ],
  }));

/** The checks of a run that come from this criterion, straight or through its requirements. */
export const serving = ({ statements: { FR, NFR, K } }: Pick<Needs, "statements">, criterion: Named) =>
  K.filter((one) => leadsTo(one, [criterion], [...FR, ...NFR, ...K]));

/** What its needs do not hold of what the wave asks of it. */
export function notAsPromised({ line, promised, later }: Within, needs: Needs): string[] {
  const { N, U } = needs.statements;
  const { fields } = needs;
  const serves = (criterion: Named) => serving(needs, criterion);
  return [
    ...[...N, ...U].map(
      ({ id }) => `${id}: the demands and the causes are those of the wave: cite them by their names`,
    ),
    ...promised
      .filter((one) => serves(one).length === 0)
      .map(({ id }) => `${id}: this run promises this criterion, and no check comes from it`),
    // The closing looks for this very test.
    ...seenByTest(promised.filter(({ id }) => !later.includes(id)))
      .filter(({ id, name }) => {
        const mine = serves({ id, from: [] });
        return mine.length > 0 && !mine.some(({ see }) => "test" in see && nameOf(see.test) === name);
      })
      .map(
        ({ id, test }) =>
          `${id}: it is seen by the test "${test}": one check that comes from it has this very test`,
      ),
    ...(fields.around.length > 0
      ? ["fields.around: the wave has already answered it: leave this key out"]
      : []),
    // A run may say that it is not light after all, never the contrary (WV-32).
    ...(line.run_form === "full" && fields.run_form === "light"
      ? [`fields.run_form: the roadmap says full: ${line.not_light}`]
      : []),
  ];
}
