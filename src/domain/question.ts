// What only the human can say (spec-01, section 8): one question at a time stops the work, and the answer sends it on.
import type { Line, LineOf } from "./line.ts";
import { LONGEST_NEED } from "./line.ts";
import { type Common, impossible, isOver, type LoopAction } from "./loop.ts";

export interface Question {
  readonly opened: LineOf<"question-opened">;
  readonly closed: LineOf<"question-closed"> | null;
}

/** Nothing moves until it is answered. */
export const isAsking = ({ question }: Common): boolean => question !== null && question.closed === null;

/** The one that is always there (S-185). */
const giveUp = (run: string | undefined): Opened["options"][number] => ({
  ...{ id: "give-up", option: "give up", goes_on_at: null },
  follows: run
    ? `nothing more is tried for ${run}: what it left is put aside, and the runs that do not need it go on`
    : "nothing more is tried: the work ends there, and its page says what is reached",
});

type Opened = LineOf<"question-opened">;
/** The cause of the question that a limit of cost opens: it stops nothing of the work itself (CG-75). */
const LIMIT = "limit";
export const isOfLimit = ({ opened }: Question): boolean => opened.cause === LIMIT;
export const givesUpAtLimit = (asked: Question | null, line: Line): boolean =>
  asked !== null && isOfLimit(asked) && line.kind === "question-closed" && line.option === "give-up";
/** Two decimals, and those that it has beyond. */
export const dollars = (amount: number): string => `${amount.toFixed(6).replace(/0{1,4}$/, "")} $`;
/** The cause of the question whose yes loosens a protection: the human alone gives it (CG-67). */
export const PROTECTION = "protection";
/** The cause of the question on what cannot be undone: may the script do it, or is it done (RN-35, RN-46)? */
export const CANNOT_UNDO = "undo";
/** The answers to it that let the script do nothing: any other one is the human's alone (CG-67). */
const DOES_NOTHING = ["done", "check", "give-up"];
/** It is allowed, or done: the work has not moved, and goes on from there. Given up, or its check being wrong, it moves. */
export const isSettled = (asked: Question): boolean =>
  asked.opened.cause === CANNOT_UNDO &&
  asked.closed !== null &&
  chosen(asked).goes_on_at === asked.opened.phase;
/** The engine adds the state of the files. */
export type Ask = Omit<Opened, "files">;
export const asks = (
  { questions }: Common,
  { options, ...said }: Omit<Ask, "kind" | "question">,
): { readonly do: "ask"; readonly line: Ask } => ({
  do: "ask",
  line: {
    kind: "question-opened",
    question: `q-${questions + 1}`,
    ...said,
    options: [...options, giveUp(said.run)],
  },
});

/** Does what remains under the limit pay two launches, each at the mean cost of those priced? (CG-75) */
export const paysTwo = ({ limit, spent, priced }: Common): boolean =>
  limit === null || (limit - spent) * priced >= 2 * spent;

/** Asked before a launch: once what the harness has priced reaches the limit, the human says (CG-75). */
export function atLimit(state: Common, phase: Opened["phase"]): LoopAction | null {
  const { limit, spent, launches, priced } = state;
  if (limit === null || spent < limit) return null;
  const unknown = launches - priced;
  const floor = unknown > 0 ? `; the cost of ${unknown} launches is unknown: more may be spent` : "";
  return asks(state, {
    ...{ phase, cause: LIMIT, why: `${dollars(spent)} spent, the limit is ${dollars(limit)}${floor}` },
    asks: "The limit of cost is reached. Does the work go on?",
    options: [
      {
        ...{ id: "go-on", option: "go on", goes_on_at: phase },
        follows: `the words are the new total in dollars, above ${dollars(spent)}: the work goes on where it is`,
      },
    ],
    advice: "the new total is for the human to give: an assistant never raises it on its own",
  });
}

