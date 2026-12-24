// What the fresh reader returns: its answers to the checks by reading, and what it found (RN-52, RN-53).
import { z } from "zod";
import { type Result, wrongFields } from "../result.ts";
import { namesTwice, type Statements, statementsOf } from "../statements.ts";
import { withWords } from "./code.ts";
import type { Needs } from "./needs.ts";

const text = z.string().min(1);
/** The guide of every review asks for it (spec-06, section 8). Nothing reads it yet: whatever its form, a good
 * verdict is not lost for it. */
export const notRead = { harmless: z.unknown().optional() };
const fields = z.strictObject({
  answers: z.array(
    z.strictObject({ check: text, answer: z.enum(["yes", "no", "cannot-tell"]), place: withWords }),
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

/** Serious, and not closed since (CG-29). */
export const isAgainst = ({ severity, status }: Statements["F"][number]): boolean =>
  severity === "serious" && status === "open";

/** Only a finding of a reading before can be closed: otherwise a defect could pass by its status (CG-29, CG-42). */
export const closedAtOnce = (findings: Statements["F"], earlier: Statements["F"] = []): string[] =>
  findings
    .filter((one) => one.status === "closed" && !earlier.some((old) => old.id === one.id))
    .map((one) => `${one.id}: status: closed, though no reading before has found it`);

/** The script believes the detail, not the word: the two must say the same. */
export function disagreement(
  { outcome }: Result,
  findings: Statements["F"],
  no: readonly string[] = [],
): string[] {
  const against = [...findings.filter(isAgainst).map((one) => one.id), ...no];
  if (outcome === "pass" && against.length > 0) return [`outcome: pass, against ${against.join(", ")}`];
  return outcome === "rework" && against.length === 0
    ? ["outcome: rework, without a serious finding open, nor a check answered no"]
    : [];
}
