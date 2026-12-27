// What only shows. Nothing is written here (DR-0B).
import { dirname, join } from "node:path";
import {
  type Held,
  isAsking,
  isOver,
  isPaused,
  type Line,
  leavesNothing,
  moving,
  RESTORE,
  type State,
  stateAfter,
} from "../domain/index.ts";
import { exists } from "../files/index.ts";
import { Journal, lockOf, works } from "../journal/index.ts";
import { now, sleep } from "../process/index.ts";

import { statusOf } from "../report/index.ts";

export {
  awaited,
  ending,
  followed,
  goesOn,
  lastWords,
  paused,
  refused,
  stopped,
  whereIs,
  willDo,
} from "../report/index.ts";

/** How long a new line may wait before it is seen. */
const LOOK_EVERY_MS = 100;

/** The work of the project where a command is typed. Another project inside it has its own (CG-06). */
export function workAt(place: string): { readonly top: string; readonly held: Held } | null {
  if (exists(join(place, ".git"))) {
    const held = lockOf(place);
    return held && { top: place, held };
  }
  return dirname(place) === place ? null : workAt(dirname(place));
}

/** Where the work is, and what to type (CG-B3). */
export function status(place: string): string {
  const work = workAt(place);
  if (!work) return statusOf(null);
  const { top, held } = work;
  const journal = new Journal(top, held.wave, now);
  const { lines } = journal.read();
  const defect = journal.defect ?? null;
  return statusOf({ id: held.wave, lines, works: works(top, held), defect, words: journal.words });
}

export interface Followed {
  readonly state: State;
  readonly lines: readonly Line[];
  /** The working process is gone. `cut`: its work is not over, and nothing says why. */
  readonly how: "over" | "question" | "paused" | "cut";
}

/** Shows each line after `from` as it comes, until the working process is gone (CG-B1). */
export async function follow(
  top: string,
  journal: Journal,
  worker: Held,
  from: number,
  show: (line: Line) => void,
): Promise<Followed> {
  let up_to = from;
  for (;;) {
    // The process is looked at before the lines: what it wrote just before its end is still seen.
    const gone = !works(top, worker);
    const lines = linesOf(journal, gone);
    if (!lines) {
      await sleep(LOOK_EVERY_MS);
      continue;
    }
    for (const line of lines.filter((one) => one.n > up_to)) show(line);
    up_to = lines.at(-1)?.n ?? up_to;
    const state = stateAfter(lines);
    // Its last line comes before its commit: once all is done, it has also freed the folder.
    if (state && gone) {
      const kept = leavesNothing(state, lines) && lockOf(top)?.wave === worker.wave;
      const unfinished = kept || exists(join(top, RESTORE));
      const over = isOver(state) && !unfinished;
      if (isAsking(moving(state))) return { state, lines, how: "question" };
      return { state, lines, how: over ? "over" : isPaused(lines) && up_to > from ? "paused" : "cut" };
    }
    await sleep(LOOK_EVERY_MS);
  }
}

/** While somebody else's line is in the journal, nothing is shown: the working process is about to take it out (FM-53). */
function linesOf(journal: Journal, gone: boolean): readonly Line[] | null {
  try {
    return journal.read().lines;
  } catch (error) {
    if (gone) throw error;
    return null;
  }
}
