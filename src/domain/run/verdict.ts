// What the fresh reader returns: its answers to the checks by reading, and what it found (RN-52, RN-53).
import { z } from "zod";
import { forgotten } from "../document.ts";
import { anyHarmless, closedAtOnce, disagreement } from "../form.ts";
import { type Result, wrongFields } from "../result.ts";
import { namesTwice, type Statements, statementsOf, text } from "../statements.ts";
import type { Needs } from "./needs.ts";

/** What a reader answers to each check, or criterion, that no test can say. */
export const answersForm = z.array(
  z.strictObject({ check: text, answer: z.enum(["yes", "no", "cannot-tell"]), place: text }),
);
type Answer = z.infer<typeof answersForm>[number];
/** Each one asked is answered, once, and no other. */
export const wrongAnswers = (
  answers: readonly Answer[],
  asked: readonly string[],
  what: string,
): string[] => [
  ...asked
    .filter((id) => answers.filter((one) => one.check === id).length !== 1)
    .map((id) => `fields.answers: ${id} must be answered, once`),
  ...answers
    .filter((one) => !asked.includes(one.check))
    .map((one) => `fields.answers: ${one.check} is not ${what}; those are: ${asked.join(", ") || "none"}`),
];

const fields = z.strictObject({
  answers: answersForm,
  ...anyHarmless,
});

export interface Verdict {
  readonly passed: boolean;
  readonly answers: readonly Answer[];
  readonly findings: Statements["F"];
}

/** A check that only a reader can answer. */
export const checksByReading = ({ statements }: Needs) =>
  statements.K.flatMap(({ id, text, see }) => ("read" in see ? [{ id, text, read: see.read }] : []));

/** `found`: by the reading of the whole before this one. */
export function readVerdict(
  result: Result,
  needs: Needs,
  found: Statements["F"] = [],
): Verdict | { errors: string[] } {
  const { errors: wrong, F: findings } = statementsOf(result, ["F"]);
  const read = fields.safeParse(result.fields);
  if (!read.success) return { errors: [...wrong, ...wrongFields(read.error)] };
  const { answers } = read.data;
  const asked = checksByReading(needs).map((one) => one.id);
  const no = answers.filter((one) => one.answer !== "yes").map((one) => `${one.check}: ${one.answer}`);
  const errors = [
    ...wrong,
    ...namesTwice(findings),
    ...forgotten(findings, found),
    ...closedAtOnce(findings, found),
    ...wrongAnswers(answers, asked, "a check by reading"),
    ...disagreement(result, findings, no),
  ];
  return errors.length > 0 ? { errors } : { passed: result.outcome === "pass", answers, findings };
}
