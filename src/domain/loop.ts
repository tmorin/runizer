// What a run and a wave do alike: launch an agent, look at what it did, judge what it gave back.
import { z } from "zod";
import {
  type Activity,
  documentOf,
  isReader,
  type Line,
  type LineContent,
  type LineOf,
  type Part,
  SEARCH,
  settingsRead,
} from "./line.ts";
import type { Ask, Question } from "./question.ts";
import type { Followed, Stuck } from "./run/direction.ts";

/** A launch whose result is not accepted yet. */
export interface Launch {
  readonly started: Line & LineOf<"launch-started">;
  /** When this work began: at the first launch, if this one does it once more or goes on with it. */
  readonly since: string;
  /** Found without its end after a stop: another one does it again (CG-90). */
  readonly cut: boolean;
  /** How many of this work were stopped as silent, since the last start (CG-16). */
  readonly silences: number;
  readonly ended: LineOf<"launch-ended"> | null;
  readonly changed: LineOf<"changed"> | null;
  readonly judged: LineOf<"judged"> | null;
}

/** The part of the state that a run and a wave have in common. */
export interface Common {
  readonly created: LineOf<"created">;
  /** The last commit of somebody else that it was taken on, since its start (CG-91). */
  readonly stands_on: string | null;
  readonly state: LineOf<"state">["to"];
  /** Why it stopped before its end, in words. */
  readonly reason: string | null;
  /** How many launches there were: it gives the name of the next one. */
  readonly launches: number;
  /** The limit of cost in force, what the harness has priced, and of how many launches (CG-75). */
  readonly limit: number | null;
  readonly spent: number;
  readonly priced: number;
  /** How long the agents have worked since the last complete pass of the work before (CG-A1). */
  readonly worked_ms: number;
  readonly launch: Launch | null;
  /** The launch that this one does once more: it gave no result, or a wrong form (CG-15). */
  readonly refused: Launch | null;
  /** The launch whose result was accepted, by activity, with the result. */
  readonly accepted: Readonly<Partial<Record<Activity, LineOf<"accepted">>>>;
  /** How many times the document that is being made was read, whatever the number of its parts (CG-47). */
  readonly readings: number;
  /** In a rework: what was accepted in the round before, for what is done again. */
  readonly earlier: Common["accepted"];
  /** All that the reworks have put aside since the start. */
  readonly replaced: readonly LineOf<"accepted">[];
  /** What the try of the test command that an agent found said against it. */
  readonly tried: string | null;
  /** What the commands did not give, until a reader has read what was done again (CG-1A). */
  readonly unmet: string | null;
  /** While a diagnosis looks for another way (CG-50). */
  readonly stuck: Stuck | null;
  /** The directions followed, each with what stopped the work then. */
  readonly directions: readonly Followed[];
  /** How many were asked to the human: it gives the name of the next one. */
  readonly questions: number;
  /** The one that stops the work, or whose answer is not followed yet. */
  readonly question: Question | null;
  /** After the first `retry`, the authors have a large model until their loop ends (CG-32). */
  readonly enlarged: boolean;
  /** The human has closed the work: nothing more is begun (WV-13). */
  readonly closing: boolean;
}
export const newly = (created: LineOf<"created">): Common => ({
  ...{ created, state: "not-started", reason: null, stands_on: null },
  ...{ limit: created.settings.cost, spent: 0, priced: 0 },
  worked_ms: created.tests?.worked_ms ?? 0,
  ...{ launches: 0, launch: null, refused: null, accepted: {} },
  ...{ readings: 0, earlier: {}, replaced: [], tried: null, unmet: null },
  ...{ stuck: null, directions: [], enlarged: false, questions: 0, question: null, closing: false },
});

const OVER: readonly Common["state"][] = ["done", "given-up", "split", "closed"];
/** A choice goes against what the human confirmed: two of their intentions disagree, and they say which stands (WV-26). */
export const AGAINST = "against-confirmed";
/** How the script begins to say it: the words of an agent begin by how it answered. */
export const GOES_AGAINST = "goes against what you confirmed: ";
/** What a work says that the human closed. */
export const CLOSED = "closed by the human";
export const isOver = ({ state }: Common): boolean => OVER.includes(state);

