// What may be asked of Runizer (DR-0B).
import {
  filesAtStop,
  type Given,
  type Held,
  isAsking,
  KNOWLEDGE,
  type Line,
  moving,
  readAnswered,
  stateAfter,
} from "../domain/index.ts";
import { Journal, works } from "../journal/index.ts";
import { settleItem } from "../knowledge/index.ts";
import { askToPause, isAlive, isInside, isTyped, now, startApart } from "../process/index.ts";
import {
  asOutcome,
  follow,
  goesOn,
  lastWords,
  leftOf,
  type Outcome,
  topAt,
  whereIs,
  workAt,
} from "../queries/index.ts";

export { neverTyped } from "../process/index.ts";

/** The program of the working process, `.ts` here and `.js` once built. */
const ENGINE = new URL(
  `../engine/main${import.meta.url.slice(import.meta.url.lastIndexOf("."))}`,
  import.meta.url,
);

/** A new work, as a door was asked for it, or what is wrong in that. Without a need, none: a cost is then the new limit. */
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
): Pick<Given, "asked" | "limit"> | { readonly wrong: string } {
  if (need === undefined && (run || title !== undefined))
    return { wrong: "--run and --title go with a need" };
  if (cost !== undefined && !(cost > 0 && Number.isFinite(cost)))
    return { wrong: "--cost is a number of dollars above 0" };
  if (need === undefined)
    return { asked: null, limit: cost === undefined ? null : { total: cost, by: came() } };
  return {
    asked: { what: run ? "run" : "wave", need, title: title ?? null, cost: cost ?? null },
    limit: null,
  };
}

/** A working process that has taken what was given, and works. */
export interface Began {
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
export async function begin(given: Given): Promise<Began | Outcome> {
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

function goingOn(
  given: Given,
  journal: Journal,
  said: { top: string; from: number; goes_on: boolean; held: Held },
) {
  if (given.asked) return null;
  if (given.close) return `${said.held.wave} is being closed.`;
  const before = journal.read().lines.filter((one) => one.n <= said.from);
  const state = stateAfter(before);
  if (state && isAsking(moving(state)) && !given.answer) return null;
  return said.goes_on
    ? goesOn(said.held.wave, before, leftOf(said.top, said.held.wave, before))
    : `${said.held.wave} works: followed here.`;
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
export const answering = (place: string, given: Omit<NonNullable<Given["answer"]>, "by">): Given => ({
  place,
  asked: null,
  close: null,
  limit: null,
  answer: { ...given, by: came() },
});
const came = () => (isTyped() ? "typed" : "passed-on");

/** What moves is stopped first: then a program may close (CG-B4, WV-13). */
export async function closing(place: string): Promise<Given | Outcome> {
  const work = workAt(place);
  if (!work) return no("CG-B4", "Nothing to close in this folder", 'runizer start "<what you need>"');
  if (works(work.top, work.held)) {
    const paused = await pause(place);
    if (paused.outcome === "refused") return paused;
  }
  return { place, asked: null, answer: null, limit: null, close: came() };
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

/** The human confirms an item of knowledge, or removes one, a rule for instance: nobody types it for them (KN-54). */
export function settle(place: string, does: "confirm" | "remove", item: string): Outcome | string {
  const inside = fromInside(place);
  if (inside) return inside;
  const type_this = `runizer ${does} ${item}`;
  if (!isTyped())
    return no("CG-67", "Only the human says it, in a terminal: an assistant does not", type_this);
  const top = topAt(place);
  if (!top) return no("CG-B6", `${place} is not in a project followed by git`, "Type it in the project");
  const work = workAt(place);
  // What changes there during a launch is put back (KN-20).
  if (work && works(work.top, work.held))
    return no("KN-54", `${work.held.wave} works in this folder`, `runizer pause, then ${type_this}`);
  // After a cut, the next start puts the files back (CG-90); after a line of stop, what the human changes stays (CG-89).
  if (work && !filesAtStop(new Journal(work.top, work.held.wave, now).read().lines))
    return no(
      "KN-54",
      `${work.held.wave} was cut, and the next start puts back what is changed before it`,
      `runizer start, and once it stops or ends, ${type_this}`,
    );
  const wrong = settleItem(top, item, does, now());
  if (wrong) return no("KN-54", wrong, `ls ${KNOWLEDGE}`);
  const path = `${KNOWLEDGE}/${item}.md`;
  // A commit now would move the project away from the work (CG-91).
  const when = work ? `Once ${work.held.wave} is over, commit it` : "Commit it";
  return `${does === "confirm" ? "Confirmed" : "Removed"}: ${path}. ${when}, for the next works to know:
  git add -A -- ${path} && git commit -m "docs: ${does} ${item}" -- ${path}`;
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
