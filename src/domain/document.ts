// A document: several launches write it, each its part, and one reader reads it whole (CG-47). The steps of a wave and
// the plan of a run are read, refused and done again in the same way.
import { closedAtOnce, isAgainst } from "./form.ts";
import { type Activity, documentOf, ofWave, type Part, PLAN, type Reader, reads, STEPS } from "./line.ts";
import type { Common } from "./loop.ts";
import { namesOf, type Within } from "./run/within.ts";
import { brokenLinks, everyOne, type Named, namesTwice, type Statements } from "./statements.ts";

/** The parts accepted so far, and what their reader said. */
type Parts = {
  readonly [P in Part | Reader]?: { readonly statements: Statements; readonly fields: object };
};
/** What the rounds before leave to the one that is being made. */
export interface Rounds<R> {
  /** In a rework: what the round before had given, for what is done again. */
  readonly earlier?: R;
  /** The names of all the statements that a rework has put aside, whatever the round. */
  readonly used?: readonly string[];
}
export type Results = Parts &
  Rounds<Parts> & {
    readonly tasks?: Readonly<Record<string, { readonly statements: Statements }>>;
    readonly work?: { readonly statements: Statements };
    readonly within?: Within;
    /** The tasks made by the script: their names may be cited as those of the plan (CG-C1). */
    readonly added?: readonly Named[];
  };

/** How many times a document is read, whatever the profile (spec-01, section 6). */
export const READINGS = 3;

/** What its reader says: nothing against it, the part to do again with those after it, or why all stops there. Only a
 * serious finding still open causes a rework (CG-43), up to the maximum (CG-40). */
export function afterReading(
  { readings }: Pick<Common, "readings">,
  results: Results,
  reader: Reader,
): { readonly again: Part } | { readonly refused: string } | null {
  const against = results[reader]?.statements.F.filter(isAgainst) ?? [];
  if (against.length === 0) return null;
  if (readings >= READINGS) {
    const said = against.map((one) => `${one.id}: ${one.text} (${one.place})`).join("; ");
    return { refused: `read ${readings} times, and still refused: ${said}` };
  }
  const { parts } = documentOf(reader);
  const concerned = against.map((one) => partHolding(one.on, parts, results));
  // One part alone is always the one concerned: its reader is not asked to name it.
  const again = parts.find((one) => concerned.includes(one)) ?? parts[0];
  return { again };
}

/** The part that a finding is on: by its name, or by one of its statements, a rework having perhaps taken it out. */
function partHolding(name: string | undefined, parts: readonly Part[], results: Results): Part | undefined {
  const { earlier } = results;
  const holds = (of: { readonly statements: Statements } | undefined) =>
    everyOne(of?.statements).some((one) => one.id === name);
  return parts.find((part) => part === name || holds(results[part]) || holds(earlier?.[part]));
}

/** What is wrong in the names and the links of a part (CG-08, CG-C1). */
export function wrongNames(
  activity: Part | "light-work",
  mine: readonly Named[],
  before: Results,
  others: readonly Named[],
): string[] {
  const steps: readonly Part[] = ofWave(activity) ? STEPS : PLAN;
  const done = [before.work, ...Object.values(before.tasks ?? {})];
  const all = [
    ...(before.within ? namesOf(before.within) : []),
    ...[...steps.map((one) => before[one]), ...done].flatMap((one) => everyOne(one?.statements)),
    ...(before.added ?? []),
    ...mine,
  ];
  const taken = namesTaken(activity, before);
  return [
    ...namesTwice(all),
    ...mine
      .filter(({ id }) => taken.includes(id))
      .map(({ id }) => `${id}: this name was given to something else in a round before`),
    ...brokenLinks(mine, new Set([...all, ...others].map((one) => one.id))),
  ];
}

/** In a rework: the names given in the rounds before, but for those that this part still holds (CG-08). */
export function namesTaken(activity: Part | "light-work", { earlier, used = [], within }: Results): string[] {
  const own = everyOne(activity === "light-work" ? undefined : earlier?.[activity]?.statements).map(
    (one) => one.id,
  );
  return [...new Set([...used, ...(within?.put_aside ?? [])])].filter((name) => !own.includes(name));
}

/** What is wrong in the findings of a reader, beside their form. */
export function wrongFindings(activity: Reader, findings: Statements["F"], before: Results): string[] {
  const found = before.earlier?.[activity]?.statements.F ?? [];
  const { parts } = documentOf(activity);
  // Without it, the script does not know which part to do again.
  const placed = parts.length === 1 || ((name?: string) => partHolding(name, parts, before) !== undefined);
  return [
    ...findings
      .filter((one) => isAgainst(one) && placed !== true && !placed(one.on))
      .map(
        (one) =>
          `${one.id}: on: ${one.on ?? "missing"}; the name of a statement read, or one of: ${parts.join(", ")}`,
      ),
    ...forgotten(findings, found),
    ...closedAtOnce(findings, found),
  ];
}

/** From the second reading, each finding still open is answered, and a serious one stays so until it is closed (CG-42). */
export const forgotten = (findings: Statements["F"], earlier: Statements["F"]): string[] =>
  earlier
    .filter((old) => old.status === "open")
    .flatMap((old) => {
      const now = findings.find((one) => one.id === old.id);
      if (!now) return [`${old.id}: a finding of the reading before; say if it is open or closed`];
      return isAgainst(old) && now.status === "open" && now.severity !== "serious"
        ? [
            `${old.id}: severity: it was serious, and is open; leave it serious, or close it and say what is left in a new finding`,
          ]
        : [];
    });

/** What the round before left for this launch, or nothing if there was none. */
export function roundBefore<R extends Parts>(activity: Activity, results: R & Rounds<R>) {
  const document = documentOf(activity);
  const { earlier } = results;
  if (!document || !earlier) return null;
  const mine = earlier[document.reader === activity ? document.reader : (activity as Part)];
  if (!mine) return null;
  const findings = earlier[document.reader]?.statements.F ?? [];
  return reads(activity)
    ? { mine, findings, changed: changedSince(document.parts, results) }
    : {
        mine,
        findings: findings.filter((one) => one.status === "open"),
        taken: namesTaken(activity as Part, results),
      };
}

/** The names of the statements, and of the fields, that a rework changed, added or took out: what a reader looks at
 * first (CG-42). */
function changedSince(parts: readonly Part[], now: Results): string[] {
  const texts = (results: Parts | undefined) =>
    new Map(
      parts
        .filter((part) => now.earlier?.[part])
        .flatMap((part) => [
          ...everyOne(results?.[part]?.statements).map((one) => [one.id, JSON.stringify(one)] as const),
          ...Object.entries(results?.[part]?.fields ?? {}).map(
            ([name, value]) => [`${part}, ${name}`, JSON.stringify(value)] as const,
          ),
        ]),
    );
  const before = texts(now.earlier);
  const after = texts(now);
  return [...new Set([...before.keys(), ...after.keys()])].filter((id) => before.get(id) !== after.get(id));
}
