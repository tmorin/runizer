// When a run, or the steps of a wave, do not pass: the direction that a fresh agent gives, and where the work may go
// on (spec-01, section 7).
import { z } from "zod";
import type { Rounds } from "../document.ts";
import { isAgainst } from "../form.ts";
import { type LineContent, type LineOf, ofPhase, PLAN, STEPS } from "../line.ts";
import { type Common, type LoopAction, stopped, write } from "../loop.ts";
import { type Statements, text } from "../statements.ts";
import type { Returned } from "./judge.ts";
import type { Run } from "./state.ts";
import { touched } from "./tasks.ts";

const OF_RUN = [...PLAN, "code", "verification"] as const;
const PLACES = [...STEPS, ...OF_RUN] as const;
type Where = (typeof PLACES)[number];

export const directionFields = z.strictObject({
  direction: z.enum(["retry", "replan", "ask"]),
  shown_by: text,
  learnt: text,
  goes_on_at: z.enum(PLACES).nullable(),
  different: text.nullable(),
  settled: z.array(z.strictObject({ finding: text, how: z.enum(["upheld", "closed"]), why: text })),
  check_wrong: z.strictObject({ check: text, what: text, right: text }).nullable(),
  question: z
    .strictObject({
      ask: text,
      options: z
        .array(z.strictObject({ option: text, follows: text }))
        .min(2)
        .max(4),
      advice: text,
    })
    .nullable(),
});
export type Direction = z.infer<typeof directionFields>;

export const directionOf = ({ result }: LineOf<"accepted">): Direction =>
  directionFields.parse(result["fields"]);

/** Why the work does not go on, and where it was. */
export interface Stuck {
  readonly phase: Where;
  /** In one word, then what the human would read if it were given up there. */
  readonly why: string;
  readonly reason: string;
}

/** What comes of the work of the run itself: another direction may settle it, and the next run may do better. */
const OWN = [
  ...["malformed", "no-result", "handed-back", "not-light", "task-failed", "not-verified"],
  ...["tests-not-green", "check-not-seen", "commit-refused"],
];
/** Anything else, the harness, a right, the project or the files of the human, would strike what follows too (CG-14, CG-24). */
export const isItsOwn = (why: string | null, { changed }: Pick<Run, "changed">): boolean =>
  OWN.includes(why ?? "") &&
  // All that it changed is known by name, and nothing of it was of the human.
  (!changed || (changed.yours.length === 0 && changed.files.length === changed.count));

/** A direction followed: what stopped the work, and where what it put back is kept. */
export interface Followed {
  readonly stuck: Stuck;
  readonly given: LineOf<"accepted">;
  readonly kept: string | null;
  /** When the needs are made again: what they were, for the reader to see what is asked no more (CG-52). */
  readonly needs: LineOf<"accepted"> | null;
}

/** How many directions a run may take, or the steps of a wave, whatever they are (CG-53). */
export const DIRECTIONS = 2;

type Stop = LineOf<"state">;
/** The work would stop here: a fresh agent looks for another way instead, unless nothing it says could be followed. */
export function orDiagnosed(
  state: Common & { readonly changed?: Run["changed"] },
  line: Stop,
  given: Direction | undefined,
  on: Pick<Stop, "to" | "step">,
): LoopAction {
  const { stuck, directions, created } = state;
  const own = isItsOwn(line.why, { changed: state.changed ?? null });
  // No diagnosis of a diagnosis: what stopped the work is what the human reads first (CG-56).
  if (stuck && !given && own)
    return write(stopped(state, stuck.why, `${stuck.reason}; and no direction was given: ${line.subject}`));
  if (stuck || !own || created.settings.test.length === 0 || directions.length >= DIRECTIONS)
    return write(line);
  return write({ ...line, ...on, phase: "diagnosis" });
}

/** The diagnosis has the question that only the human can answer: until 0.4, all stops there. */
export const askedBy = (state: Common, { question }: Direction): LineContent =>
  stopped(state, state.stuck?.why ?? "", `${state.stuck?.reason}. The diagnosis: ${question?.ask}`);

/** A check that was wrong is no matter of difficulty (CG-32). */
const isRetry = (given: LineOf<"accepted">): boolean => directionOf(given).direction === "retry";

