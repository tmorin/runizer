// What the fresh reader returns: its answers to the checks by reading, and what it found (RN-52, RN-53).
import { z } from "zod";
import { disagreement, notRead } from "../form.ts";
import { type Result, wrongFields } from "../result.ts";
import { namesTwice, type Statements, statementsOf, text } from "../statements.ts";
import type { Needs } from "./needs.ts";

const fields = z.strictObject({
  answers: z.array(
    z.strictObject({ check: text, answer: z.enum(["yes", "no", "cannot-tell"]), place: text }),
  ),
  ...notRead,
  renamed: z.unknown().optional(),
});
type Answer = z.infer<typeof fields>["answers"][number];

export interface Verdict {
  readonly passed: boolean;
  readonly answers: readonly Answer[];
  readonly findings: Statements["F"];
}

/** A check that only a reader can answer. */
export const checksByReading = ({ statements }: Needs) =>
  statements.K.flatMap(({ id, text, see }) => ("read" in see ? [{ id, text, read: see.read }] : []));

export function readVerdict(result: Result, needs: Needs): Verdict | { errors: string[] } {
  const { errors: wrong, F: findings } = statementsOf(result, ["F"]);
  const read = fields.safeParse(result.fields);
  if (!read.success) return { errors: [...wrong, ...wrongFields(read.error)] };
  const { answers } = read.data;
  const asked = checksByReading(needs).map((one) => one.id);
  const no = answers.filter((one) => one.answer !== "yes").map((one) => `${one.check}: ${one.answer}`);
  const errors = [
    ...wrong,
    ...namesTwice(findings),
    ...closedAtOnce(findings),
    ...asked
      .filter((id) => answers.filter((one) => one.check === id).length !== 1)
      .map((id) => `fields.answers: ${id} must be answered, once`),
    ...answers
      .filter((one) => !asked.includes(one.check))
      .map(
        (one) =>
          `fields.answers: ${one.check} is not a check by reading; those are: ${asked.join(", ") || "none"}`,
      ),
    ...disagreement(result, findings, no),
  ];
  return errors.length > 0 ? { errors } : { passed: result.outcome === "pass", answers, findings };
}

/** Only a finding of a reading before can be closed: otherwise a defect could pass by its status (CG-29, CG-42). */
export const closedAtOnce = (findings: Statements["F"], earlier: Statements["F"] = []): string[] =>
  findings
    .filter((one) => one.status === "closed" && !earlier.some((old) => old.id === one.id))
    .map((one) => `${one.id}: status: closed, though no reading before has found it`);
