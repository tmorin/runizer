// The state of a wave, computed from the lines alone (CG-01), and of whatever a journal holds.
import { type Line, type LineOf, STEPS, type WaveActivity } from "../line.ts";
import { backTo, type Common, evolveLoop, impossible, isOfLoop, isOver, newly } from "../loop.ts";
import { beforeCode, evolve as evolveRun, leavesFiles, newRun, type Run } from "../run/state.ts";
import type { Statement } from "../statements.ts";
import { evolveTests, isOfTests, type Tested, UNTESTED } from "../tests.ts";

export interface Wave extends Common, Tested {
  readonly what: "wave";
  /** The step that moves, or the last one that did: from 1 to 5, and 0 before the first. */
  readonly step: number;
  /** Its runs that have begun, in order: only the last one may still move. */
  readonly runs: readonly Run[];
  /** All of them are done. */
  readonly all_done: boolean;
  /** Its closing is in no commit: its journal and its page are changed since the last one. */
  readonly not_closed_in_git: boolean;
}
/** What one journal holds: a run alone, or a wave. */
export type State = Run | Wave;

export function stateAfter(lines: readonly Line[]): State | null {
  return lines.reduce<State | null>(evolve, null);
}

function evolve(state: State | null, line: Line): State {
  if (state) return state.what === "run" ? evolveRun(state, line) : evolveWave(state, line);
  if (line.kind !== "created") throw new Error(`line ${line.n}: ${line.kind} before the journal is created`);
  return line.what === "run"
    ? newRun(line)
    : {
        ...newly(line),
        ...UNTESTED,
        what: "wave",
        step: 0,
        runs: [],
        all_done: false,
        not_closed_in_git: false,
      };
}

export const stepOf = ({ step }: Wave) => STEPS[step - 1];

/** The reader of the document that ends at this step: steps 1 to 4 make one. */
export function reviewOf(wave: Wave): "review-analysis" | "review-roadmap" | null {
  if (stepOf(wave) === "roadmap") return "review-roadmap";
  return stepOf(wave) === "solution" ? "review-analysis" : null;
}

/** What is to be launched at this step: its author, then its reader (CG-45). */
export function awaited(wave: Wave): WaveActivity | null {
  const all = wave.state === "analysing" ? [stepOf(wave), reviewOf(wave)] : [];
  return all.find((one) => one && !wave.accepted[one]) ?? null;
}

/** What moves now: the run under way of a wave, or the work itself. */
export function moving(state: State): State {
  const last = state.what === "wave" ? state.runs.at(-1) : undefined;
  return last && !isOver(last) ? last : state;
}

/** The runs that this one needs, and that are not done: it waits for them, or is lost with them (WV-40). */
export const missing = ({ runs }: Wave, { after }: Statement<"r">): string[] =>
  after
    .map((one) => one.run)
    .filter((id) => !runs.some((one) => one.within?.run === id && one.state === "done"));

const begins = (line: Line): line is Line & LineOf<"state"> & { readonly run: string } =>
  line.kind === "state" && line.run !== undefined;
const isOfWave = (line: Line) => line.kind === "state" && line.of === "wave";

/** The lines of a run: of a wave, those from its beginning to the next one, or to what the wave says. */
export function linesOf(lines: readonly Line[], { within }: Run): readonly Line[] {
  if (!within) return lines;
  const from = lines.findIndex((one) => begins(one) && one.run === within.run);
  const after = lines.slice(from + 1);
  const to = after.findIndex((one) => begins(one) || isOfWave(one));
  return [...lines.slice(from, from + 1), ...(to < 0 ? after : after.slice(0, to))];
}

/**
 * Nothing to go on with, nothing to lose: only a run given up once its code began leaves files. Until the human has
 * looked at them, set-up files changed are not those of a new start either (CG-24).
 */
export function leavesNothing(state: State, lines: readonly Line[]): boolean {
  const last = state.what === "wave" ? state.runs.at(-1) : state;
  return (
    isOver(state) &&
    !(last && leavesFiles(last)) &&
    !lines.some((one) => one.kind === "state" && one.why === "set-up-changed")
  );
}

