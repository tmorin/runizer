// The state of a wave, computed from the lines alone (CG-01), and of whatever a journal holds.
import { type Line, type LineOf, STEPS } from "../line.ts";
import { type Common, evolveLoop, impossible, isOfLoop, isOver, newly } from "../loop.ts";
import { evolve as evolveRun, newRun, type Run } from "../run/state.ts";

export interface Wave extends Common {
  readonly what: "wave";
  /** The step that moves, or the last one that did: from 1 to 5, and 0 before the first. */
  readonly step: number;
}
/** What one journal holds: a run alone, or a wave. */
export type State = Run | Wave;

export function stateAfter(lines: readonly Line[]): State | null {
  return lines.reduce<State | null>(evolve, null);
}

function evolve(state: State | null, line: Line): State {
  if (state) return state.what === "run" ? evolveRun(state, line) : evolveWave(state, line);
  if (line.kind !== "created") throw new Error(`line ${line.n}: ${line.kind} before the journal is created`);
  return line.what === "run" ? newRun(line) : { ...newly(line), what: "wave", step: 0 };
}

export const stepOf = ({ step }: Wave) => STEPS[step - 1];

function evolveWave(wave: Wave, line: Line): Wave {
  if (isOfLoop(line)) {
    if (line.kind === "launch-started" && (wave.state !== "analysing" || line.activity !== stepOf(wave)))
      throw impossible(wave, line);
    return evolveLoop(wave, line);
  }
  switch (line.kind) {
    case "state":
      if (!mayMove(wave, line)) throw impossible(wave, line);
      return {
        ...wave,
        state: line.to,
        step: line.step ?? wave.step,
        reason: line.to === "closing" ? (line.subject ?? "") : wave.reason,
      };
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

/** The table of spec-02, section 2: any other move is refused (WV-10). */
function mayMove(wave: Wave, { of, from, to, step, result }: LineOf<"state">): boolean {
  if (of !== "wave" || from !== wave.state) return false;
  const now = stepOf(wave);
  if (to === "analysing")
    return (
      !isOver(wave) &&
      from !== "closing" &&
      step === wave.step + 1 &&
      (!now || wave.accepted[now] !== undefined)
    );
  if (to === "closing") return from === "analysing";
  return to === "closed" && from === "closing" && result !== undefined;
}
