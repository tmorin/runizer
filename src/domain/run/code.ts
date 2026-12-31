// What the second call of a light run returns: what it did, beside the files themselves (RN-90).
import { z } from "zod";
import { type Result, wrongFields } from "../result.ts";
import { type Statements, statementsOf, text, texts } from "../statements.ts";
import { otherNeeds } from "./needs.ts";

/** The first line of the commit, in the form of those of the project. */
export const subject = text.max(200).refine((one) => !/[\r\n]/.test(one), "one line");
/** What the author of a change says of it. */
export const did = {
  did: text,
  /** Not said: none, and the script puts back what nobody named. */
  files_added: z.array(z.strictObject({ file: z.string().min(1), reason: text })).default([]),
  other_needs: otherNeeds,
};
/** Which tests the change can break, and if its effect may go beyond them (CG-A5). An effect that is not said is unknown. */
export const reach = { partial: texts, effect: z.enum(["known", "wide", "unknown"]) };
export const reachSaid = { partial: texts.default([]), effect: reach.effect.default("unknown") };

const fields = z.strictObject({
  ...did,
  ...reachSaid,
  design: text,
  subject,
  /** Why this work is not light after all (RN-94). */
  not_light: z.string().optional(),
});

/** The files that the author of a work done says that it added to the plan; nothing if it did not finish. */
export function filesSaid(value: unknown): string[] | null {
  const read = z
    .object({ outcome: z.literal("done"), fields: z.object({ files_added: did.files_added }) })
    .safeParse(value);
  return read.success ? read.data.fields.files_added.map((one) => one.file) : null;
}

export interface Work {
  readonly statements: Statements;
  readonly fields: z.infer<typeof fields>;
}

export function readWork(result: Result): Work | { errors: string[] } {
  const { errors, ...statements } = statementsOf(result, ["E", "D"]);
  const read = fields.safeParse(result.fields);
  if (!read.success || errors.length > 0) return { errors: [...errors, ...wrongFields(read.error)] };
  return { statements, fields: read.data };
}
