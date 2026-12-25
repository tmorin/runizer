// What a run and a wave do alike: launch an agent, look at what it did, judge what it gave back.
import {
  type Activity,
  documentOf,
  isReader,
  type Line,
  type LineContent,
  type LineOf,
  type Part,
} from "./line.ts";

/** A launch whose result is not accepted yet. */
export interface Launch {
  readonly started: Line & LineOf<"launch-started">;
  readonly ended: LineOf<"launch-ended"> | null;
  readonly changed: LineOf<"changed"> | null;
  readonly judged: LineOf<"judged"> | null;
}

/** The part of the state that a run and a wave have in common. */
export interface Common {
  readonly created: LineOf<"created">;
  readonly state: LineOf<"state">["to"];
  /** Why it stopped before its end, in words. */
  readonly reason: string | null;
  /** The working process that writes, until it says that it ends. */
  readonly worker: LineOf<"worker-started"> | null;
  /** How many launches there were: it gives the name of the next one. */
  readonly launches: number;
  readonly launch: Launch | null;
  /** The launch that this one does once more: it gave no result, or a wrong form (CG-15). */
  readonly refused: Launch | null;
  /** The launch whose result was accepted, by activity, with the hash of the result. */
  readonly accepted: Readonly<Partial<Record<Activity, LineOf<"accepted">>>>;
  /** How many times the document that is being made was read, whatever the number of its parts (CG-47). */
  readonly readings: number;
  /** In a rework: what was accepted in the round before, for what is done again. */
  readonly earlier: Common["accepted"];
  /** All that the reworks have put aside since the start. */
  readonly replaced: readonly LineOf<"accepted">[];
}
export const newly = (created: LineOf<"created">): Common => ({
  ...{ created, state: "not-started", reason: null, worker: null },
  ...{ launches: 0, launch: null, refused: null, accepted: {} },
  ...{ readings: 0, earlier: {}, replaced: [] },
});

const OVER: readonly Common["state"][] = ["done", "given-up", "closed"];
export const isOver = ({ state }: Common): boolean => OVER.includes(state);

const LAUNCH = ["launch-started", "launch-ended", "changed", "judged", "accepted"] as const;
const KINDS = ["worker-started", "worker-ended", ...LAUNCH] as const;
type LoopLine = Extract<Line, { kind: (typeof KINDS)[number] }>;
export const isOfLoop = (line: Line): line is LoopLine => KINDS.some((kind) => kind === line.kind);

/** What the state is after one of these lines. One that it cannot take is a damaged journal (DR-03). */
export function evolveLoop<S extends Common>(state: S, line: LoopLine): S {
  const { launch } = state;
  const mine = (named: string) => launch !== null && launch.started.launch === named;
  switch (line.kind) {
    case "worker-started":
      return { ...state, worker: line };
    case "worker-ended":
      if (!state.worker) throw impossible(state, line);
      return { ...state, worker: null };
    case "launch-started":
      if (line.launch !== `L${state.launches + 1}` || !mayStart(state, line)) throw impossible(state, line);
      return {
        ...state,
        launches: state.launches + 1,
        refused: launch,
        launch: { started: line, ended: null, changed: null, judged: null },
      };
    case "launch-ended":
      if (!launch || !mine(line.launch) || launch.ended) throw impossible(state, line);
      return { ...state, launch: { ...launch, ended: line } };
    case "changed":
      if (!launch?.ended || !mine(line.launch) || launch.changed) throw impossible(state, line);
      return { ...state, launch: { ...launch, changed: line } };
    case "judged":
      if (launch?.ended?.ended !== "answered" || launch.judged) throw impossible(state, line);
      return { ...state, launch: { ...launch, judged: line } };
    case "accepted":
      if (!mine(line.launch) || !launch?.judged?.passed) throw impossible(state, line);
      return {
        ...state,
        launch: null,
        refused: null,
        accepted: { ...state.accepted, [line.activity]: line },
        readings: state.readings + (isReader(line.activity) ? 1 : 0),
      };
  }
}