/** What stopped the work is kept: it goes on from there, or ends there. */
export function evolveQuestion<S extends Common>(state: S, line: Line): S {
  const { question, questions } = state;
  if (line.kind === "question-opened") {
    if (question || isOver(state) || line.question !== `q-${questions + 1}`) throw impossible(state, line);
    const opened = { opened: line, closed: null };
    if (line.cause === LIMIT) return { ...state, questions: questions + 1, question: opened };
    const stuck = state.stuck ?? { phase: line.phase, why: line.cause, reason: line.why };
    return {
      ...{ ...state, questions: questions + 1, question: opened, stuck },
      ...{ launch: null, refused: null },
    };
  }
  if (line.kind !== "question-closed" || !question || question.closed) throw impossible(state, line);
  if (whyNotAnswered(question, line, state.spent) !== null) throw impossible(state, line);
  const closed = { ...question, closed: line };
  if (isSettled(closed)) return { ...state, question: null, stuck: null };
  if (!isOfLimit(question)) return { ...state, question: closed };
  // Given up, it closes as `close` does; otherwise the work has not moved, and has a new total.
  return givesUpAtLimit(question, line)
    ? { ...state, question: null, closing: true }
    : { ...state, question: null, limit: amountIn(line.words) };
}

type Answer = Pick<LineOf<"question-closed">, "question" | "option" | "words" | "by">;
/** `30`, `30 $` or `$30`. */
export const amountIn = (words: string | null): number => Number(words?.replace("$", ""));
/** Why these words answer nothing that is asked now (CG-64). */
export function whyNotAnswered(asked: Question | null, answer: Answer, spent: number): string | null {
  const { question, option, words } = answer;
  if (!asked || asked.closed) return "No question is open";
  const { opened } = asked;
  if (opened.question !== question) return `${question} is not open: ${opened.question} is`;
  if ((words?.length ?? 0) > LONGEST_NEED)
    return `These words are longer than ${LONGEST_NEED} characters: name a file`;
  const ids = opened.options.map((one) => one.id);
  if (!ids.includes(option)) return `${option} is not an option of ${question}: ${ids.join(", ")}`;
  if (opened.cause === PROTECTION && option !== "give-up" && answer.by !== "typed")
    return "It loosens a protection: only the human says so, in a terminal. An assistant may pass on a no";
  if (opened.cause === CANNOT_UNDO && !DOES_NOTHING.includes(option) && answer.by !== "typed")
    return "It allows what cannot be undone: only the human says so, in a terminal. An assistant may pass on the other answers";
  const amount = amountIn(words);
  if (!isOfLimit(asked) || option !== "go-on" || (Number.isFinite(amount) && amount > spent)) return null;
  return `The new total, in dollars, is above what is spent, ${dollars(spent)}: found ${words ?? "nothing"}`;
}

/** The option that was taken. */
export function chosen({ opened, closed }: Question): Opened["options"][number] {
  const found = opened.options.find((one) => one.id === closed?.option);
  if (!found) throw new Error(`${opened.question} has no answer`);
  return found;
}
/** What the human decided, in one text. */
export function decided(question: Question): string {
  const { option, follows } = chosen(question);
  return [`${option}: ${follows}`, question.closed?.words ?? ""].filter(Boolean).join("\n");
}

/** All that the human answered, whatever run or step asked. */
export function answersIn(lines: readonly Line[]): Question[] {
  const opened = lines.flatMap((one) => (one.kind === "question-opened" ? [one] : []));
  return lines.flatMap((closed) => {
    const asked = opened.find((one) => closed.kind === "question-closed" && one.question === closed.question);
    return asked && closed.kind === "question-closed" ? [{ opened: asked, closed }] : [];
  });
}

/** It directs all that comes after (CG-64): neither a new total does (CG-75), nor a yes without words, "again" being one, which
 * serves one command (CG-65). */
export const isDirection = (one: Question): boolean =>
  !isOfLimit(one) &&
  !(one.opened.action && one.closed && !DOES_NOTHING.includes(one.closed.option) && !one.closed.words);

/** How many questions had an answer at the place of this one (CG-91): a limit raised is none. */
export const answersHere = (lines: readonly Line[], { run, phase }: Opened): number =>
  answersIn(lines).filter((one) => !isOfLimit(one) && one.opened.run === run && one.opened.phase === phase)
    .length;
