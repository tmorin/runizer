// What is to be done now (EN-01), for a wave or for a run alone.
import { ANALYSIS, type LineContent, type LineOf, STEPS } from "../line.ts";
import { afterLaunch, isOver, type LoopAction, launch, stopped, write } from "../loop.ts";
import { type Action, decide as decideRun } from "../run/decide.ts";
import { isAgainst } from "../run/verdict.ts";
import { type Results, stepHolding } from "./judge.ts";
import { awaited, reviewOf, type State, stepOf, type Wave } from "./state.ts";

/** The next action, or nothing: all is over. `results` holds those accepted so far. */
export const decide = (state: State, results: Results): Action | null =>
  state.what === "run" ? decideRun(state, results) : decideWave(state, results);

/** From the need to the roadmap, one step after the other. Its runs are not delivered yet: it closes there. */
function decideWave(wave: Wave, results: Results): LoopAction | null {
  if (isOver(wave)) return null;
  if (wave.state === "closing")
    return write(moves(wave, { to: "closed", why: "closed", result: "not-reached" }));
  if (wave.launch) return afterLaunch(wave, wave.launch);
  const next = awaited(wave);
  if (next) return launch(wave, next, wave.readings + 1);
  const step = stepOf(wave);
  if (!step) return write(moves(wave, { to: "analysing", step: 1, why: "launch-accepted" }));
  return (
    afterReading(wave, results) ??
    (wave.step === STEPS.length
      ? write(stopped(wave, "not-delivered", NOT_DELIVERED))
      : write(moves(wave, { to: "analysing", step: wave.step + 1, why: "result-accepted" })))
  );
}

const NOT_DELIVERED =
  "None of its runs is done: this version of Runizer stops here. To change something, say it in the need and start again.";

/** How many times a document is read, by profile (spec-01, section 6). */
const READINGS = { LOW: 2, MEDIUM: 3, HIGH: 3 };

/** Only a serious finding still open causes a rework (CG-43), up to the maximum (CG-40). */
function afterReading(wave: Wave, results: Results): LoopAction | null {
  const review = reviewOf(wave);
  const findings = review && results[review]?.statements.F;
  const against = findings?.filter(isAgainst) ?? [];
  if (against.length === 0) return null;
  if (wave.readings >= READINGS[wave.created.settings.profile]) {
    const said = against.map((one) => `${one.id}: ${one.text} (${one.place})`).join("; ");
    return write(stopped(wave, "not-verified", `read ${wave.readings} times, and still refused: ${said}`));
  }
  // One review reads four steps: the earliest one concerned is done again, and those after it (spec-02, section 2).
  const concerned = against.map((one) => stepHolding(one.on, results));
  const step =
    review === "review-analysis"
      ? ANALYSIS.findIndex((_, index) => concerned.includes(index + 1)) + 1
      : wave.step;
  return write(moves(wave, { to: "analysing", step, why: "rework" }));
}

type Move = Pick<LineOf<"state">, "to" | "why" | "step" | "result">;
const moves = (wave: Wave, move: Move): LineContent => ({
  kind: "state",
  of: "wave",
  from: wave.state,
  ...move,
});