/** Back to a part of a document: it is done again with those after it and read again, and what they were is kept. */
export function backTo<S extends Common>(state: S, part: Part): S {
  const { parts, reader } = documentOf(part);
  const again: readonly string[] = [...parts.slice(parts.indexOf(part)), reader];
  const those = (mine: boolean): Common["accepted"] =>
    Object.fromEntries(Object.entries(state.accepted).filter(([name]) => again.includes(name) === mine));
  const aside = those(true);
  // Refused by the script, before its reader: what this one had found before is still to be answered.
  const found = state.earlier[reader];
  const earlier = { ...(found ? { [reader]: found } : {}), ...aside };
  return {
    ...state,
    ...{ accepted: those(false), earlier, replaced: [...state.replaced, ...Object.values(aside)] },
  };
}

/** A launch follows another only to do it once more, and once only. */
function mayStart({ launch, refused }: Common, { why, activity }: LineOf<"launch-started">): boolean {
  if (!launch) return why !== "malformed";
  return why === "malformed" && !refused && activity === launch.started.activity;
}

export const impossible = ({ created, state }: Common, line: Line): Error =>
  new Error(`line ${line.n}: ${line.kind} is impossible while the ${created.what} is ${state}`);

export type LoopAction =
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

export const write = (line: LineContent): LoopAction => ({ do: "write", line });

/** `attempt`: one more than the readings that refused it (CG-10). */
export const launch = (
  { launches }: Common,
  activity: Activity,
  attempt = 1,
  why: LineOf<"launch-started">["why"] = attempt > 1 ? "rework" : "first",
): LoopAction => ({ do: "launch", launch: `L${launches + 1}`, activity, attempt, why });

/** The line that ends the work there: `why` in one word, then what the human reads (roadmap, section 3). */
export const stopped = ({ created, state }: Common, why: string, subject: string): LineContent => ({
  ...{ kind: "state", of: created.what, from: state },
  ...{ to: created.what === "run" ? "given-up" : "closing", why, subject },
});

/** A wrong form is asked once more (CG-15). No diagnosis: another failure stops all, and says why. */
export function afterLaunch(state: Common, { started, ended, changed, judged }: Launch): LoopAction {
  const stop = (why: string, subject: string) => write(stopped(state, why, subject));
  const { launch: name, activity, restore, may_change } = started;
  if (!ended) throw cut(name);
  // Whatever the launch says of itself, the files are looked at first.
  if (!changed) {
    const since = (state.refused ?? { started }).started.at;
    return { do: "compare", launch: name, since, restore, undo: !may_change };
  }
  if (changed.moved) return stop("git-moved", `${activity}: ${changed.moved}`);
  if (ended.ended === "unavailable")
    return stop("harness-unavailable", `the harness is unavailable: ${ended.words ?? ""}`);
  const onceMore = (why: string, gave: string) =>
    state.refused
      ? stop(why, `${activity}, asked twice, gave ${gave}`)
      : launch(state, activity, started.attempt, "malformed");
  const missing = rightMissing(ended);
  if (ended.ended === "no-result")
    return missing
      ? stop("right-missing", missing)
      : onceMore("no-result", `no result: ${ended.words ?? ""}`);
  if (!judged) return { do: "judge", launch: name, activity };
  if (!judged.passed) return onceMore("malformed", `a wrong result: ${judged.errors.join("; ")}`);
  const instead = `${activity}: ${judged.instead ?? ""}`;
  return missing ? stop("right-missing", `${missing}; ${instead}`) : stop("handed-back", instead);
}

/** The agent did not end its work, and the harness stopped it (CG-B9): its words say what to type. */
function rightMissing({ launch, tools_refused, words }: LineOf<"launch-ended">): string | null {
  const what = tools_refused.filter((one) => one.to !== "other").map((one) => `${one.to} (${one.what})`);
  if (what.length === 0) return null;
  const whole = tools_refused.some((one) => one.to === "run") ? ` (whole in raw/${launch}/output.jsonl)` : "";
  return `the harness does not let an agent ${what.join(", ")}${whole}: ${words ?? "allow it in its settings"}`;
}

export const cut = (name: string): Error =>
  new Error(`${name} was cut: to go on after a stop is not delivered yet`);
