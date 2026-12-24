// What is to be done now (EN-01), for a wave or for a run alone.
import { type LineContent, type LineOf, STEPS } from "../line.ts";
import { afterLaunch, isOver, type LoopAction, launch, write } from "../loop.ts";
import { type Action, decide as decideRun } from "../run/decide.ts";
import type { Results } from "./judge.ts";
import { type State, stepOf, type Wave } from "./state.ts";

/** The next action, or nothing: all is over. `results` holds those accepted so far. */
export const decide = (state: State, results: Results): Action | null =>
  state.what === "run" ? decideRun(state, results) : decideWave(state);

/** From the need to the roadmap, one step after the other. Its runs are not delivered yet: it closes there. */
function decideWave(wave: Wave): LoopAction | null {
  if (isOver(wave)) return null;
  if (wave.state === "closing")
    return write(moves(wave, { to: "closed", why: "closed", result: "not-reached" }));
  if (wave.launch) return afterLaunch(wave, wave.launch, closes(wave));
  const step = stepOf(wave);
  if (step && !wave.accepted[step]) return launch(wave, step);
  if (wave.step === STEPS.length)
    return closes(wave)("not-delivered", "the roadmap is ready; to do its runs is not delivered yet");
  const why = step ? "result-accepted" : "launch-accepted";
  return write(moves(wave, { to: "analysing", step: wave.step + 1, why }));
}

type Move = Pick<LineOf<"state">, "to" | "why" | "step" | "subject" | "result">;
const moves = (wave: Wave, move: Move): LineContent => ({
  kind: "state",
  of: "wave",
  from: wave.state,
  ...move,
});

/** No question can be asked yet: the wave closes there, with the reason (roadmap, section 3). */
const closes = (wave: Wave) => (why: string, subject: string) =>
  write(moves(wave, { to: "closing", why, subject }));
