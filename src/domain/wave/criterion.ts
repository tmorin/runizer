// Where a criterion is (CG-CA): the same for the page of the wave and for the dashboard.
import { isAsking } from "../question.ts";
import type { Run } from "../run/state.ts";
import { serving } from "../run/within.ts";
import type { Statement } from "../statements.ts";
import { notMade } from "./added.ts";
import type { Results } from "./judge.ts";
import { isRefused, type Wave } from "./state.ts";

/** The runs that nothing will make any more: given up, or in need of one that is. */
export function goneRuns(wave: Wave, { roadmap }: Results): ReadonlySet<string> {
  const gone = new Set(wave.runs.flatMap((one) => (one.state === "given-up" ? [one.within?.run ?? ""] : [])));
  // A run needs only runs listed before it.
  for (const { id, after } of roadmap?.statements.r ?? [])
    if (isRefused(wave, id) || after.some((one) => gone.has(one.run))) gone.add(id);
  return gone;
}

/** The first that applies; `begun`: the runs of the wave that have begun, with what their agents returned. */
export function stateOfCriterion(
  criterion: Statement<"C">,
  wave: Wave,
  results: Results,
  begun: readonly (readonly [Run, Results])[],
): string {
  const { id, see } = criterion;
  // Before the closing, `checks` holds what was so before the work: no answer of these.
  const answer = wave.checks[id];
  if (answer === "yes") return "confirmed";
  if (answer === "no") return notMade(wave, results, id).length > 0 ? "not reached" : "false";
  if (answer === "cannot-tell" || wave.state === "closed") return "not observed";
  const gone = goneRuns(wave, results);
  const promised = (results.roadmap?.statements.r ?? []).filter((one) => one.from.includes(id));
  if (promised.length === 0) return "not started";
  const live = promised.filter((one) => !gone.has(one.id));
  if (live.length === 0) return "no run";
  const mine = begun.filter(([run]) => live.some((one) => one.id === run.within?.run));
  const seen = mine.flatMap(([run, { needs }]) => {
    const answers = needs ? serving(needs, criterion).flatMap((one) => run.checks[one.id] ?? []) : [];
    const said = answers.filter((one) => one === "yes" || one === "no");
    return said.length > 0 ? [said.includes("no")] : [];
  });
  if (seen.at(-1)) return "seen false";
  if (mine.some(([run]) => isAsking(run) || run.state === "waiting")) return "waiting";
  if (mine.length === 0) return "not started";
  if (mine.filter(([run]) => run.state === "done").length < live.length) return "under way";
  return "read" in see ? "checks passed" : "seen true";
}
