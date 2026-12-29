// What the human is told, from the last line of the journal (CG-6A, CG-6B): no word of an agent, and no code.
import { isOfLimit, type Line, moving, type Question, stateAfter } from "../domain/index.ts";

/** The line that the human types, as `status` and the message give it. */
export function answerLine(question: Question): string {
  const { question: id, options } = question.opened;
  const then = isOfLimit(question) ? ' "<new total, e.g. 30>"' : "";
  return `runizer answer ${id} <${options.map((one) => one.id).join("|")}>${then}`;
}

/** `ended`: the work is over, and `defect`: it stopped, whatever its last line is. Nothing for a pause or a close of the human, nor for another try
 * of a harness that is waited for. */
export function messageOf(lines: readonly Line[], folder: string, how?: "ended" | "defect") {
  const last = lines.at(-1);
  const state = stateAfter(lines);
  if (!last || !state) return null;
  const now = moving(state);
  const about = { form: 1, wave: state.created.id, run: now.what === "run" ? now.created.id : null, folder };
  if (how === "defect") {
    const text = "The work stopped: a defect of Runizer.";
    return { ...about, reason: how, text, answer_with: "runizer start" };
  }
  if (how === "ended") {
    if (lines.some((one) => one.kind === "resumed" && one.close)) return null;
    const result = state.what === "wave" ? state.result : state.reason === null ? "done" : "given-up";
    return { ...about, reason: how, text: `The work has ended: ${result}.` };
  }
  if (last.kind === "question-opened" && now.question) {
    // The words of the question are those of the script: at the limit they say the sums.
    const sums = isOfLimit(now.question) ? ` The limit of cost is reached: ${last.why}.` : "";
    const text = `An answer is awaited: ${last.question}.${sums}`;
    return { ...about, reason: "question", text, answer_with: answerLine(now.question) };
  }
  if (last.kind === "paused") {
    const waits = last.reason === "harness-unavailable";
    const before = lines
      .slice(0, -1)
      .findLast(
        (one) => one.kind === "paused" || (one.kind === "launch-ended" && one.ended !== "unavailable"),
      );
    if (last.reason === "asked" || (waits && before?.kind === "paused" && before.reason === last.reason))
      return null;
    const said = { ...about, reason: "paused", text: `The work is paused: ${last.reason}.` };
    // It is tried again by itself: there is nothing to type.
    return waits ? said : { ...said, answer_with: "runizer start" };
  }
  return null;
}
