// What may be asked of Runizer (DR-0B).
import {
  type Given,
  isAsking,
  type Line,
  moving,
  type Problem,
  readAnswered,
  type State,
  stateAfter,
} from "../domain/index.ts";
import { Journal, works } from "../journal/index.ts";
import { askToPause, isAlive, isInside, isTyped, now, startApart } from "../process/index.ts";
import { type Followed, follow, goesOn, lastWords, whereIs, workAt } from "../queries/index.ts";

/** The program of the working process, `.ts` here and `.js` once built. */
const ENGINE = new URL(
  `../engine/main${import.meta.url.slice(import.meta.url.lastIndexOf("."))}`,
  import.meta.url,
);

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

/** Starts a work, or goes on with the one that is there, with the answer that it waited for if there is one, then follows it until nothing works any more. The work itself is apart (CG-B2). */
export async function start(
  given: Given,
  show: (line: Line) => void,
  say: (text: string) => void,
): Promise<Outcome> {
  const inside = fromInside(given.place);
  if (inside) return inside;
  const apart = await startApart(ENGINE, given.place, JSON.stringify(given));
  if ("words" in apart) return { outcome: "stopped", state: null, defect: apart.words || null };
  const said = readAnswered(apart.answer);
  if (said.outcome === "refused") return said;
  if (said.outcome === "defect") return { outcome: "stopped", state: null, defect: said.text };
  const journal = new Journal(said.top, said.held.wave, now);
  if (!given.asked) {
    const before = journal.read().lines.filter((one) => one.n <= said.from);
    const state = stateAfter(before);
    const waits = state && isAsking(moving(state)) && !given.answer;
    if (!waits)
      say(said.goes_on ? goesOn(said.held.wave, before) : `${said.held.wave} works: followed here.`);
  }
  const tell = (line: Line) => {
    show(line);
    // Nobody types anything: these words are all that says how long it may last (CG-92).
    if (line.kind === "paused" && line.reason === "harness-unavailable") say(lastWords(journal.words).trim());
  };
  return asOutcome(journal, await follow(said.top, journal, said.held, said.from, tell));
}

/** Gives the answer to the program that goes on with the work (CG-64, CG-B4). */
export const answer = (
  place: string,
  given: Omit<NonNullable<Given["answer"]>, "by">,
  show: (line: Line) => void,
  say: (text: string) => void,
): Promise<Outcome> =>
  start({ place, asked: null, close: null, answer: { ...given, by: came() } }, show, say);
const came = () => (isTyped() ? "typed" : "passed-on");

/** Closes the work: what moves is stopped first, then what is not finished is put aside (CG-B4, WV-13). */
export async function close(
  place: string,
  show: (line: Line) => void,
  say: (text: string) => void,
): Promise<Outcome> {
  const work = workAt(place);
  if (!work) return no("CG-B4", "Nothing to close in this folder", 'runizer start "<what you need>"');
  if (works(work.top, work.held)) {
    const paused = await pause(place);
    if (paused.outcome === "refused") return paused;
  }
  return start({ place, asked: null, answer: null, close: came() }, show, say);
}

function asOutcome(journal: Journal, { state, lines, how }: Followed): Outcome {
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

/** Stops the work that moves, and waits until its process has ended (CG-93). */
export async function pause(place: string): Promise<Outcome> {
  const inside = fromInside(place);
  if (inside) return inside;
  const work = workAt(place);
  if (!work) return no("CG-B4", "Nothing works in this folder", 'runizer start "<what you need>"');
  const { top, held } = work;
  const journal = new Journal(top, held.wave, now);
  if (!works(top, held)) {
    const state = stateAfter(journal.read().lines);
    const where = state ? `, ${whereIs(state)}` : "";
    return no("CG-B4", `${held.wave} does not move${where}`, "runizer start, without a need");
  }
  if (isAlive(held) === null) return no("CG-B4", `${held.wave} works in another container`, "Type it there");
  askToPause(held);
  return asOutcome(journal, await follow(top, journal, held, 0, () => undefined));
}

const no = (id: string, found: string, type_this: string): Outcome => ({
  outcome: "refused",
  id,
  problems: [{ found, type_this }],
});

/** An agent does not drive the work it works for (CG-96). Elsewhere it may: the tests of Runizer start Runizer. */
function fromInside(place: string): Outcome | null {
  const work = workAt(place);
  if (!work || !isInside(work.top, work.held.wave)) return null;
  return no(
    "CG-96",
    `This command comes from inside a launch of ${work.held.wave}`,
    "Give your result: the work goes on by itself",
  );
}
