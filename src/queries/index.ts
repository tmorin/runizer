// What only shows. Nothing is written here (DR-0B).
import { dirname, join } from "node:path";
import {
  type Held,
  isAsking,
  isOver,
  isPaused,
  type Line,
  LOCAL,
  leavesNothing,
  moving,
  pausedBy,
  RESTORE,
  stateAfter,
} from "../domain/index.ts";
import { exists, lastWritten, names } from "../files/index.ts";
import { Journal, lockOf, works } from "../journal/index.ts";
import { now, sleep, stopwatch } from "../process/index.ts";

import { lastWords, statusOf } from "../report/index.ts";
import { asOutcome, type Followed, type Outcome, saidOf } from "./outcome.ts";

export { goesOn, lastWords, refused, whereIs } from "../report/index.ts";
export { HELP } from "./help.ts";
export { asOutcome, failed, type Outcome, saidOf, told, toldAfter } from "./outcome.ts";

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

/** Shows each line after `from` as it comes, until the working process is gone (CG-B1). At each look, look is called. */
export async function follow(
  top: string,
  journal: Journal,
  worker: Held,
  from: number,
  show: (line: Line) => void,
  look: () => void = () => undefined,
): Promise<Followed> {
  let up_to = from;
  for (;;) {
    look();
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

/** A harness may cut a call that is silent for too long: it is given a sign more often than that. */
const SIGN_EVERY_MS = 10 * 60_000;

/** Another work has written here since: the end of this one is no longer that of this folder. */
function followedBy(top: string, id: string): boolean {
  const waves = join(top, LOCAL, "waves");
  const written = (one: string) => lastWritten(join(waves, one, "next.json"));
  return names(waves).some((one) => written(one) > written(id));
}

/**
 * Waits for the work of this folder to stop, and only looks. It reads from the first line: a work already
 * stopped is said at once. `last`: the one that was followed here before, as a work that ended frees the folder.
 */
export async function awaitStop(
  place: string,
  last: { readonly top: string; readonly held: Held } | null,
  sign: (text: string) => void,
  cancelled: () => boolean,
): Promise<Outcome | string> {
  const work = workAt(place) ?? (last && !followedBy(last.top, last.held.wave) ? last : null);
  if (!work) return status(place);
  const { top, held } = work;
  const journal = new Journal(top, held.wave, now);
  const before = journal.read().lines;
  if (!works(top, held) && !stateAfter(before)) return status(place);
  let silent = stopwatch();
  const beat = (text: string) => {
    sign(text);
    silent = stopwatch();
  };
  // It waits for the harness, and this call with it: the sign holds its words (CG-92).
  if (works(top, held) && pausedBy(before)?.reason === "harness-unavailable") beat(status(place));
  const show = (line: Line) => {
    const text = line.n > (before.at(-1)?.n ?? 0) ? saidOf(line) : null;
    const waits = line.kind === "paused" && line.reason === "harness-unavailable";
    if (text !== null) beat(waits ? `${text}${lastWords(journal.words)}` : text);
  };
  const look = () => {
    if (cancelled()) throw new Error("the call was cancelled");
    if (silent() >= SIGN_EVERY_MS) beat(`${held.wave} works`);
  };
  return asOutcome(journal, await follow(top, journal, held, 0, show, look));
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
