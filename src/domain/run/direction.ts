// When a run, or the steps of a wave, do not pass: the direction that a fresh agent gives, and where the work may go
// on (spec-01, section 7).
import { z } from "zod";
import type { Rounds } from "../document.ts";
import { isAgainst } from "../form.ts";
import { type LineOf, ofPhase, PLACES, PLAN, type Place } from "../line.ts";
import { AGAINST, type Common, type LoopAction, stopped, write } from "../loop.ts";
import { asks, type Question } from "../question.ts";
import { type Statements, text } from "../statements.ts";
import { isShown, lastSeen, type Tested } from "../tests.ts";
import type { Returned } from "./judge.ts";
import type { Run } from "./state.ts";
import { touched } from "./tasks.ts";

const OF_RUN = [...PLAN, "code", "verification"] as const;

/** A finished run, the tests or the criteria that are false because of it, and what is wrong (WV-66). */
export const atFault = z.strictObject({ run: text, breaks: z.array(text), defect: text });

export const directionFields = z.strictObject({
  direction: z.enum(["retry", "replan", "ask"]),
  shown_by: text,
  learnt: text,
  goes_on_at: z.enum(PLACES).nullable(),
  different: text.nullable(),
  settled: z.array(z.strictObject({ finding: text, how: z.enum(["upheld", "closed"]), why: text })),
  check_wrong: z.strictObject({ check: text, what: text, right: text }).nullable(),
  /** One more run repairs them, while this one waits (WV-66). */
  run_at_fault: z.array(atFault).min(1).nullable(),
  question: z
    .strictObject({
      ask: text,
      options: z
        .array(z.strictObject({ option: text, follows: text, goes_on_at: z.enum(PLACES) }))
        .min(1)
        .max(3),
      advice: text,
    })
    .nullable(),
});
export type Direction = z.infer<typeof directionFields>;

export const directionOf = ({ result }: LineOf<"accepted">): Direction =>
  directionFields.parse(result["fields"]);

/** Why the work does not go on, and where it was. */
export interface Stuck {
  readonly phase: Place;
  /** In one word, then what the human would read if it were given up there. */
  readonly why: string;
  readonly reason: string;
}

/** The `why` of a run whose commit the project refused: its work is verified, and is not what the project takes (RN-72). */
export const COMMIT_REFUSED = "commit-refused";

/** A run done before this one broke a test: this one cannot repair it (CG-A9). */
export const BROKEN_BEFORE = "broken-before";
/** What it had made does not fit on what the run added has changed (WV-53). */
export const NO_LONGER_FITS = "no-longer-fits";
/** Another agent refused that a run be added (CG-55). */
export const REQUEST_REFUSED = "request-refused";

/** What a fresh agent may settle; for the rest, a right, the project or the files of the human, the human is asked at once. */
const FOR_DIAGNOSIS = [
  ...["malformed", "no-result", "handed-back", "not-light", "task-failed", "not-verified"],
  ...["tests-not-green", "check-not-seen", BROKEN_BEFORE],
];

/** A direction followed: what stopped the work, who gave it, and where what it put back is kept. */
export interface Followed {
  readonly stuck: Stuck;
  /** By a diagnosis, by the human if they were asked, or by both. */
  readonly given: LineOf<"accepted"> | null;
  readonly asked: Question | null;
  /** Where the work went on. */
  readonly to: Place;
  readonly kept: string | null;
  /** When the needs are made again: what they were, for the reader to see what is asked no more (CG-52). */
  readonly needs: LineOf<"accepted"> | null;
  /** It asked for a run, and its reader said no. */
  readonly refused?: true;
}

/** How many directions a run may take, or the steps of a wave, whatever they are, before the human is asked (CG-53). */
export const DIRECTIONS = 2;
/** An answer of the human gives them back (CG-54). */
export const mayBeGiven = ({ directions }: Common): boolean =>
  directions.slice(directions.findLastIndex((one) => one.asked) + 1).length < DIRECTIONS;

type Stop = LineOf<"state">;
/**
 * The work would stop here: a fresh agent looks for another way instead; then the human is asked. `places`: where it may go
 * on, the last one being the nearest.
 */
export function orAsked(
  state: Common & Tested & Pick<Partial<Run>, "within">,
  line: Stop,
  on: Pick<Stop, "to" | "step">,
  { phase, places }: { readonly phase: Place; readonly places: (stuck: Stuck) => readonly Place[] },
): LoopAction {
  // No agent has begun, and nothing is lost: once the tests can be believed, another start is all that is needed.
  if (!isShown(state)) return write(line);
  const reason = line.subject ?? "";
  if (!state.stuck && mayBeGiven(state) && FOR_DIAGNOSIS.includes(line.why))
    return write({ ...line, ...on, phase: "diagnosis" });
  const stuck = state.stuck ?? { phase, why: line.why, reason };
  // No diagnosis of a diagnosis: what stopped the work is what the human reads first (CG-56).
  const why = state.stuck ? `${stuck.reason}; and no direction was given: ${reason}` : reason;
  return howItGoesOn(state, stuck, why, places(stuck));
}

