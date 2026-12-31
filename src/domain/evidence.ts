// The words quoted are looked for where they are said to be (CG-C1), and what no script can judge is shown to a reader
// (CG-C3).
import type { Around } from "./around.ts";
import type { World } from "./learn.ts";
import { type Part, PLAN, STEPS } from "./line.ts";
import { everyOne, type Named, type Statement, type Statements } from "./statements.ts";
import type { Known } from "./tests.ts";

/** What the script looks at to believe an agent. */
export interface Seen {
  readonly need: string;
  /** The text of a file of the project, or nothing. */
  readonly textOf: (path: string) => string | undefined;
  /** What the human answered to a question, by its name (CG-64). Never a file: an agent may write one of any name. */
  readonly answerOf: (question: string) => string | undefined;
  /** The knowledge, and what sets up Runizer or a harness: no task may name them (RN-30). */
  readonly closed: (path: string) => boolean;
  /** The names of the items of knowledge. */
  readonly items: readonly string[];
  /** The tests that were not green before the work. */
  readonly known: Known | null;
  /** For a retrospective; `strict` the first time only (RN-63). */
  readonly learn?: { readonly world: World; readonly strict: boolean } | undefined;
}

/** What a statement may come from, that is no statement: an item of knowledge, a test not green before (CG-C1). */
export const cited = ({ items, known }: Seen): Named[] =>
  [...items, ...(known?.red ?? []), ...(known?.unstable ?? [])].map((id) => ({ id, from: [] }));

/** What is wrong in the sources of the demands and of the facts. */
export const withoutEvidence = ({ N, E }: Pick<Statements, "N" | "E">, seen: Seen): string[] => [
  ...N.filter(({ sources }) => sources.every(({ resource }) => resource.startsWith("command:"))).map(
    ({ id }) => `${id}: sources: a demand comes from human, or from a file: no command asks for anything`,
  ),
  ...[...N, ...E].flatMap((one) => unseen(one, seen)),
];

/** A quote is looked for whole, whatever its spaces and its lines. A command is run again once its reader has read it (CG-1A). */
function unseen({ id, sources }: Statement<"N" | "E">, { need, textOf, answerOf }: Seen): string[] {
  return sources.flatMap(({ resource, quote = "" }) => {
    const isIn = (text: string) => flat(text).includes(flat(quote));
    if (flat(quote) === "" && !resource.startsWith("command:"))
      return [`${id}: sources: quote is missing for ${resource}`];
    const missing = (where: string) => [`${id}: sources: these words are not in ${where}: ${quote}`];
    if (resource === "human") return isIn(need) ? [] : missing("the need");
    if (resource.startsWith("human:"))
      return isIn(answerOf(resource.slice("human:".length)) ?? "") ? [] : missing(`the answer ${resource}`);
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
): string[] {
  const parts = [...STEPS, ...PLAN].flatMap((part) => results[part]?.statements ?? []);
  const of = <K extends keyof Statements>(kind: K) => parts.flatMap((one): Statements[K] => one[kind]);
  const around = [results.objective, results.needs].flatMap((one) => one?.fields.around ?? []);
  const cited = [...parts.flatMap(everyOne).flatMap((one) => one.from), ...around.flatMap((one) => one.by)];
  const quotes = of("N").flatMap((one) => one.sources.map(({ quote }) => flat(quote ?? "")));
  const served = of("T").flatMap(({ check }) => ("length" in check ? check : []));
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
  ];
}
