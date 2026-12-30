// The form of what an activity returns: its outcomes, the statements allowed, its fields (FM-40).
import { z } from "zod";
import { type Instead, type Result, readAnswer, wrongFields } from "./result.ts";
import { everyOne, type Kind, namesTwice, type Statements, statementsOf } from "./statements.ts";
import { namesRefused } from "./tests.ts";

export interface Form {
  readonly outcomes: readonly Result["outcome"][];
  readonly kinds: readonly Kind[];
  readonly fields: z.ZodType;
}
/** What a launch returned, once read in this form. */
export interface Read<F extends Form> {
  readonly statements: Statements;
  readonly fields: z.infer<F["fields"]>;
}
export type JudgedAs<F extends Form> =
  { readonly errors: string[] } | Instead | { readonly result: Result; readonly returned: Read<F> };

export const AUTHOR = ["done", "handed-back"] as const;
/** The guide of every review asks for it (spec-06, section 8). `judgedHarmless` reads the names in it: whatever its form,
 * a good verdict is not lost for it. */
export const anyHarmless = { harmless: z.unknown().optional() };
export const REVIEW = {
  outcomes: ["pass", "rework"],
  kinds: ["F"],
  fields: z.strictObject(anyHarmless),
} as const satisfies Form;

/** How a task that serves no check is seen. */
export const ownWays = (tasks: Statements["T"]) =>
  tasks.flatMap(({ id, from, check }) => ("length" in check ? [] : [{ id, from, see: check }]));

/** The form only: what a result says of the others is not looked at here. */
export function readAs<F extends Form>(form: F, value: unknown): JudgedAs<F> {
  const answer = readAnswer(form.outcomes, value);
  if ("errors" in answer || "instead" in answer) return answer;
  const { result } = answer;
  const { errors: wrong, ...statements } = statementsOf(result, form.kinds);
  const read = form.fields.safeParse(result.fields);
  const errors = [
    ...wrong,
    ...wrongFields(read.error),
    ...namesTwice(everyOne(statements)),
    ...namesRefused([...statements.C, ...statements.K, ...ownWays(statements.T)]),
    ...disagreement(result, statements.F),
  ];
  if (errors.length > 0) return { errors };
  return { result, returned: { statements, fields: read.data as z.infer<F["fields"]> } };
}

/** Serious, and not closed since (CG-29). */
export const isAgainst = ({ severity, status }: Statements["F"][number]): boolean =>
  severity === "serious" && status === "open";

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

/** Only a finding of a reading before can be closed: otherwise a defect could pass by its status (CG-29, CG-42). */
export const closedAtOnce = (findings: Statements["F"], earlier: Statements["F"] = []): string[] =>
  findings
    .filter((one) => one.status === "closed" && !earlier.some((old) => old.id === one.id))
    .map((one) => `${one.id}: status: closed, though no reading before has found it`);

/** The start of a long reason, where the whole is said elsewhere. */
export const shortly = (words: string, longest = 240): string =>
  words.length > longest ? `${words.slice(0, longest).replace(/\s+\S*$/, "")}…` : words;
