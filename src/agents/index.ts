// A launch of an agent: what it receives, how it moves, what it gives back.
import { join } from "node:path";
import { launch as launchIn } from "../adapter/index.ts";
import type { Launched, LaunchOrder } from "../domain/index.ts";
import { write } from "../files/index.ts";

export {
  INSTRUCTIONS,
  installed as harnessesInstalled,
  KNOWN as HARNESSES_KNOWN,
  SET_UP,
  wrongTools,
} from "../adapter/index.ts";
export { briefOf, type Job, knowledgeText } from "./brief.ts";
export {
  actionsText,
  answerText,
  changeText,
  criteriaText,
  cutText,
  directionText,
  doubtsText,
  type Failure,
  faultsText,
  finishedText,
  leftText,
  NOTHING_CHANGED,
  needsText,
  ONLY_ACTIONS,
  partsText,
  readAgainText,
  readingsText,
  removedText,
  retrospectText,
  reworkText,
  runText,
  stepText,
  stuckText,
  taskAgainText,
  taskText,
  wholeText,
} from "./inputs.ts";

/** `kept`: the folder where the brief and all that came out stay, to understand the launch later (AG-06). */
export async function launch(harness: string, order: LaunchOrder, kept: string): Promise<Launched> {
  write(join(kept, "brief.md"), order.brief);
  const launched = await launchIn(harness, order);
  write(join(kept, "output.jsonl"), launched.raw);
  return launched;
}
export { cut, quoted, some } from "./quoted.ts";
