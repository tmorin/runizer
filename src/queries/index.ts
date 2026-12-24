// What only shows. Nothing is written here (DR-0B).
import { isOver, type Line, type State, stateAfter } from "../domain/index.ts";
import type { Journal } from "../journal/index.ts";
import { isAlive, sleep } from "../process/index.ts";

export { ending, followed, refused, stopped, willDo } from "../report/index.ts";

/** How long a new line may wait before it is seen. */
const LOOK_EVERY_MS = 100;
/** How long a working process may take to say that it is there. */
const COMES_WITHIN_MS = 5000;

export interface Followed {
  readonly state: State;
  /** The last line seen. */
  readonly up_to: number;
  /** The working process is gone, and the work is not over. */
  readonly stopped: boolean;
}

/** Shows each line as it comes, until nothing works any more (CG-B1). */
export async function follow(journal: Journal, show: (line: Line) => void): Promise<Followed> {
  let up_to = 0;
  for (let waited = 0; ; waited += LOOK_EVERY_MS) {
    // The process is looked at before the lines: what it wrote just before its end is still seen.
    const before = stateAfter(journal.read().lines);
    const gone = !before?.worker || !isAlive(before.worker);
    const { lines } = journal.read();
    for (const line of lines.filter((one) => one.n > up_to)) show(line);
    up_to = lines.at(-1)?.n ?? up_to;
    const state = stateAfter(lines);
    const never = state?.worker === null && !isOver(state) && waited > COMES_WITHIN_MS;
    // Another one may have come between the two readings.
    const same = state?.worker?.pid === before?.worker?.pid;
    if (state && gone && same && (state.worker !== null || isOver(state) || never))
      return { state, up_to, stopped: !isOver(state) };
    await sleep(LOOK_EVERY_MS);
  }
}