const KINDS = ["launch-started", "launch-ended", "changed", "judged", "accepted"] as const;
type LoopLine = Extract<Line, { kind: (typeof KINDS)[number] }>;
export const isOfLoop = (line: Line): line is LoopLine => KINDS.some((kind) => kind === line.kind);

/** What the state is after one of these lines. One that it cannot take is a damaged journal (DR-03). */
export function evolveLoop<S extends Common>(state: S, line: LoopLine): S {
  const { launch } = state;
  const mine = (named: string) => launch !== null && launch.started.launch === named;
  switch (line.kind) {
    case "launch-started":
      if (line.launch !== `L${state.launches + 1}` || !mayStart(state, line)) throw impossible(state, line);
      return {
        ...state,
        launches: state.launches + 1,
        refused: launch?.cut ? state.refused : launch,
        launch: {
          ...{ started: line, since: launch?.since ?? line.at, cut: false, silences: launch?.silences ?? 0 },
          ...{ ended: null, changed: null, judged: null },
        },
      };
    case "launch-ended":
      if (!launch || !mine(line.launch) || launch.ended || launch.cut) throw impossible(state, line);
      {
        const { cost_usd, duration_ms } = line.figures;
        const worked_ms = state.worked_ms + duration_ms;
        const priced = state.priced + (cost_usd === undefined ? 0 : 1);
        // To a millionth of a dollar: 0.1 and 0.7 make 0.8 (CG-75).
        const spent = Number((state.spent + (cost_usd ?? 0)).toFixed(6));
        const silences = launch.silences + (line.ended === "stopped" ? 1 : 0);
        return { ...state, spent, priced, worked_ms, launch: { ...launch, silences, ended: line } };
      }
    case "changed":
      if (!launch || !(launch.ended || state.closing) || !mine(line.launch) || launch.changed)
        throw impossible(state, line);
      // One stopped as silent is put back, and done again as one that was cut (CG-16).
      return {
        ...state,
        launch: { ...launch, changed: line, cut: launch.ended?.ended === "stopped" && !line.moved },
      };
    case "judged":
      // Judged again after a stop, what was passed may not pass any more: the files that it quotes changed.
      if (launch?.ended?.ended !== "answered" || (launch.judged && !(launch.judged.passed && !line.passed)))
        throw impossible(state, line);
      return { ...state, launch: { ...launch, judged: line } };
    case "accepted":
      if (!mine(line.launch) || !launch?.judged?.passed) throw impossible(state, line);
      return known({
        ...state,
        launch: null,
        refused: null,
        accepted: { ...state.accepted, [line.activity]: line },
        readings: state.readings + (isReader(line.activity) ? 1 : 0),
        unmet: isReader(line.activity) ? null : state.unmet,
      });
  }
}

/** The test command is asked for until its reader accepts it. */
export const isSearching = ({ created, state }: Common): boolean =>
  created.settings.test.length === 0 && (state === "running" || state === "analysing");

/** Its author, then its reader; nothing when it is known. */
export const searchedBy = (state: Common) =>
  isSearching(state) ? SEARCH.find((one) => !state.accepted[one]) : undefined;

/** What the author of the test command gave. */
const found = z.object({ suites: settingsRead.shape.test, prepare: settingsRead.shape.prepare.nullable() });
export const foundIn = (result: LineOf<"accepted">["result"]) => found.parse(result["fields"]);

/** Once accepted, it is that of the settings, and the work begins as if the human had given it. */
function known<S extends Common>(state: S): S {
  const { "test-command": gave, "review-test-command": said } = state.accepted;
  // Once only: what comes after has its own rounds.
  if (!isSearching(state) || !gave || said?.result["outcome"] !== "pass") return state;
  const { suites: test, prepare } = foundIn(gave.result);
  const settings = { ...state.created.settings, test, ...(prepare ? { prepare } : {}) };
  const created = { ...state.created, settings };
  return { ...state, created, readings: 0, earlier: {} };
}

