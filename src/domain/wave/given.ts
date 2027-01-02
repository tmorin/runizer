// What a wave gives to one of its runs, from the results accepted so far (WV-42).
import { commandsOfChecks, judgedHarmless } from "../commands.ts";
import { workOf } from "../run/tasks.ts";
import { type Before, proofsOf, type Within } from "../run/within.ts";
import type { Statement } from "../statements.ts";
import { seenByTest } from "../tests.ts";
import type { Results } from "./judge.ts";

export function givenTo(
  run: string,
  { findings, cause, objective, solution, roadmap, used = [], "review-analysis": analysis }: Results,
  before: readonly (Pick<Before, "run" | "deeds"> & { readonly results: Results })[],
  given_up: Within["given_up"],
  added: readonly string[] = [],
  part?: Within["part"],
): Within {
  const runs = roadmap?.statements.r ?? [];
  const line = runs.find((one) => one.id === run);
  if (!line || !findings || !cause || !objective || !solution)
    throw new Error(`the run ${run} is not in the roadmap`);
  const { C, X } = objective.statements;
  // The needs of the other parts are known: one of them owes the test of a criterion only if it has it.
  const owes = ({ id: run, from }: Statement<"r">, at: number) => {
    const other = part?.others.find((one) => one.id === run);
    if (!other) return at > runs.indexOf(line) ? from : [];
    return seenByTest(C).flatMap(({ id, name }) => (other.tests.includes(name) ? [id] : []));
  };
  const elsewhere = runs.flatMap(owes);
  // Met once all the runs that promise it are done, this one among them; a command read by nobody is not run (CG-1A).
  const made = [run, ...before.map((one) => one.run)];
  const harmless = judgedHarmless(analysis);
  // One declared long was never tried: it may give no answer, and is left to the closing.
  const due = commandsOfChecks(C).filter(({ id, lasts }) => {
    const promising = runs.filter((one) => one.from.includes(id));
    return (
      harmless.has(id) && !lasts && promising.length > 0 && promising.every((one) => made.includes(one.id))
    );
  });
  const given: Within["given"] = {
    ...{ N: findings.statements.N, U: cause.statements.U, C, X, O: solution.statements.O },
    E: [findings, cause, objective].flatMap((one) => one.statements.E),
    D: [objective, solution].flatMap((one) => one.statements.D),
  };
  const held = Object.values(given).flatMap((all) => all.map(({ id }) => id));
  return {
    ...{ line, given, due, part },
    actions: (roadmap?.statements.I ?? []).filter((one) => one.from.includes(run)),
    // The plan of a run names its own actions.
    put_aside: used.filter((id) => !held.includes(id) && !id.startsWith("I")),
    promised: C.filter(({ id }) => line.from.includes(id)),
    later: line.from.filter((id) => elsewhere.includes(id)),
    ...(added.includes(run)
      ? {
          restores: before.flatMap(({ run, results }) =>
            (results.needs?.statements.K ?? []).map((one) => ({ ...one, id: `${run}/${one.id}`, from: [] })),
          ),
        }
      : {}),
    ...{ around: objective.fields.around, given_up },
    before: before.map(({ run, results, deeds }) => {
      const { needs, "review-plan": plan, verdict } = results;
      const work = workOf(results);
      return {
        run,
        did: work?.fields.did ?? "no file: what it had to make true holds",
        deeds,
        choices: [needs, results.design, work].flatMap((one) => one?.statements.D ?? []),
        open: [...(plan?.statements.F ?? []), ...(verdict?.findings ?? [])].filter(
          (one) => one.status === "open",
        ),
        advice: results.retrospective?.fields.advice ?? [],
        proofs: needs ? proofsOf(run, needs, C) : [],
      };
    }),
  };
}
