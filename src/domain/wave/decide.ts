// What is to be done now (EN-01), for a wave or for a run alone.
import { afterReading } from "../document.ts";
import { type LineContent, type LineOf, STEPS } from "../line.ts";
import { afterLaunch, isOver, type LoopAction, launch, stopped, write } from "../loop.ts";
import { type Action, decide as decideRun } from "../run/decide.ts";
import { leavesFiles, type Run } from "../run/state.ts";
import type { Statement } from "../statements.ts";
import { beforeWork, lookUp, seenByTest } from "../tests.ts";
import type { Results } from "./judge.ts";
import { awaited, missing, moving, reviewOf, type State, stepOf, type Wave } from "./state.ts";

/** The next action, or nothing: all is over. `resultsOf` gives those accepted so far, by a run or by the wave itself. */
export function decide(state: State, resultsOf: (one: State) => Results): Action | null {
  const now = moving(state);
  return now.what === "run" ? decideRun(now, resultsOf(now)) : decideWave(now, resultsOf(now));
}

/** From the need to the roadmap, one step after the other; then its runs; then its closing. */
function decideWave(wave: Wave, results: Results): Action | null {
  if (isOver(wave)) return null;
  if (wave.state === "supervising") return supervise(wave, results.roadmap?.statements.r ?? []);
  if (wave.state === "closing") {
    const line = moves(wave, { to: "closed", why: "closed", result: "not-reached" });
    // Without any commit before it, what is kept waits for the next one (WV-95).
    return wave.runs.some((one) => one.committed) ? { do: "commit", line } : write(line);
  }
  if (wave.launch) return afterLaunch(wave, wave.launch);
  const step = stepOf(wave);
  if (!step) return write(moves(wave, { to: "analysing", step: 1, why: "launch-accepted" }));
  const red = beforeWork(wave);
  if (red) return red;
  const next = awaited(wave);
  if (next) return launch(wave, next, wave.readings + 1);
  return (
    lookUp(wave, seenByTest(results.objective?.statements.C ?? [])) ??
    refused(wave, results) ??
    (wave.step === STEPS.length
      ? write(moves(wave, { to: "supervising", why: "result-accepted" }))
      : write(moves(wave, { to: "analysing", step: wave.step + 1, why: "result-accepted" })))
  );
}

/**
 * The first run of the roadmap that can start (WV-40, WV-41). One given up does not end the wave, but for those that
 * need it; unless what stopped it would stop the next one too.
 */
function supervise(wave: Wave, roadmap: readonly Statement<"r">[]): Action {
  const last = wave.runs.at(-1);
  if (last?.state === "given-up") {
    if (!isItsOwn(last)) return write(stopped(wave, "run-given-up", givenUp(last)));
    if (leavesFiles(last)) return { do: "put-back" };
  }
  const left = roadmap.filter(({ id }) => !wave.runs.some(({ within }) => within?.run === id));
  const next = left.find((one) => missing(wave, one).length === 0);
  if (next) return { do: "begin", run: next.id };
  const lost = [
    ...wave.runs.filter((one) => one.state !== "done").map(givenUp),
    ...left.map((one) => `${one.id} was not started: it needs ${missing(wave, one).join(", ")}`),
  ];
  return write(
    lost.length > 0
      ? stopped(wave, "runs-over", lost.join("; ").slice(0, 1000))
      : stopped(wave, "runs-done", NOT_LOOKED_AT),
  );
}
const givenUp = ({ within, reason }: Run): string => `${within?.run} was given up: ${reason}`;

/**
 * Of its own work: the next run may do better. Anything else, the harness, a right, the project or the files of the
 * human, would strike it too (CG-14, CG-24): all stops there, and nothing is put back.
 */
const OWN = [
  ...["malformed", "no-result", "handed-back", "not-light", "task-failed", "not-verified"],
  ...["tests-not-green", "check-not-seen", "commit-refused"],
];
const isItsOwn = ({ why, changed }: Run): boolean =>
  OWN.includes(why ?? "") &&
  // All that it changed is known by name, and nothing of it was of the human.
  (!changed || (changed.yours.length === 0 && changed.files.length === changed.count));

const NOT_LOOKED_AT =
  "Whether the need is reached is for you to see: this version of Runizer does not look at the criteria again.";

/** Refused by its reader: the earliest step concerned is done again, and those after it (spec-02, section 2). */
function refused(wave: Wave, results: Results): LoopAction | null {
  const reader = reviewOf(wave);
  const said = reader && afterReading(wave, results, reader);
  if (!said) return null;
  if ("refused" in said) return write(stopped(wave, "not-verified", said.refused));
  const step = STEPS.indexOf(said.again as (typeof STEPS)[number]) + 1;
  return write(moves(wave, { to: "analysing", step, why: "rework" }));
}

type Move = Pick<LineOf<"state">, "to" | "why" | "step" | "result">;
const moves = (wave: Wave, move: Move): LineContent => ({
  kind: "state",
  of: "wave",
  from: wave.state,
  ...move,
});