/** A direction is followed: the loop is counted again (CG-54), and the first `retry` brings the large model. */
export function followed<S extends Common>(state: S, left: Pick<Followed, "kept" | "needs">): S | null {
  const { stuck, directions } = state;
  const { diagnosis: given, ...accepted } = state.accepted;
  if (!stuck || !given || state.launch) return null;
  return {
    ...{ ...state, accepted, readings: 0, stuck: null },
    ...{
      directions: [...directions, { stuck, given, ...left }],
      enlarged: isRetry(given) && !directions.some((one) => isRetry(one.given)),
    },
  };
}

/** Where the work may go on: at the latest where it stopped, and only where what comes before is accepted. */
function placesOf(run: Run, results: Returned): Where[] {
  const { stuck, accepted } = run;
  if (!stuck) return [];
  return upTo(OF_RUN, stuck).filter((one) => {
    if (one === "planning") return accepted.design !== undefined;
    // Without a new code, only a reading may say something else.
    if (one === "verification") return stuck.why === "not-verified";
    if (one !== "code") return true;
    // Too big for a light run: the same code would be so again. Nothing written: no file says what a task may touch.
    return stuck.phase === "code" ? stuck.why !== "not-light" : touched(run, results).length > 0;
  });
}

/** The places until the one where it stopped. */
export const upTo = (places: readonly Where[], { phase }: Stuck) =>
  places.slice(0, places.indexOf(phase) + 1);
export const stillOpen = (all: Statements["F"] = []) => all.filter((one) => one.status === "open");

/** What the diagnosis is told, and what its direction is compared with. */
export interface WhereStuck extends Stuck {
  readonly places: readonly Where[];
  /** One check corrected for a run: the second time, it would be made to pass (CG-55). Nothing to correct so in a wave. */
  readonly may_replan: boolean;
  readonly open: Statements["F"];
}
export function whereStuck(run: Run, results: Returned & Rounds<Returned>): WhereStuck | undefined {
  const { stuck } = run;
  if (!stuck) return undefined;
  const { verdict, earlier, found } = results;
  // Stopped in a rework, or in a repair: what asked for it is still open.
  const plan = results["review-plan"] ?? earlier?.["review-plan"];
  const task = results["read-task"] ?? earlier?.["read-task"];
  // Of a code put back since, it is for the next reader of the whole alone.
  const ofWhole = run.added.length > 0 || stuck.phase === "verification" ? found : undefined;
  const ofCode = (stuck.phase === "code" ? task?.statements.F : verdict?.findings) ?? ofWhole;
  return {
    ...stuck,
    places: placesOf(run, results),
    may_replan: run.directions.every(({ given }) => directionOf(given).direction !== "replan"),
    open: stillOpen(ofPhase(stuck.phase) ? plan?.statements.F : ofCode),
  };
}

/** What is wrong in a direction, once compared with the work (CG-51). */
export function wrongDirection(given: Direction, { needs, stuck }: Returned): string[] {
  if (!stuck) throw new Error("a direction, and nothing is stuck");
  const { places, open, may_replan } = stuck;
  const checks = needs?.statements.K.map((one) => one.id) ?? [];
  const { direction, goes_on_at, different, settled, check_wrong, question } = given;
  const only = (name: string, value: unknown, of: Direction["direction"]) =>
    (direction === of) === (value !== null)
      ? []
      : [`fields.${name}: ${direction === of ? "needed by" : "null, unless the direction is"} \`${of}\``];
  const against = open.filter(isAgainst);
  return [
    ...only("goes_on_at", goes_on_at, "retry"),
    ...only("different", different, "retry"),
    ...only("check_wrong", check_wrong, "replan"),
    ...only("question", question, "ask"),
    ...(goes_on_at !== null && !places.includes(goes_on_at)
      ? [`fields.goes_on_at: ${goes_on_at}: one of ${places.join(", ")}`]
      : []),
    ...(check_wrong && !may_replan
      ? ["fields.direction: `replan` is not allowed: once for a run, never in the steps of a wave"]
      : []),
    ...(check_wrong && !checks.includes(check_wrong.check)
      ? [`fields.check_wrong: ${check_wrong.check}: not a check of this run`]
      : []),
    ...settled
      .filter(({ finding }) => !open.some((one) => one.id === finding))
      .map(({ finding }) => `fields.settled: ${finding}: not a finding still open`),
    ...against
      .filter(({ id }) => settled.filter((one) => one.finding === id).length !== 1)
      .map(({ id }) => `fields.settled: ${id}: serious, and to be upheld or closed, once`),
    // The same reading of the same work would say the same.
    ...(goes_on_at === "verification" && settled.some((one) => one.how === "upheld")
      ? ["fields.goes_on_at: verification: a finding upheld asks for other work"]
      : []),
  ];
}
