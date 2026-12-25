// The working process (CG-B2): a program apart, started by `start`, the only one that decides and acts.
import { type Answered, Refusal, readGiven } from "../domain/index.ts";
import { answerOnce, endWith, readInput } from "../process/index.ts";
import { begin } from "./begin.ts";
import { work } from "./work.ts";

const answer = (what: Answered) => answerOnce(JSON.stringify(what));

const words = (error: unknown) => (error instanceof Error ? (error.stack ?? error.message) : String(error));

/** Before there is a journal, what goes wrong is said to `start`; afterwards, it is left on disk (DR-08). */
async function main(): Promise<void> {
  const begun = await begin(readGiven(await readInput())).catch((error: unknown) => {
    if (error instanceof Refusal) answer({ outcome: "refused", id: error.id, problems: [...error.problems] });
    else answer({ outcome: "defect", text: words(error) });
    return null;
  });
  if (!begun) return endWith(1);
  answer({ outcome: "accepted", top: begun.top, held: begun.held });
  try {
    await work(begun);
  } catch (error) {
    begun.journal.leaveDefect(words(error));
    endWith(1);
  }
}

await main();
