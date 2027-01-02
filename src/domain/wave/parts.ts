// A run cut in parts, before its code (WV-65): what takes its place in the roadmap, and what each part receives (RN-83).
import type { LineOf } from "../line.ts";
import type { Result } from "../result.ts";
import { type Needs, readNeeds } from "../run/needs.ts";
import type { Run } from "../run/state.ts";
import { serving, type Within } from "../run/within.ts";
import { reached, type Statements, statementsOf } from "../statements.ts";
import { seenByTest } from "../tests.ts";

/** A run that was cut: its name, its needs, and the names of its parts, in order. */
interface Cut {
  readonly run: string;
  readonly line: LineOf<"accepted">;
  readonly needs: Needs;
  readonly names: readonly string[];
}
/** The letter goes on after the name of the run (CG-08). */
export const partName = (run: string, index: number): string => `${run}${String.fromCharCode(97 + index)}`;
function cutOf({ state, within, accepted: { needs: line } }: Run): Cut | null {
  if (state !== "split" || !within || !line) return null;
  const needs = readNeeds(line.result as unknown as Result);
  if ("errors" in needs) throw new Error(`the needs of ${within.run} were accepted, and are not any more`);
  const names = (needs.fields.parts ?? []).map((_, index) => partName(within.run, index));
  return { run: within.run, line, needs, names };
}
const cutsIn = (runs: readonly Run[]): Cut[] => runs.flatMap((one) => cutOf(one) ?? []);

/** What depended on a run that was cut depends on its last part, which is the whole of it done. */
export const lastPart = (run: Run): string | undefined => cutOf(run)?.names.at(-1);

/** The roadmap, with the parts in the place of the run. */
export const withParts = (all: Statements, runs: readonly Run[]): Statements =>
  cutsIn(runs).reduce(withCut, all);
function withCut(all: Statements, { run, needs, names }: Cut): Statements {
  const last = names.at(-1) ?? run;
  const r = all.r.flatMap((line) => {
    if (line.id !== run)
      return [{ ...line, after: line.after.map((one) => (one.run === run ? { ...one, run: last } : one)) }];
    return (needs.fields.parts ?? []).map(({ text, checks }, index) => ({
      ...{ ...line, id: names[index] ?? "", text },
      from: line.from.filter((id) => serving(needs, { id, from: [] }).some((one) => checks.includes(one.id))),
      after: index === 0 ? line.after : [{ run: names[index - 1] ?? "", why: "it is the part before" }],
      ...{ run_form: "full" as const, not_light: `a part of ${run}` },
    }));
  });
  // What cannot be undone ends the last one.
  const I = all.I.map((one) => ({ ...one, from: one.from.map((name) => (name === run ? last : name)) }));
  return { ...all, r, I };
}

/** The needs of a part: its checks and what they come from, with all the facts, the choices and the exclusions found. */
export function needsOfPart(runs: readonly Run[], part: string): LineOf<"accepted"> | undefined {
  const cut = cutsIn(runs).find((one) => one.names.includes(part));
  if (!cut) return undefined;
  const { run, line, needs, names } = cut;
  const { K, FR, NFR } = needs.statements;
  const mine = needs.fields.parts?.[names.indexOf(part)]?.checks ?? [];
  const asked = [...FR, ...NFR, ...K];
  const kept = reached(mine, (name) => asked.find((one) => one.id === name)?.from ?? []);
  // A check may come from one of another part: it comes then from what that one comes from.
  const away = (name: string) => K.find((one) => one.id === name && !mine.includes(name));
  const given = line.result as unknown as Result;
  // What was met on the way is filed once, for the run that met it (CG-09).
  const { parts: _, other_needs: __, ...fields } = given.fields as Record<string, unknown>;
  const statements = given.statements
    .filter(({ id }) =>
      K.some((one) => one.id === id)
        ? mine.includes(id)
        : !asked.some((one) => one.id === id) || kept.has(id),
    )
    .map((one) => ({
      ...one,
      ...(one.from
        ? {
            from: [...reached(one.from, (name) => away(name)?.from ?? [])]
              .filter((name) => !away(name))
              .map((name) => (name === run ? part : name)),
          }
        : {}),
    }));
  return { ...line, result: { ...line.result, statements, fields: { ...fields, run_form: "full" } } };
}

/** What a part is told of the cut: the others, and what its reader noted for the steps after it. */
export function cutAround(runs: readonly Run[], part: string): Within["part"] {
  const cut = cutsIn(runs).find((one) => one.names.includes(part));
  if (!cut) return undefined;
  const { run, needs, names } = cut;
  const others = (needs.fields.parts ?? []).map(({ text, checks }, index) => ({
    ...{ id: names[index] ?? "", text },
    tests: seenByTest(needs.statements.K.filter(({ id }) => checks.includes(id))).map(({ name }) => name),
  }));
  const said = runs.find((one) => one.within?.run === run)?.accepted["review-request"];
  return { of: run, others: others.filter((one) => one.id !== part), noted: notedIn(said) };
}
/** What the reader of a cut said of it. */
export const notedIn = (said: LineOf<"accepted"> | null | undefined): readonly string[] =>
  said ? statementsOf(said.result as unknown as Result, ["F"]).F.map((one) => one.text) : [];
