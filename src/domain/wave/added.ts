// A run added to repair a finished one (WV-66): what the closing finds false, which run is at fault, and what is done of it.
import { isAgainst } from "../form.ts";
import { type LineContent, WAVES } from "../line.ts";
import { directionOf } from "../run/direction.ts";
import type { Run } from "../run/state.ts";
import type { Statement } from "../statements.ts";
import type { Results } from "./judge.ts";
import { everyRun, MOST_ADDED, type State, type Wave } from "./state.ts";
import type { Step } from "./steps.ts";

/** What the reader of the observation names. */
export type Fault = Step<"review-observation">["fields"]["run_at_fault"][number];

const isDone = ({ runs }: Wave, id: string | null): boolean =>
  runs.some((one) => one.within?.run === id && one.state === "done");
const promisedBy = ({ roadmap }: Results, criterion: string) =>
  (roadmap?.statements.r ?? []).filter((one) => one.from.includes(criterion)).map((one) => one.id);
/** The runs that promised it, and were given up or not started. */
export const notMade = (wave: Wave, results: Results, criterion: string): string[] =>
  promisedBy(results, criterion).filter((id) => !isDone(wave, id));
/** Every run that promised it was given up or not started: nobody has accepted what would prove it. */
export function isInVain(wave: Wave, results: Results, criterion: string): boolean {
  const { length } = notMade(wave, results, criterion);
  return length > 0 && length === promisedBy(results, criterion).length;
}

/** What is false at the closing, and that a finished run may have caused: criteria, then tests newly red. */
export function failures(state: State, results: Results): string[] {
  if (state.what !== "wave" || state.state !== "closing") return [];
  const read = results.observation?.fields.answers ?? [];
  const answer = (id: string) => state.checks[id] ?? read.find((one) => one.check === id)?.answer;
  const no = (results.objective?.statements.C ?? []).filter(
    ({ id }) => answer(id) === "no" && !isInVain(state, results, id),
  );
  return [...no.map(({ id }) => id), ...(state.complete?.newly ?? [])];
}

/** What caused each thing false, as the reader of the observation said; one that refuses it says nothing of it. */
export function faultsNow(results: Results): Fault[] {
  const said = results["review-observation"];
  return said && !said.statements.F.some(isAgainst) ? said.fields.run_at_fault : [];
}
/** With those of the closings before that no run added took, as nothing depended on them: nobody names them again. */
export function faultsLeft(results: Results): Fault[] {
  const before = (results.faults ?? []).filter((one) => one.breaks.length === 0);
  // Once each, if said twice.
  return [
    ...new Map([...before, ...faultsNow(results)].map((one) => [faultText(one), one] as const)).values(),
  ];
}
export const NO_RUN = "no finished run";

export const faultText = ({ run, breaks, defect }: Fault): string =>
  `${run ?? NO_RUN}: ${defect.replace(/\s+/g, " ")}${breaks.length > 0 ? ` (false since: ${breaks.join(", ")})` : ""}`;

/** Why no run is added for this one, or nothing. */
export function whyNotAdded(wave: Wave, results: Results, { run, breaks }: Fault): string | null {
  if (run === null) return "none is at fault";
  if (breaks.length === 0) return "no criterion nor test depends on it";
  if (wave.added.some((one) => one.id === run)) return "a run added never leads to another one";
  if (wave.closing) return "the human closed the wave";
  if (wave.added.length >= MOST_ADDED) return `${MOST_ADDED} runs were added already`;
  const lost = wave.added.find((one) => !isDone(wave, one.id));
  if (lost) return `${lost.id} was given up`;
  const against = results["review-request"]?.statements.F.find(isAgainst);
  return against ? `its reader refused it: ${against.text}` : null;
}

/** Those that one run added repairs: all that is known, at once. */
export function toRepair(wave: Wave, results: Results): Fault[] {
  return faultsNow(results).filter((one) => whyNotAdded(wave, results, one) === null);
}

/** What the diagnosis of the run that waits gave to finished ones. */
export const faultsOfWaiting = ({ run }: NonNullable<Wave["waiting"]>): Fault[] => {
  const given = run.directions.at(-1)?.given;
  return (given && directionOf(given).run_at_fault) || [];
};

/** The line that adds a run for these. */
export const repairs = (wave: Wave, results: Results, faults: readonly Fault[]): LineContent => ({
  kind: "statement-written",
  statement: runAdded(wave, results, faults),
});
function runAdded(wave: Wave, results: Results, faults: readonly Fault[]): Statement<"r"> {
  const lines = (results.roadmap?.statements.r ?? []).filter((r) => faults.some((one) => one.run === r.id));
  const criteria = (results.objective?.statements.C ?? []).map((one) => one.id);
  const pages = lines.map((one) => `${WAVES}/${wave.created.id}/runs/${one.id}/result.md`);
  return {
    ...{ type: "r", id: `fix${wave.added.length + 1}` },
    text: `Repair what finished runs broke, without making any test weaker. ${faults.map(faultText).join("; ")}. Told in ${pages.join(", ")}`,
    from: criteria.filter((id) => faults.some((one) => one.breaks.includes(id))),
    ...{ after: [], run_form: "full", not_light: "it repairs a finished run", cost: "medium" },
    sensitive: lines.some((one) => one.sensitive),
    files: [...new Set(lines.flatMap((one) => one.files))],
  };
}

/** The tests that a finished run broke, and that no run repaired: red still, and against nobody (WV-66). */
export function leftRed(wave: Wave): string[] {
  const all = new Set(everyRun(wave).flatMap((one) => one.left_red));
  return [...all].filter((name) => wave.known?.red.includes(name));
}

/** What the judge of a closing looks at. */
export const closingSeen = (state: State, results: Results) =>
  state.what === "wave" && state.state === "closing"
    ? { failures: failures(state, results), done: finishedIn(state).map((one) => one.run) }
    : undefined;
/** The runs that are done, in order, and the commit that each one started from. */
export const finishedIn = ({ runs }: { readonly runs: readonly Run[] }) =>
  runs.flatMap(({ within, state, created }) =>
    within && state === "done" ? [{ run: within.run, from: created.repositories.main.commit }] : [],
  );
