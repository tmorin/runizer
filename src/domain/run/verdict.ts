// What the fresh reader returns: its answers to the checks by reading, and what it found (RN-52, RN-53).
import { z } from "zod";
import type { Result } from "../result.ts";
import { namesTwice, type Statements, statementsOf } from "../statements.ts";
import { withWords } from "./code.ts";
import type { Needs } from "./needs.ts";

const text = z.string().min(1);
const fields = z.strictObject({
  answers: z.array(
    z.strictObject({ check: text, answer: z.enum(["yes", "no", "cannot-tell"]), place: withWords }),
  ),
  /** The guide of every review asks for them (spec-06, section 8). Nothing reads them yet: whatever their form, a good
   * verdict is not lost for them. */
  harmless: z.unknown().optional(),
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
  if (!read.success)
    return {
      errors: [...wrong, ...read.error.issues.map((one) => `fields.${one.path.join(".")}: ${one.message}`)],
    };
  const { answers } = read.data;
  const asked = checksByReading(needs).map((one) => one.id);
  const passed = result.outcome === "pass";
  const against = [
    ...findings.filter((one) => one.severity === "serious").map((one) => one.id),
    ...answers.filter((one) => one.answer !== "yes").map((one) => `${one.check}: ${one.answer}`),
  ];
  const errors = [
    ...wrong,
    ...namesTwice(findings),
    ...asked
      .filter((id) => answers.filter((one) => one.check === id).length !== 1)
      .map((id) => `fields.answers: ${id} must be answered, once`),
    ...answers
      .filter((one) => !asked.includes(one.check))
      .map(
        (one) =>
          `fields.answers: ${one.check} is not a check by reading; those are: ${asked.join(", ") || "none"}`,
      ),
    // The script believes the detail, not the word: the two must say the same.
    ...(passed && against.length > 0 ? [`outcome: pass, against ${against.join(", ")}`] : []),
    ...(!passed && against.length === 0
      ? ["outcome: rework, without a serious finding nor a check answered no"]
      : []),
  ];
  return errors.length > 0 ? { errors } : { passed, answers, findings };
}