/** The question of the script, when no direction may be had (CG-61). */
export function howItGoesOn(
  state: Common & Pick<Partial<Run>, "within">,
  stuck: Stuck,
  why: string,
  places: readonly Place[],
): LoopAction {
  const place = places.at(-1);
  if (!place) throw new Error("the work is stuck, and may go on nowhere");
  if (stuck.why === AGAINST)
    return asks(state, {
      ...{ ...cameFrom(state, stuck), why, asks: "It goes against what you confirmed. Which one stands?" },
      options: [
        {
          ...{ id: "keep", option: "keep what you confirmed", goes_on_at: place },
          follows: "another way is chosen, that does not go against it",
        },
        {
          ...{ id: "change", option: "let this choice stand", goes_on_at: place },
          follows:
            "it is made so, in the same words, by the run that asks, or by them all if no run had begun; another choice against it is asked again. The item stays as it is until you change its file, or type `runizer remove` and its name, now or later",
        },
      ],
      advice: "keep, unless what you want has changed: no agent can know it",
    });
  const follows = `it is done again, at ${place}, and is counted from zero; your words are its direction`;
  return asks(state, {
    ...{ ...cameFrom(state, stuck), why, asks: "How does this work go on?" },
    options: [{ id: "go-on", option: "go on", follows, goes_on_at: place }],
    advice: "go on if you can say what must be different, or once you have put right what it lacks",
  });
}
const cameFrom = ({ within }: Pick<Partial<Run>, "within">, { phase, why }: Stuck) => ({
  ...(within ? { run: within.run } : {}),
  ...{ phase, cause: why },
});

/** The diagnosis has the question that only the human can answer. */
export function askedBy(
  state: Common & Pick<Partial<Run>, "within">,
  { question, shown_by }: Direction,
): LoopAction {
  const { stuck } = state;
  if (!stuck || !question) throw new Error("the diagnosis asks nothing");
  return asks(state, {
    ...{ ...cameFrom(state, stuck), why: `${stuck.reason}. What shows it: ${shown_by}`, asks: question.ask },
    options: question.options.map((one, index) => ({ id: "abc"[index] ?? "", ...one })),
    advice: question.advice,
  });
}

/** The human gives up: what stopped the work ends it (S-185). */
export const givenUpBy = (state: Common, question: Question): LoopAction =>
  write(
    stopped(
      state,
      state.stuck?.why ?? "",
      `${state.stuck?.reason}. Given up by the human, who was asked (${[question.opened.question, question.closed?.words].filter(Boolean).join(": ")})`,
    ),
  );

/** A check that was wrong is no matter of difficulty (CG-32). */
const isRetry = (given: LineOf<"accepted"> | null): boolean =>
  given !== null && directionOf(given).direction === "retry";

/** A direction, or an answer, is followed: the loop is counted again (CG-54), and the first `retry` brings the large model. */
export function followed<S extends Common>(
  state: S,
  left: Omit<Followed, "stuck" | "given" | "asked">,
): S | null {
  const { stuck, directions, question: asked } = state;
  const { diagnosis: given = null, ...accepted } = state.accepted;
  if (!stuck || !(asked ? asked.closed : given) || state.launch) return null;
  return {
    ...{ ...state, accepted, readings: 0, stuck: null, question: null },
    ...{
      directions: [...directions, { stuck, given, asked, ...left }],
      enlarged: isRetry(given) && !directions.some((one) => isRetry(one.given)),
    },
  };
}

const NOT_ON_THESE = ["not-light", "foreign-changed", "too-many-files"];
/** Where the work may go on: at the latest where it stopped, and only where what comes before is accepted. */
export function placesOf(run: Run, results: Returned, stuck: Stuck): Place[] {
  return upTo(OF_RUN, stuck).filter((one) => {
    // Nothing of its code is there any more.
    if (stuck.why === NO_LONGER_FITS && !ofPhase(one)) return false;
    if (one === "planning") return run.accepted.design !== undefined;
    // Without a new code, only a reading may say something else.
    if (one === "verification") return ["not-verified", COMMIT_REFUSED].includes(stuck.why);
    if (one !== "code") return true;
    // The same code would be too big again, or still hold what is of the human. Nothing written: no file says what a task may touch.
    return stuck.phase === "code" ? !NOT_ON_THESE.includes(stuck.why) : touched(run, results).length > 0;
  });
}

