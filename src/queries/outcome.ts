// How a work was left, and the words for it: the same for every door (DR-0B).
import { actionUnder, type Line, moving, type Problem, type State } from "../domain/index.ts";
import { readEnd } from "../files/index.ts";
import type { Journal } from "../journal/index.ts";
import { awaited, ending, paused, refused, saidAgain, stopped } from "../report/index.ts";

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
  | {
      readonly outcome: "question";
      readonly state: State;
      readonly lines: readonly Line[];
      readonly printed: Printed;
    }
  | {
      readonly outcome: "paused";
      readonly state: State;
      readonly lines: readonly Line[];
      readonly words: string;
    }
  /** The work stopped before its end: `defect`, if it could say why. */
  | {
      readonly outcome: "stopped";
      readonly state: State | null;
      readonly defect: string | null;
      readonly left?: readonly string[];
    };

/** What the action printed that the question is about, its end: `null`, not on this machine; nothing if it is about none. */
type Printed = string | null | undefined;
const PRINTED_MOST = 1000;
export function printedBy(journal: Journal, state: State | null): Printed {
  const now = state && moving(state);
  const about = now?.what === "run" ? actionUnder(now) : null;
  return about ? (readEnd(journal.outputOf(about.n), PRINTED_MOST) ?? null) : undefined;
}

/** A working process is gone: how it left its work. */
export interface Followed {
  readonly state: State;
  readonly lines: readonly Line[];
  /** `cut`: its work is not over, and nothing says why. */
  readonly how: "over" | "question" | "paused" | "cut";
  /** The processes of what cannot be undone that it left moving. */
  readonly left: readonly string[];
}

export function asOutcome(journal: Journal, { state, lines, how, left }: Followed): Outcome {
  if (how === "question") return { outcome: "question", state, lines, printed: printedBy(journal, state) };
  if (how === "paused") return { outcome: "paused", state, lines, words: journal.words };
  if (how === "cut") return { outcome: "stopped", state, defect: journal.defect ?? null, left };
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
  if (outcome.outcome === "question") return awaited(outcome.state, outcome.lines, outcome.printed);
  if (outcome.outcome === "paused") return paused(outcome.state, outcome.lines, outcome.words);
  return stopped(outcome.state, outcome.defect, outcome.left);
}

/** For who did not read the lines as they came: at the end, some are said again before it (CG-94). */
export const toldAfter = (outcome: Outcome): string =>
  [...(outcome.outcome === "ended" ? saidAgain(outcome.lines) : []), told(outcome)].join("\n");
