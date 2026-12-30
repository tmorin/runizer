// What may be asked of Runizer (DR-0B).
import {
  type Given,
  type Held,
  isAsking,
  type Line,
  moving,
  readAnswered,
  stateAfter,
} from "../domain/index.ts";
import { Journal, works } from "../journal/index.ts";
import { askToPause, isAlive, isInside, isTyped, now, startApart } from "../process/index.ts";
import { type Followed, follow, goesOn, lastWords, type Outcome, whereIs, workAt } from "../queries/index.ts";

/** The program of the working process, `.ts` here and `.js` once built. */
const ENGINE = new URL(
  `../engine/main${import.meta.url.slice(import.meta.url.lastIndexOf("."))}`,
  import.meta.url,
);

/** A new work, as a door was asked for it, or what is wrong in that. Without a need, none. */
export function askedFor(
  need: string | undefined,
  {
    run,
    title,
    cost,
  }: {
    readonly run?: boolean | undefined;
    readonly title?: string | undefined;
    readonly cost?: number | undefined;
  },
): { readonly asked: Given["asked"] } | { readonly wrong: string } {
  if (need === undefined && (run || title !== undefined || cost !== undefined))
    return { wrong: "--run, --title and --cost go with a need" };
  if (cost !== undefined && !(cost > 0 && Number.isFinite(cost)))
    return { wrong: "--cost is a number of dollars above 0" };
  if (need === undefined) return { asked: null };
  return { asked: { what: run ? "run" : "wave", need, title: title ?? null, cost: cost ?? null } };
}

/** A working process that has taken what was given, and works. */
interface Began {
  readonly outcome: "began";
  readonly top: string;
  readonly held: Held;
  readonly journal: Journal;
  /** The number of the last line written before it. */
  readonly from: number;
  /** What is said of a work that was there already. */
  readonly goes_on: string | null;
}

/** Starts a work, or goes on with the one that is there, with the answer that it waited for if there is one. The work itself is apart (CG-B2). */
async function begin(given: Given): Promise<Began | Outcome> {
  const inside = fromInside(given.place);
  if (inside) return inside;
  const apart = await startApart(ENGINE, given.place, JSON.stringify(given));
  if ("words" in apart) return { outcome: "stopped", state: null, defect: apart.words || null };
  const said = readAnswered(apart.answer);
  if (said.outcome === "refused") return said;
  if (said.outcome === "defect") return { outcome: "stopped", state: null, defect: said.text };
  const { top, held, from } = said;
  const journal = new Journal(top, held.wave, now);
  return { outcome: "began", top, held, journal, from, goes_on: goingOn(given, journal, said) };
}

function goingOn(given: Given, journal: Journal, said: { from: number; goes_on: boolean; held: Held }) {
  if (given.asked) return null;
  const before = journal.read().lines.filter((one) => one.n <= said.from);
  const state = stateAfter(before);
  if (state && isAsking(moving(state)) && !given.answer) return null;
  return said.goes_on ? goesOn(said.held.wave, before) : `${said.held.wave} works: followed here.`;
}

/** Begins, then follows until nothing works any more. */
export async function start(
  given: Given,
  show: (line: Line) => void,
  say: (text: string) => void,
): Promise<Outcome> {
  const began = await begin(given);
  if (began.outcome !== "began") return began;
  const { top, held, journal, from, goes_on } = began;
  if (goes_on !== null) say(goes_on);
  const tell = (line: Line) => {
    show(line);
    // Nobody types anything: these words are all that says how long it may last (CG-92).
    if (line.kind === "paused" && line.reason === "harness-unavailable") say(lastWords(journal.words).trim());
  };
  return asOutcome(journal, await follow(top, journal, held, from, tell));
}

/** An answer, as it is given to the program that goes on with the work (CG-64, CG-B4). */
const answering = (place: string, given: Omit<NonNullable<Given["answer"]>, "by">): Given => ({
  place,
  asked: null,
  close: null,
  answer: { ...given, by: came() },
});
const came = () => (isTyped() ? "typed" : "passed-on");

/** What moves is stopped first: then a program may close (CG-B4, WV-13). */
async function closing(place: string): Promise<Given | Outcome> {
  const work = workAt(place);
  if (!work) return no("CG-B4", "Nothing to close in this folder", 'runizer start "<what you need>"');
  if (works(work.top, work.held)) {
    const paused = await pause(place);
    if (paused.outcome === "refused") return paused;
  }
  return { place, asked: null, answer: null, close: came() };
}

export const answer = (
  place: string,
  given: Omit<NonNullable<Given["answer"]>, "by">,
  show: (line: Line) => void,
  say: (text: string) => void,
): Promise<Outcome> => start(answering(place, given), show, say);

/** Closes the work: what is not finished is put aside. */
export async function close(
  place: string,
  show: (line: Line) => void,
  say: (text: string) => void,
): Promise<Outcome> {
  const given = await closing(place);
  return "outcome" in given ? given : start(given, show, say);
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
