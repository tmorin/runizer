// What only shows. Nothing is written here (DR-0B).
import { type Held, isOver, type Line, leavesNothing, type State, stateAfter } from "../domain/index.ts";
import { type Journal, lockOf, works } from "../journal/index.ts";
import { sleep } from "../process/index.ts";

export { ending, followed, refused, stopped, willDo } from "../report/index.ts";

/** How long a new line may wait before it is seen. */
const LOOK_EVERY_MS = 100;

export interface Followed {
  readonly state: State;
  readonly lines: readonly Line[];
  /** The working process is gone, and the work is not over. */
  readonly stopped: boolean;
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
      const unfinished = leavesNothing(state, lines) && lockOf(top)?.wave === worker.wave;
      return { state, lines, stopped: !isOver(state) || unfinished };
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