/** Back to a part of a document: it is done again with those after it and read again, and what they were is kept. */
export function backTo<S extends Common>(state: S, part: Part): S {
  const { parts, reader } = documentOf(part);
  const again: readonly string[] = [...parts.slice(parts.indexOf(part)), reader];
  const those = (all: Common["accepted"], mine = true): Common["accepted"] =>
    Object.fromEntries(Object.entries(all).filter(([name]) => again.includes(name) === mine));
  const aside = those(state.accepted);
  // Stopped before all was done again: what is left of the round before still holds its names, and its findings.
  const earlier = { ...those(state.earlier), ...aside };
  return {
    ...state,
    ...{
      accepted: those(state.accepted, false),
      earlier,
      replaced: [...state.replaced, ...Object.values(aside)],
    },
  };
}

/** A launch follows another only to do it once more, and once only, or to go on with its work. */
function mayStart({ launch, refused }: Common, { why, activity }: LineOf<"launch-started">): boolean {
  if (!launch) return why !== "malformed" && why !== "cut";
  if (activity !== launch.started.activity) return false;
  return launch.cut ? why === "cut" : why === "malformed" && !refused;
}

export const impossible = ({ created, state }: Common, line: Line): Error =>
  new Error(`line ${line.n}: ${line.kind} is impossible while the ${created.what} is ${state}`);

export type LoopAction =
  | Pause
  /** Stops the work until the human answers (CG-60). */
  | { readonly do: "ask"; readonly line: Ask }
  | { readonly do: "write"; readonly line: LineContent }
  | {
      readonly do: "launch";
      readonly launch: string;
      readonly activity: Activity;
      readonly why: LineOf<"launch-started">["why"];
      readonly attempt: number;
    }
  /** Finds the files that a launch changed. */
  | {
      readonly do: "compare";
      readonly launch: string;
      readonly since: string;
      readonly restore: string;
      readonly undo: boolean;
    }
  /** Reads what a launch gave back, then writes if it is accepted. */
  | { readonly do: "judge"; readonly launch: string; readonly activity: Activity };

/** The work stops at a line, for `reason`, with its files where they are (CG-91). */
export interface Pause {
  readonly do: "pause";
  readonly reason: LineOf<"paused">["reason"];
  readonly text: string;
}
export const write = (line: LineContent): LoopAction => ({ do: "write", line });

/** `attempt`: one more than the readings that refused it (CG-10). */
export const launch = (
  { launches }: Common,
  activity: Activity,
  attempt = 1,
  why: LineOf<"launch-started">["why"] = attempt > 1 ? "rework" : "first",
): LoopAction => ({ do: "launch", launch: `L${launches + 1}`, activity, attempt, why });

/**
 * The line that ends the work there: `why` in one word, then what the human reads (roadmap, section 3). Nothing
 * blocks a closing: what stops there is noted, and the criteria left are not observed (WV-91).
 */
export const stopped = ({ created, state }: Common, why: string, subject: string): LineContent =>
  state === "closing"
    ? { kind: "noted", what: why === "set-up-changed" ? why : "not-observed", text: subject }
    : {
        ...{ kind: "state", of: created.what, from: state },
        ...{ to: created.what === "run" ? "given-up" : "closing", why, subject },
      };

/** What the human only has to put right closes nothing; at a closing, it is noted as the rest (WV-91). */
export const halted = (state: Common, reason: Pause["reason"], text: string): LoopAction =>
  state.state === "closing" ? write(stopped(state, reason, text)) : { do: "pause", reason, text };

/** The launch that lacked a right, or a harness, or that left what nobody can put back, is done again: another one goes on with its work (CG-46). */
export function evolvePaused<S extends Common>(before: S, { reason, limit }: LineOf<"paused">): S {
  const state = limit ? { ...before, limit: limit.total } : before;
  const { launch } = state;
  const again =
    reason === "right-missing" || launch?.ended?.ended === "unavailable" || launch?.changed?.moved != null;
  return again && launch ? { ...state, launch: { ...launch, cut: true } } : state;
}

