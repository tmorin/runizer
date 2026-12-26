// What is to be done now (EN-01), for a wave or for a run alone.
import { afterReading } from "../document.ts";
import { type LineContent, type LineOf, STEPS } from "../line.ts";
import { afterLaunch, isOver, type LoopAction, launch, stopped, write } from "../loop.ts";
import { type Action, decide as decideRun } from "../run/decide.ts";
import { beforeWork, lookUp, seenByTest, type TestAction } from "../tests.ts";
import type { Results } from "./judge.ts";
import { awaited, reviewOf, type State, stepOf, type Wave } from "./state.ts";

/** The next action, or nothing: all is over. `results` holds those accepted so far. */
export const decide = (state: State, results: Results): Action | null =>
  state.what === "run" ? decideRun(state, results) : decideWave(state, results);

/** From the need to the roadmap, one step after the other. Its runs are not delivered yet: it closes there. */
function decideWave(wave: Wave, results: Results): LoopAction | TestAction | null {
  if (isOver(wave)) return null;
  if (wave.state === "closing")
    return write(moves(wave, { to: "closed", why: "closed", result: "not-reached" }));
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
      ? write(stopped(wave, "not-delivered", NOT_DELIVERED))
      : write(moves(wave, { to: "analysing", step: wave.step + 1, why: "result-accepted" })))
  );
}

const NOT_DELIVERED =
  "None of its runs is done: this version of Runizer stops here. To change something, say it in the need and start again.";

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