/** Its journal goes on, and the numbers of launches and of passes too (FM-08). */
function begun(wave: Wave, line: Line & LineOf<"state"> & { readonly run: string }): Wave {
  const { created, accepted, replaced, runs, launches, passes, sample } = wave;
  // What the last pass showed on the files as they are: those of a run given up are not there any more.
  const { complete } = runs.findLast((one) => one.state === "done") ?? wave;
  const { main } = created.repositories;
  const last = runs.at(-1);
  const taken = runs.some((one) => one.within?.run === line.run);
  if (line.commit === undefined || taken || (last && (!isOver(last) || leavesFiles(last))))
    throw impossible(wave, line);
  // The branch is made by the first run whose code begins.
  const origin = runs.some((one) => !beforeCode(one)) ? main.branch : main.origin;
  const mine: LineOf<"created"> = {
    ...created,
    ...{ what: "run", id: `${created.id}-${line.run}` },
    repositories: { main: { ...main, origin, commit: line.commit } },
  };
  const run: Run = {
    ...newRun(mine, { wave: created.id, run: line.run, accepted, replaced, before: runs }),
    ...{ launches, passes, complete, sample, departure: complete?.tests ?? null },
  };
  return { ...wave, runs: [...runs, evolveRun(run, line)] };
}

/** A line of the run under way, or of the one that has just ended: its commit may still be refused. */
function inRun(wave: Wave, last: Run, line: Line): Wave {
  const run = evolveRun(last, line);
  const { launches, passes } = run;
  return { ...wave, launches, passes, runs: [...wave.runs.slice(0, -1), run] };
}

function evolveWave(wave: Wave, line: Line): Wave {
  if (wave.state === "supervising") {
    if (begins(line)) return begun(wave, line);
    const last = wave.runs.at(-1);
    if (last && !isOfWave(line)) return inRun(wave, last, line);
  }
  if (isOfLoop(line)) {
    if (line.kind === "launch-started" && line.activity !== awaited(wave)) throw impossible(wave, line);
    return evolveLoop(wave, line);
  }
  if (isOfTests(line)) {
    // Before its first agent only: nothing changes afterwards, until its runs.
    if (wave.state !== "analysing" || wave.launches > 0) throw impossible(wave, line);
    return evolveTests(wave, line);
  }
  switch (line.kind) {
    case "state":
      if (!mayMove(wave, line)) throw impossible(wave, line);
      return line.to === "analysing"
        ? toStep(wave, line.step ?? 0)
        : { ...ended(wave, line), state: line.to };
    case "noted":
      return line.what === "commit-refused" ? { ...wave, not_closed_in_git: true } : wave;
    case "foreign-change":
      return wave;
    case "checked":
      if (stepOf(wave) !== "objective" || awaited(wave)) throw impossible(wave, line);
      return { ...wave, checks: { ...wave.checks, [line.check]: line.answer } };
    case "created":
    case "statement-written":
      throw impossible(wave, line);
  }
}

const ended = (wave: Wave, { to, subject, why }: LineOf<"state">): Wave =>
  to === "closing" ? { ...wave, reason: subject ?? "", all_done: why === "runs-done" } : wave;

/** Forward, or back for a rework (WV-10). Another document begins with the last step. */
function toStep(wave: Wave, step: number): Wave {
  const now = { ...wave, state: "analysing", step } as const;
  const part = STEPS[step - 1];
  // The criteria may change: they are looked for again.
  const checks = step <= STEPS.indexOf("objective") + 1 ? {} : wave.checks;
  if (step <= wave.step && part) return { ...backTo(now, part), checks };
  return step === STEPS.length ? { ...now, readings: 0, earlier: {} } : now;
}

/** The table of spec-02, section 2: any other move is refused (WV-10). */
function mayMove(wave: Wave, { of, from, to, step = 0, result }: LineOf<"state">): boolean {
  if (of !== "wave" || from !== wave.state || isOver(wave)) return false;
  if (moving(wave) !== wave) return false;
  if (to === "closing") return from === "analysing" || from === "supervising";
  if (to === "supervising") return wave.step === STEPS.length && !wave.launch && !awaited(wave);
  if (to === "closed") return from === "closing" && result !== undefined;
  if (to !== "analysing" || from === "closing" || from === "supervising" || wave.launch || awaited(wave))
    return false;
  // Back only once its reader has spoken: within the same document.
  const first = stepOf(wave) === "roadmap" ? STEPS.length : 1;
  return step === wave.step + 1 || (reviewOf(wave) !== null && step >= first && step <= wave.step);
}
