// The words quoted are looked for where they are said to be (CG-C1), and what no script can judge is shown to a reader
// (CG-C3).
import type { Around } from "./around.ts";
import { type Item, isConfirmed } from "./knowledge.ts";
import type { World } from "./learn.ts";
import { type Part, PLAN, STEPS } from "./line.ts";
import { AGAINST, GOES_AGAINST } from "./loop.ts";
import { decided, isDirection, type Question } from "./question.ts";
import { everyOne, type Named, type Statement, type Statements } from "./statements.ts";
import type { Known } from "./tests.ts";

/** What the script looks at to believe an agent. */
export interface Seen {
  readonly need: string;
  /** The text of a file of the project, or nothing. */
  readonly textOf: (path: string) => string | undefined;
  /** What the human answered (CG-64). Never a file: an agent may write one of any name. */
  readonly answers: readonly Question[];
  /** The knowledge, and what sets up Runizer or a harness: no task may name them (RN-30). */
  readonly closed: (path: string) => boolean;
  /** The items of knowledge. */
  readonly items: readonly Pick<Item, "id" | "verified">[];
  /** The tests that were not green before the work. */
  readonly known: Known | null;
  /** The names that the last pass of all the tests gave. */
  readonly tests?: readonly string[] | undefined;
  /** At a closing: what is false, and the runs that are done, one of which may be at fault. */
  readonly closing?: { readonly failures: readonly string[]; readonly done: readonly string[] } | undefined;
  /** For a retrospective; `strict` the first time only (RN-63). */
  readonly learn?: { readonly world: World; readonly strict: boolean } | undefined;
}

/** What a statement may come from, that is no statement: an item of knowledge, a test not green before (CG-C1). */
export const cited = ({ items, known }: Seen): Named[] =>
  [...items.map((one) => one.id), ...(known?.red ?? []), ...(known?.unstable ?? [])].map((id) => ({
    id,
    from: [],
  }));

/**
 * The items that a choice goes against, or that a design makes false. Confirmed by the human, one is asked (WV-26,
 * KN-33). In this work, "keep" holds for the item; "change" for the very choice that they read, in this run or before the
 * runs: neither another one, nor what comes from it.
 */
export function againstHuman(
  choices: Statements["D"],
  items_false: readonly string[],
  { items, answers }: Seen,
  /** The run of a wave that says it, and the one that it is a part of: what was settled there holds here. */
  runs: readonly (string | undefined)[],
): { readonly errors: readonly string[]; readonly instead?: string } {
  const errors = new Set<string>();
  const asked = new Map<string, string[]>();
  const named = (words: string) => {
    const names = words.split(/[^\p{L}\p{M}\p{N}/-]+/u);
    return items.filter(({ id }) => names.includes(id));
  };
  const look = (item: Seen["items"][number], one?: Statement<"D">, words = "") => {
    if (!isConfirmed(item)) return;
    const name = `\`${item.id}\``;
    const said = answers
      .filter(({ opened }) => opened.cause === AGAINST)
      .map(({ opened, closed }) => ({ opened, closed, lines: opened.why.split("\n") }))
      .filter(({ lines }) => lines[0]?.includes(name));
    // Its name may be another one: the choice is what it says.
    const isRead = (line: string) => !one || line.replace(/^D\d+, /, "").startsWith(asRead(one, name));
    const isHere = ({ opened }: Question) => opened.run === undefined || runs.includes(opened.run);
    if (said.some((all) => all.closed?.option === "change" && isHere(all) && all.lines.some(isRead))) return;
    const keeps = said.find(({ closed }) => closed?.option === "keep");
    if (keeps)
      errors.add(
        `${item.id}: the human keeps it (${keeps.opened.question}): choose what does not go against it`,
      );
    else if (one && one.text.length > LONGEST_READ)
      errors.add(
        `${one.id}: the human reads it whole, as it goes against ${item.id}: ${LONGEST_READ} characters at most`,
      );
    else
      asked.set(item.id, [
        ...(asked.get(item.id) ?? []),
        ...(one ? [`${one.id}, ${asRead(one, name)}${flat(words)}`] : []),
      ]);
  };
  for (const one of choices)
    for (const words of one.against) {
      const found = named(words);
      if (found.length === 0) errors.add(`${one.id}: against: no item of knowledge is named: ${words}`);
      for (const item of found) look(item, one, words);
    }
  for (const item of items_false.flatMap(named)) look(item);
  if (asked.size === 0) return { errors: [...errors] };
  const names = [...asked.keys()].map((id) => `\`${id}\``).join(", ");
  return {
    errors: [...errors],
    instead: [`${GOES_AGAINST}${names}`, ...[...asked.values()].flat()].join("\n"),
  };
}
/** As the question says it, and as it is found there again: whole, between quotes that it cannot close. */
const asRead = ({ text }: Statement<"D">, item: string): string =>
  `${JSON.stringify(flat(text))}, against ${item}: `;