/** All that it wrote is put back: it had to change nothing (CG-14), or was stopped as silent (CG-16). */
const undoes = ({ started, ended }: Launch): boolean => !started.may_change || ended?.ended === "stopped";

/** Closed while a launch had no end: what it wrote is looked at first, as of any other (CG-14, WV-13). */
export function lookedAt({ closing, launch }: Common): LoopAction | null {
  if (!closing || !launch || launch.changed) return null;
  const { launch: name, restore } = launch.started;
  return { do: "compare", launch: name, since: launch.since, restore, undo: undoes(launch) };
}

/** A wrong form is asked once more (CG-15). Another failure stops the work, and says why. */
export function afterLaunch(state: Common, launched: Launch): LoopAction {
  const { started, since, cut, ended, changed, judged } = launched;
  const stop = (why: string, subject: string) => write(stopped(state, why, subject));
  const { launch: name, activity, restore } = started;
  // Before all the rest, a launch that was stopped too: what it did is not forgotten by doing it again (CG-14).
  if (changed?.off_limits)
    return stop(
      "off-limits",
      `${activity} changed what no agent may touch (\`limits.off_limits\`); ${changed.off_limits}`,
    );
  if (cut)
    return launched.silences > 1
      ? halted(state, "agent-silent", `${activity}: an agent completed no step, twice (see raw/${name}/)`)
      : launch(state, activity, started.attempt, "cut");
  if (!ended) throw new Error(`${name} has no end, and the work did not stop`);
  // Whatever the launch says of itself, the files are looked at first.
  if (!changed) return { do: "compare", launch: name, since, restore, undo: undoes(launched) };
  if (changed.moved) return halted(state, "project-moved", `${activity}: ${changed.moved}`);
  if (ended.ended === "unavailable")
    return halted(state, "harness-unavailable", "the harness is unavailable");
  const onceMore = (why: string, gave: string) =>
    state.refused
      ? stop(why, `${activity}, asked twice, gave ${gave}`)
      : launch(state, activity, started.attempt, "malformed");
  // A closing closes all the same: there is nothing left to close and start again.
  const missing = rightMissing(ended, state.state !== "closing");
  if (ended.ended === "no-result")
    return missing
      ? halted(state, "right-missing", missing)
      : onceMore("no-result", `no result (whole in raw/${name}/output.jsonl)`);
  if (!judged) return { do: "judge", launch: name, activity };
  if (!judged.passed) return onceMore("malformed", `a wrong result: ${judged.errors.join("; ")}`);
  // A stop between this line and that of the result: it is judged again (EN-37).
  if (judged.instead === undefined) return { do: "judge", launch: name, activity };
  const instead = `${activity}: ${judged.instead}`;
  if (judged.instead.startsWith(GOES_AGAINST)) return stop(AGAINST, instead);
  return missing ? halted(state, "right-missing", `${missing}; ${instead}`) : stop("handed-back", instead);
}

/** The agent did not end its work, and the harness stopped it (CG-B9). */
function rightMissing({ launch, tools_refused }: LineOf<"launch-ended">, pauses: boolean): string | null {
  const what = tools_refused.filter((one) => one.to !== "other").map((one) => `${one.to} (${one.what})`);
  if (what.length === 0) return null;
  const run = tools_refused.some((one) => one.to === "run");
  const whole = run ? ` (whole in raw/${launch}/output.jsonl)` : "";
  // The script knows the program only, not what the command does: the human judges.
  const unless =
    run && pauses
      ? " (a command that cannot be undone: do not; `runizer close`, and start again saying that the work needs it: the plan names it, and the script runs it once, with your yes)"
      : "";
  return `the harness does not let an agent ${what.join(", ")}${whole}: allow it in its settings${unless}`;
}