/** The places until the one where it stopped. */
export const upTo = (places: readonly Place[], { phase }: Stuck): Place[] =>
  places.slice(0, places.indexOf(phase) + 1);
export const stillOpen = (all: Statements["F"] = []) => all.filter((one) => one.status === "open");

/** What the diagnosis is told, and what its direction is compared with. */
export interface WhereStuck extends Stuck {
  readonly places: readonly Place[];
  /** One check corrected for a run: the second time, it would be made to pass (CG-55). Nothing to correct so in a wave. */
  readonly may_replan: boolean;
  /** The tests that a finished run broke, as a copy showed or as nobody could tell; nothing if no run may be added. */
  readonly broken: { readonly shown: readonly string[]; readonly unsure: readonly string[] } | null;
  /** The finished runs, in order. */
  readonly done: readonly string[];
  readonly open: Statements["F"];
}
/** Those that this run found red before it (CG-A9), while one more run may still repair them (WV-66). */
export function brokenBefore(run: Run): WhereStuck["broken"] {
  const { within, directions } = run;
  const { earlier: shown = [], unsure = [] } = lastSeen(run)?.before ?? {};
  const may = within?.may_add && !directions.some((one) => one.refused);
  return may && shown.length + unsure.length > 0 ? { shown, unsure } : null;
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
    places: placesOf(run, results, stuck),
    may_replan: run.directions.every(({ given }) => !given || directionOf(given).check_wrong === null),
    broken: stuck.why === NO_LONGER_FITS ? null : brokenBefore(run),
    done: (run.within?.before ?? []).flatMap((one) => (one.state === "done" ? [one.within?.run ?? ""] : [])),
    open: stillOpen(ofPhase(stuck.phase) ? plan?.statements.F : ofCode),
  };
}

/** What is wrong in a direction, once compared with the work (CG-51). */
export function wrongDirection(given: Direction, { needs, stuck }: Returned): string[] {
  if (!stuck) throw new Error("a direction, and nothing is stuck");
  const { places, open, may_replan, why, broken, done } = stuck;
  const checks = needs?.statements.K.map((one) => one.id) ?? [];
  const { direction, goes_on_at, different, settled, check_wrong, run_at_fault, question } = given;
  const { shown = [], unsure = [] } = broken ?? {};
  const breaks = (run_at_fault ?? []).flatMap((one) => one.breaks);
  const only = (name: string, value: unknown, of: Direction["direction"]) =>
    (direction === of) === (value !== null)
      ? []
      : [`fields.${name}: ${direction === of ? "needed by" : "null, unless the direction is"} \`${of}\``];
  const against = open.filter(isAgainst);
  return [
    ...only("goes_on_at", goes_on_at, "retry"),
    ...only("different", different, "retry"),
    ...only("check_wrong, or run_at_fault", check_wrong ?? run_at_fault, "replan"),
    ...(check_wrong && run_at_fault ? ["fields: check_wrong or run_at_fault, not both"] : []),
    ...(run_at_fault && !broken
      ? ["fields.run_at_fault: not allowed here: no finished run is suspected, or no run may be added"]
      : []),
    ...(run_at_fault ?? [])
      .filter((one) => !done.includes(one.run) || one.breaks.length === 0)
      .map(
        ({ run }) =>
          `fields.run_at_fault: ${run}: one of the finished runs (${done.join(", ")}), with the tests that it broke`,
      ),
    ...(run_at_fault && broken
      ? [
          ...breaks
            .filter((one) => ![...shown, ...unsure].includes(one))
            .map((one) => `fields.run_at_fault: breaks: ${one} is not one of the tests given as red before`),
          ...shown
            .filter((one) => !breaks.includes(one))
            .map((one) => `fields.run_at_fault: ${one} is red before this run: in the \`breaks\` of a run`),
        ]
      : []),
    ...only("question", question, "ask"),
    ...[goes_on_at, ...(question?.options ?? []).map((one) => one.goes_on_at)]
      .filter((one) => one !== null && !places.includes(one))
      .map((one) => `fields: goes_on_at: ${one}: one of ${places.join(", ")}`),
    ...(check_wrong && !may_replan
      ? ["fields.check_wrong: not allowed: once for a run, never in the steps of a wave"]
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
    ...(goes_on_at === "verification" && why === COMMIT_REFUSED
      ? [
          "fields.goes_on_at: verification: the same work would be refused again; only an answer of the human leads there",
        ]
      : []),
    // The same reading of the same work would say the same.
    ...(goes_on_at === "verification" && settled.some((one) => one.how === "upheld")
      ? ["fields.goes_on_at: verification: a finding upheld asks for other work"]
      : []),
  ];
}
