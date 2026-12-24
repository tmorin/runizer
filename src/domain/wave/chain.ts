// What the script sees by itself in a step of a wave, before a reader is paid (spec-02, sections 3 and 4; CG-C1), and
// what it only shows to that reader (CG-C3).
import { STEPS, type WaveActivity } from "../line.ts";
import {
  brokenLinks,
  everyOne,
  leadsTo,
  type Named,
  NO_DEMAND,
  namesTwice,
  nobodyAsked,
  type Statement,
} from "../statements.ts";
import type { Results } from "./judge.ts";
import type { Step } from "./steps.ts";

/** Where the words quoted are looked for. */
export interface Quoted {
  readonly need: string;
  /** The text of a file of the project, or nothing. */
  readonly textOf: (path: string) => string | undefined;
}

const REFUSED: {
  readonly [A in WaveActivity]?: (mine: Step<A>, before: Results, seen: Quoted) => string[];
} = {
  findings: ({ statements: { N, E } }, _, seen) => [
    ...none(N, NO_DEMAND),
    ...N.filter(({ sources }) => sources.every(({ resource }) => resource.startsWith("command:"))).map(
      ({ id }) => `${id}: sources: a demand comes from human, or from a file: no command asks for anything`,
    ),
    ...[...N, ...E].flatMap((one) => unseen(one, seen)),
  ],
  cause: ({ statements: { U, E } }, _, seen) => [
    ...none(U, "no cause (U)"),
    ...E.flatMap((one) => unseen(one, seen)),
  ],
  objective: ({ statements: { C, X, D }, fields }, { findings }) => {
    const N = findings?.statements.N ?? [];
    return [
      ...none(C, "no criterion (C): nothing would say that it is reached"),
      ...C.filter((one) => !leadsTo(one, [...N, ...D], C)).map((one) => nobodyAsked(one)),
      ...N.filter((one) => ![...C, ...X].some((other) => leadsTo(other, [one], [...C, ...D]))).map(
        (one) => `${one.id}: no criterion nor exclusion answers this demand`,
      ),
      ...fields.subjects
        .filter((one) => one.answer === "concerned" && !C.some(({ id }) => one.by.split(/\W+/).includes(id)))
        .map((one) => `fields.subjects: ${one.subject}: concerned: by: name its criterion`),
    ];
  },
  solution: ({ statements: { O, D } }) => [
    ...(O.length < 2 ? ["two options (O) at least, to do nothing being one"] : []),
    ...none(D, "no choice (D): why this option was chosen is not said"),
  ],
  roadmap: ({ statements: { r } }, { objective }) => [
    ...none(r, "no run (r)"),
    ...(objective?.statements.C ?? [])
      .filter(({ id }) => !r.some((one) => one.from.includes(id)))
      .map(({ id }) => `${id}: no run makes this criterion true`),
    ...r.flatMap((one, place) => [
      ...one.after
        .filter(({ run }) => !r.slice(0, place).some(({ id }) => id === run))
        .map(({ run }) => `${one.id}: after: ${run} is not a run listed before it`),
      ...one.from
        .filter((name) => !name.startsWith("C"))
        .map(
          (name) => `${one.id}: from: ${name}; a run names the criteria that it makes true, and nothing else`,
        ),
      ...((one.run_form === "full") === (one.not_light.trim() === "")
        ? [`${one.id}: not_light: why it is full, or an empty text if it is light`]
        : []),
      ...(one.run_form === "light" && one.sensitive ? [`${one.id}: run_form: a sensitive run is full`] : []),
    ]),
  ],
};

export function refusedBy<A extends WaveActivity>(
  activity: A,
  step: Step<A>,
  before: Results,
  seen: Quoted,
): string[] {
  const refused = REFUSED[activity];
  if (!refused) return [];
  const mine = everyOne(step.statements);
  const all = [...accepted(before), ...mine];
  const taken = namesTaken(activity, before);
  return [
    ...namesTwice(all),
    ...mine
      .filter(({ id }) => taken.includes(id))
      .map(({ id }) => `${id}: this name was given to something else in a round before`),
    ...brokenLinks(mine, new Set(all.map((one) => one.id))),
    ...refused(step, before, seen),
  ];
}

/** In a rework: the names given in the rounds before, but for those that this step still holds (CG-08). */
export function namesTaken(activity: WaveActivity, { earlier, used = [] }: Results): string[] {
  const own = everyOne(earlier?.[activity]?.statements).map((one) => one.id);
  return [...new Set(used)].filter((name) => !own.includes(name));
}

const accepted = (results: Results): Named[] => STEPS.flatMap((step) => everyOne(results[step]?.statements));
const none = (all: readonly Named[], said: string): string[] => (all.length === 0 ? [said] : []);

/** A quote is looked for whole, whatever its spaces and its lines. A command is not run again here (S-162). */
function unseen({ id, sources }: Statement<"N" | "E">, { need, textOf }: Quoted): string[] {
  return sources.flatMap(({ resource, quote = "" }) => {
    const isIn = (text: string) => flat(text).includes(flat(quote));
    if (flat(quote) === "" && !resource.startsWith("command:"))
      return [`${id}: sources: quote is missing for ${resource}`];
    const missing = (where: string) => [`${id}: sources: these words are not in ${where}: ${quote}`];
    if (resource === "human") return isIn(need) ? [] : missing("the need");
    if (resource.startsWith("command:")) return [];
    if (!resource.startsWith("repo:"))
      return [`${id}: sources: resource: human, repo:<path> or command:<command>; found: ${resource}`];
    const path = resource.slice("repo:".length);
    const text = textOf(path);
    if (text === undefined)
      return [`${id}: sources: ${path} is not a text of the project; give the path of one file, alone`];
    return isIn(text) ? [] : missing(path);
  });
}
const flat = (text: string) => text.replace(/\s+/g, " ").trim();

/** Not refused: the reader judges it (CG-C3). */
export function doubts(results: Results, need: string): string[] {
  const all = STEPS.flatMap((step) => {
    const { U = [], O = [], D = [] } = results[step]?.statements ?? {};
    return [...U, ...O, ...D];
  });
  const { N = [], E = [] } = results.findings?.statements ?? {};
  const facts = [...E, ...(results.cause?.statements.E ?? [])];
  const cited = accepted(results).flatMap((one) => one.from);
  const quotes = N.flatMap((one) => one.sources.map(({ quote }) => flat(quote ?? "")));
  return [
    ...all.filter((one) => one.from.length === 0).map((one) => `${one.id}: from is empty`),
    ...facts.filter((one) => !cited.includes(one.id)).map((one) => `${one.id} is used by nothing`),
    ...need
      .split(/(?<=[.!?])\s+|\n+/)
      .map(flat)
      .filter((one) => one && !quotes.some((quote) => quote && (quote.includes(one) || one.includes(quote))))
      .map((one) => `no demand quotes: "${one}"`),
  ];
}
