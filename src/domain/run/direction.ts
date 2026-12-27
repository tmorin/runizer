// When a run does not pass: the direction that a fresh agent gives, and where the run may go on (spec-01, section 7).
import { z } from "zod";
import { isAgainst } from "../form.ts";
import { type LineOf, ofPhase, PLAN } from "../line.ts";
import { type Statements, text } from "../statements.ts";
import type { Returned } from "./judge.ts";
import type { Run } from "./state.ts";
import { touched } from "./tasks.ts";

const PLACES = [...PLAN, "code", "verification"] as const;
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

/** Why a run does not go on, and where it was. */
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

/** How many directions a run may take, whatever they are (CG-53). */
export const DIRECTIONS = 2;

/** The run would be given up here: the diagnosis is launched instead, unless nothing it says could be followed. */
export const mayTurn = (run: Run, { why }: LineOf<"state">): boolean =>
  run.state === "running" &&
  run.phase !== null &&
  run.phase !== "diagnosis" &&
  run.created.settings.test.length > 0 &&
  run.directions.length < DIRECTIONS &&
  isItsOwn(why, run);

/** Where the work may go on: at the latest where it stopped, and only where what comes before is accepted. */
function placesOf(run: Run, results: Returned): Where[] {
  const { stuck, accepted } = run;
  if (!stuck) return [];
  const last = PLACES.indexOf(stuck.phase);
  return PLACES.slice(0, last + 1).filter((one) => {
    if (one === "planning") return accepted.design !== undefined;
    // Without a new code, only a reading may say something else.
    if (one === "verification") return stuck.why === "not-verified";
    if (one !== "code") return true;
    // Too big for a light run: the same code would be so again. Nothing written: no file says what a task may touch.
    return stuck.phase === "code" ? stuck.why !== "not-light" : touched(run, results).length > 0;
  });
}

/** What the diagnosis is told, and what its direction is compared with. */
export interface WhereStuck extends Stuck {
  readonly places: readonly Where[];
  /** One check corrected for a run: the second time, it would be made to pass (CG-55). */
  readonly may_replan: boolean;
  readonly open: Statements["F"];
}
export function whereStuck(run: Run, results: Returned): WhereStuck | undefined {
  const { "review-plan": plan, "read-task": task, verdict } = results;
  const { stuck } = run;
  if (!stuck) return undefined;
  const ofCode = stuck.phase === "code" ? task?.statements.F : verdict?.findings;
  const all = ofPhase(stuck.phase) ? plan?.statements.F : ofCode;
  return {
    ...stuck,
    places: placesOf(run, results),
    may_replan: run.directions.every(({ given }) => directionOf(given).direction !== "replan"),
    open: (all ?? []).filter((one) => one.status === "open"),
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
    ...(check_wrong && !may_replan ? ["fields.direction: `replan` was used once already"] : []),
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
