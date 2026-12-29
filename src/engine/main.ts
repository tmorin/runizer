// The working process (CG-B2): a program apart, started by `start`, the only one that decides and acts.
import { type Answered, Refusal, readGiven } from "../domain/index.ts";
import { signOfLife } from "../journal/index.ts";
import { answerOnce, endWith, everyMinute, PauseAsked, pauseWhenAsked, readInput } from "../process/index.ts";
import { begin } from "./begin.ts";
import { keepOurs, tell } from "./compare.ts";
import { mend, pauseAsked, work } from "./work.ts";

const answer = (what: Answered) => answerOnce(JSON.stringify(what));

const words = (error: unknown) => (error instanceof Error ? (error.stack ?? error.message) : String(error));

/** Before there is a journal, what goes wrong is said to `start`; afterwards, it is left on disk (DR-08). */
async function main(): Promise<void> {
  pauseWhenAsked();
  const started = await begin(readGiven(await readInput())).catch((error: unknown) => {
    if (error instanceof Refusal) answer({ outcome: "refused", id: error.id, problems: [...error.problems] });
    else answer({ outcome: "defect", text: words(error) });
    return null;
  });
  if (!started) return endWith(1);
  const { begun, from } = started;
  answer({ outcome: "accepted", top: begun.top, held: begun.held, from, goes_on: "journal" in begun });
  if (!("journal" in begun)) return;
  everyMinute(() => signOfLife(begun.top, begun.held));
  try {
    if (from > 0 && !(await mend(begun))) return;
    await work(begun).catch((error: unknown) => {
      if (error instanceof PauseAsked) return pauseAsked(begun);
      throw error;
    });
  } catch (error) {
    begun.journal.leaveDefect(words(error));
    keepOurs(begun);
    await tell(begun, "defect");
    endWith(1);
  }
}

await main();
