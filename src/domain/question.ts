// What only the human can say (spec-01, section 8): one question at a time stops the work, and the answer sends it on.
import type { Line, LineOf } from "./line.ts";
import { LONGEST_NEED } from "./line.ts";
import { type Common, impossible, isOver } from "./loop.ts";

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

/** What stopped the work is kept: it goes on from there, or ends there. */
export function evolveQuestion<S extends Common>(state: S, line: Line): S {
  const { question, questions } = state;
  if (line.kind === "question-opened") {
    if (question || isOver(state) || line.question !== `q-${questions + 1}`) throw impossible(state, line);
    const stuck = state.stuck ?? { phase: line.phase, why: line.cause, reason: line.why };
    return {
      ...{ ...state, questions: questions + 1, question: { opened: line, closed: null }, stuck },
      ...{ launch: null, refused: null },
    };
  }
  if (line.kind !== "question-closed" || !question || question.closed) throw impossible(state, line);
  if (whyNotAnswered(question, line) !== null) throw impossible(state, line);
  return { ...state, question: { ...question, closed: line } };
}

type Answer = Pick<LineOf<"question-closed">, "question" | "option" | "words">;
/** Why these words answer nothing that is asked now (CG-64). */
export function whyNotAnswered(asked: Question | null, { question, option, words }: Answer): string | null {
  if (!asked || asked.closed) return "No question is open";
  const { opened } = asked;
  if (opened.question !== question) return `${question} is not open: ${opened.question} is`;
  if ((words?.length ?? 0) > LONGEST_NEED)
    return `These words are longer than ${LONGEST_NEED} characters: name a file`;
  const ids = opened.options.map((one) => one.id);
  return ids.includes(option) ? null : `${option} is not an option of ${question}: ${ids.join(", ")}`;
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

/** How many questions had an answer at the place of this one (CG-91). */
export const answersHere = (lines: readonly Line[], { run, phase }: Opened): number =>
  answersIn(lines).filter(({ opened }) => opened.run === run && opened.phase === phase).length;
