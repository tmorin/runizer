// How a work was left, and the words for it: the same for every door (DR-0B).
import type { Line, Problem, State } from "../domain/index.ts";
import type { Journal } from "../journal/index.ts";
import { awaited, ending, followed, paused, refused, saidAgain, stopped, willDo } from "../report/index.ts";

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

/** A working process is gone: how it left its work. */
export interface Followed {
  readonly state: State;
  readonly lines: readonly Line[];
  /** `cut`: its work is not over, and nothing says why. */
  readonly how: "over" | "question" | "paused" | "cut";
}

export function asOutcome(journal: Journal, { state, lines, how }: Followed): Outcome {
  if (how === "question") return { outcome: "question", state, lines };
  if (how === "paused") return { outcome: "paused", state, lines, words: journal.words };
  if (how === "cut") return { outcome: "stopped", state, defect: journal.defect ?? null };
  return {
    outcome: "ended",
    state,
    lines,
    defect: journal.defect ?? null,
    words: journal.words,
    pushed: journal.pushed,
  };
}

/** Refused, cut, or with a defect: the call did not do well. */
export const failed = (outcome: Outcome): boolean =>
  outcome.outcome === "refused" ||
  outcome.outcome === "stopped" ||
  ("defect" in outcome && outcome.defect !== null);

export function told(outcome: Outcome): string {
  if (outcome.outcome === "refused") return refused(outcome.id, outcome.problems);
  if (outcome.outcome === "ended")
    return ending(outcome.state, outcome.lines, outcome.defect, outcome.words, outcome.pushed);
  if (outcome.outcome === "question") return awaited(outcome.state, outcome.lines);
  if (outcome.outcome === "paused") return paused(outcome.state, outcome.lines, outcome.words);
  return stopped(outcome.state, outcome.defect);
}

/** For who did not read the lines as they came: at the end, some are said again before it (CG-94). */
export const toldAfter = (outcome: Outcome): string =>
  [...(outcome.outcome === "ended" ? saidAgain(outcome.lines) : []), told(outcome)].join("\n");

/** What is said of a line as it comes, if anything. */
export const saidOf = (line: Line): string | null =>
  line.kind === "created" ? willDo(line) : followed(line);
