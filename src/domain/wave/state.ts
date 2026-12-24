// The state of a wave, computed from the lines alone (CG-01), and of whatever a journal holds.
import { type Line, type LineOf, STEPS, type WaveActivity } from "../line.ts";
import { type Common, evolveLoop, impossible, isOfLoop, isOver, newly } from "../loop.ts";
import { evolve as evolveRun, newRun, type Run } from "../run/state.ts";

export interface Wave extends Common {
  readonly what: "wave";
  /** The step that moves, or the last one that did: from 1 to 5, and 0 before the first. */
  readonly step: number;
  /** How many times the document of this step was read: one count for the first four (CG-47). */
  readonly readings: number;
  /** In a rework: what was accepted in the round before, for what is done again. */
  readonly earlier: Common["accepted"];
  /** All that the reworks have put aside since the start. */
  readonly replaced: readonly LineOf<"accepted">[];
  /** The roadmap was accepted: what follows is not delivered yet. */
  readonly ready: boolean;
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
    : { ...newly(line), what: "wave", step: 0, readings: 0, earlier: {}, replaced: [], ready: false };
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

function evolveWave(wave: Wave, line: Line): Wave {
  if (isOfLoop(line)) {
    if (line.kind === "launch-started" && line.activity !== awaited(wave)) throw impossible(wave, line);
    const read = line.kind === "accepted" && line.activity === reviewOf(wave);
    return { ...evolveLoop(wave, line), readings: wave.readings + (read ? 1 : 0) };
  }
  switch (line.kind) {
    case "state":
      if (!mayMove(wave, line)) throw impossible(wave, line);
      return line.to === "analysing"
        ? toStep(wave, line.step ?? 0)
        : { ...ended(wave, line), state: line.to };
    case "foreign-change":
    case "noted":
      return wave;
    // Nothing is tested nor committed before the runs.
    case "created":
    case "tests-started":
    case "tests-ended":
    case "checked":
    case "committed":
      throw impossible(wave, line);
  }
}

const ended = (wave: Wave, { to, subject, why }: LineOf<"state">): Wave =>
  to === "closing" ? { ...wave, reason: subject ?? "", ready: why === "not-delivered" } : wave;

/** Forward, or back for a rework: what follows is done again, and what it was is kept beside. */
function toStep(wave: Wave, step: number): Wave {
  const now = { ...wave, state: "analysing", step } as const;
  if (step > wave.step) return step === STEPS.length ? { ...now, readings: 0, earlier: {} } : now;
  const again: readonly (string | null)[] = [...STEPS.slice(step - 1), reviewOf(wave)];
  const part = (kept: boolean) =>
    Object.fromEntries(Object.entries(wave.accepted).filter(([name]) => again.includes(name) !== kept));
  const aside: Common["accepted"] = part(false);
  const replaced = [...wave.replaced, ...Object.values(aside)];
  return { ...now, accepted: part(true), earlier: aside, replaced };
}

/** The table of spec-02, section 2: any other move is refused (WV-10). */
function mayMove(wave: Wave, { of, from, to, step = 0, result }: LineOf<"state">): boolean {
  if (of !== "wave" || from !== wave.state || isOver(wave)) return false;
  if (to === "closing") return from === "analysing";
  if (to === "closed") return from === "closing" && result !== undefined;
  if (to !== "analysing" || from === "closing" || wave.launch || awaited(wave)) return false;
  // Back only once its reader has spoken: within the same document.
  const first = stepOf(wave) === "roadmap" ? STEPS.length : 1;
  return step === wave.step + 1 || (reviewOf(wave) !== null && step >= first && step <= wave.step);
}