const LONGEST_READ = 2000;

/** What the human answered with words of their own, that direct what comes after (WV-25): the rest is of whoever asked. */
export const inTheirWords = (one: Question): boolean => isDirection(one) && Boolean(one.closed?.words);
/** A fact that quotes such words, in an answer given once the runs had begun: the demands were written by then. */
export const askedSince = ({ sources }: Statement<"E">, { answers }: Seen): boolean =>
  sources.some(({ resource, quote = "" }) =>
    answers.some(
      (one) =>
        resource === `human:${one.opened.question}` &&
        one.opened.run !== undefined &&
        inTheirWords(one) &&
        flat(one.closed?.words ?? "").includes(flat(quote)),
    ),
  );

/** What is wrong in the sources of the demands and of the facts. */
export const withoutEvidence = ({ N, E }: Pick<Statements, "N" | "E">, seen: Seen): string[] => [
  ...N.filter(({ sources }) => sources.every(({ resource }) => resource.startsWith("command:"))).map(
    ({ id }) => `${id}: sources: a demand comes from human, or from a file: no command asks for anything`,
  ),
  ...[...N, ...E].flatMap((one) => unseen(one, seen)),
];

/** A quote is looked for whole, whatever its spaces and its lines. A command is run again once its reader has read it (CG-1A). */
function unseen({ id, sources }: Statement<"N" | "E">, { need, textOf, answers }: Seen): string[] {
  return sources.flatMap(({ resource, quote = "" }) => {
    const isIn = (text: string) => flat(text).includes(flat(quote));
    if (flat(quote) === "" && !resource.startsWith("command:"))
      return [`${id}: sources: quote is missing for ${resource}`];
    const missing = (where: string) => [`${id}: sources: these words are not in ${where}: ${quote}`];
    if (resource === "human") return isIn(need) ? [] : missing("the need");
    if (resource.startsWith("human:")) {
      const answer = answers.find(({ opened }) => `human:${opened.question}` === resource);
      return answer && isIn(decided(answer)) ? [] : missing(`the answer ${resource}`);
    }
    if (resource.startsWith("command:")) return [];
    if (!resource.startsWith("repo:"))
      return [
        `${id}: sources: resource: human, human:<question>, repo:<path> or command:<command>; found: ${resource}`,
      ];
    const path = resource.slice("repo:".length);
    const text = textOf(path);
    if (text === undefined)
      return [`${id}: sources: ${path} is not a text of the project; give the path of one file, alone`];
    return isIn(text) ? [] : missing(path);
  });
}
const flat = (text: string) => text.replace(/\s+/g, " ").trim();

/** Not refused: the reader judges it (CG-C3). */
export function doubts(
  results: { readonly [P in Part]?: { readonly statements: Statements } } & {
    readonly [P in "objective" | "needs"]?: { readonly fields: { readonly around: Around } };
  },
  need: string,
  /** What the tests passed at the start say of each criterion. */
  today: Readonly<Record<string, string>> = {},
  /** What the human answered here, in words of their own. */
  answers: readonly Question[] = [],
): string[] {
  const parts = [...STEPS, ...PLAN].flatMap((part) => results[part]?.statements ?? []);
  const of = <K extends keyof Statements>(kind: K) => parts.flatMap((one): Statements[K] => one[kind]);
  const around = [results.objective, results.needs].flatMap((one) => one?.fields.around ?? []);
  const cited = [...parts.flatMap(everyOne).flatMap((one) => one.from), ...around.flatMap((one) => one.by)];
  const quotes = of("N").flatMap((one) => one.sources.map(({ quote }) => flat(quote ?? "")));
  const sources = [...of("N"), ...of("E")].flatMap((one) => one.sources.map(({ resource }) => resource));
  const served = [
    ...of("T").flatMap(({ check }) => ("length" in check ? check : [])),
    ...of("I").flatMap((one) => one.from),
  ];
  return [
    ...[...of("U"), ...of("O"), ...of("D"), ...of("T")]
      .filter((one) => one.from.length === 0)
      .map((one) => `${one.id}: from is empty`),
    ...of("E")
      .filter((one) => !cited.includes(one.id))
      .map((one) => `${one.id} is used by nothing`),
    ...of("C")
      .filter((one) => today[one.id] === "already-true")
      .map((one) => `${one.id}: its test already passes today: would it see the work not done?`),
    ...of("K")
      .filter((one) => !served.includes(one.id))
      .map((one) => `${one.id}: no task makes this check true`),
    ...need
      .split(/(?<=[.!?])\s+|\n+/)
      .map(flat)
      .filter((one) => one && !quotes.some((quote) => quote && (quote.includes(one) || one.includes(quote))))
      .map((one) => `no demand quotes: "${one}"`),
    ...answers
      .map(({ opened }) => `human:${opened.question}`)
      .filter((one) => !sources.includes(one))
      .map((one) => `no statement quotes the answer ${one}: does it ask for something new?`),
  ];
}
