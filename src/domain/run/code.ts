// What the second call of a light run returns: what it did, beside the files themselves (RN-90).
import { z } from "zod";
import type { Result } from "../result.ts";
import { brokenLinks, everyOne, namesTwice, type Statements, statementsOf } from "../statements.ts";
import { type Needs, otherNeeds } from "./needs.ts";

const text = z.string().min(1);
/** A text of blanks says nothing, and git would take the next line for the subject. */
export const withWords = z.string().regex(/[\p{L}\p{N}]/u, "it says nothing");
const fields = z.strictObject({
  did: text,
  design: text,
  /** One line, in the form of the commits of the project. */
  subject: withWords.max(200).refine((one) => !/[\r\n]/.test(one), "one line"),
  tests_written: z.array(text),
  files_added: z.array(z.strictObject({ file: text, reason: text })),
  /** Why this work is not light after all (RN-94). */
  not_light: z.string().optional(),
  other_needs: otherNeeds,
});

export interface Work {
  readonly statements: Statements;
  readonly fields: z.infer<typeof fields>;
}

export function readWork(result: Result, needs: Needs): Work | { errors: string[] } {
  const { errors, ...statements } = statementsOf(result, ["E", "D"]);
  const read = fields.safeParse(result.fields);
  const wrong = read.error?.issues.map((one) => `fields.${one.path.join(".")}: ${one.message}`) ?? [];
  const mine = everyOne(statements);
  const all = [...everyOne(needs.statements), ...mine];
  const broken = [...namesTwice(all), ...brokenLinks(mine, new Set(all.map((one) => one.id)))];
  if (!read.success || errors.length + broken.length > 0) return { errors: [...errors, ...wrong, ...broken] };
  return { statements, fields: read.data };
}
