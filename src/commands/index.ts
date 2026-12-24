// What may be asked of Runizer (DR-0B).
import { type Given, type Line, type Problem, readAnswered, type State } from "../domain/index.ts";
import { Journal } from "../journal/index.ts";
import { now, random, startApart } from "../process/index.ts";
import { follow } from "../queries/index.ts";

/** The program of the working process, `.ts` here and `.js` once built. */
const ENGINE = new URL(
  `../engine/main${import.meta.url.slice(import.meta.url.lastIndexOf("."))}`,
  import.meta.url,
);

/** How a `start` ends (CG-B1). */
export type Outcome =
  | { readonly outcome: "refused"; readonly id: string; readonly problems: readonly Problem[] }
  /** `defect`: the work is over, but its page or its measures could not be written (DR-08). */
  | { readonly outcome: "ended"; readonly state: State; readonly defect: string | null }
  /** The work stopped before its end: `defect`, if it could say why. */
  | { readonly outcome: "stopped"; readonly state: State | null; readonly defect: string | null };

/** Starts a wave or a run alone, then follows it until nothing works any more. The work itself is apart (CG-B2). */
export async function start(given: Given, show: (line: Line) => void): Promise<Outcome> {
  const apart = await startApart(ENGINE, given.place, JSON.stringify(given));
  if ("words" in apart) return { outcome: "stopped", state: null, defect: apart.words || null };
  const answer = readAnswered(apart.answer);
  if (answer.outcome === "refused") return answer;
  if (answer.outcome === "defect") return { outcome: "stopped", state: null, defect: answer.text };
  const journal = new Journal(answer.folder, now);
  const { state, up_to, stopped } = await follow(journal, show);
  if (stopped) return { outcome: "stopped", state, defect: journal.defect ?? null };
  journal.addByCommand({ kind: "announced", token: random(4), up_to });
  return { outcome: "ended", state, defect: journal.defect ?? null };
}
