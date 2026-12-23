// What only shows. Nothing is written here (DR-0B).
import { isOver, type Line, type Run, stateAfter } from "../domain/index.ts";
import type { Journal } from "../journal/index.ts";
import { isAlive, sleep } from "../process/index.ts";

export { ending, followed, refused, stopped, willDo } from "../report/index.ts";

/** How long a new line may wait before it is seen. */
const LOOK_EVERY_MS = 100;
/** How long a working process may take to say that it is there. */
const COMES_WITHIN_MS = 5000;

export interface Followed {
  readonly run: Run;
  /** The last line seen. */
  readonly up_to: number;
  /** The working process is gone, and the run is not over. */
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
    const run = stateAfter(lines);
    const never = run?.worker === null && !isOver(run) && waited > COMES_WITHIN_MS;
    // Another one may have come between the two readings.
    const same = run?.worker?.pid === before?.worker?.pid;
    if (run && gone && same && (run.worker !== null || isOver(run) || never))
      return { run, up_to, stopped: !isOver(run) };
    await sleep(LOOK_EVERY_MS);
  }
}
