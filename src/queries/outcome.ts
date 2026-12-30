// How a work was left, and the words for it: the same for every door (DR-0B).
import type { Line, Problem, State } from "../domain/index.ts";
import { awaited, ending, followed, paused, refused, stopped, willDo } from "../report/index.ts";

/** How a `start` ends (CG-B1). */
export type Outcome =
  | { readonly outcome: "refused"; readonly id: string; readonly problems: readonly Problem[] }
  /** `defect`: the work is over, but its page could not be written (DR-08). */
  | {
      readonly outcome: "ended";
      readonly state: State;
      readonly lines: readonly Line[];
      readonly defect: string | null;
      readonly words: string;
      readonly pushed: string;
    }
  | { readonly outcome: "question"; readonly state: State; readonly lines: readonly Line[] }
  | {
      readonly outcome: "paused";
      readonly state: State;
      readonly lines: readonly Line[];
      readonly words: string;
    }
  /** The work stopped before its end: `defect`, if it could say why. */
  | { readonly outcome: "stopped"; readonly state: State | null; readonly defect: string | null };

export function told(outcome: Outcome): string {
  if (outcome.outcome === "refused") return refused(outcome.id, outcome.problems);
  if (outcome.outcome === "ended")
    return ending(outcome.state, outcome.lines, outcome.defect, outcome.words, outcome.pushed);
  if (outcome.outcome === "question") return awaited(outcome.state, outcome.lines);
  if (outcome.outcome === "paused") return paused(outcome.state, outcome.lines, outcome.words);
  return stopped(outcome.state, outcome.defect);
}

/** What is said of a line as it comes, if anything. */
export const saidOf = (line: Line): string | null =>
  line.kind === "created" ? willDo(line) : followed(line);
