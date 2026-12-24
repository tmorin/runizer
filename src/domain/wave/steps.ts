// What the steps of a wave return, from the need to the roadmap, and what their readers return (spec-02, sections 3
// and 4). Their form only: what they say of each other is not looked at here.
import { z } from "zod";
import { AUTHOR, type Form, type JudgedAs, REVIEW, type Read, readAs } from "../form.ts";
import type { WaveActivity } from "../line.ts";
import { otherNeeds } from "../run/needs.ts";
import { text } from "../statements.ts";

/** Each must be answered at the objective (CG-C9). */
export const SUBJECTS = [
  "speed",
  "security and private data",
  "reliability",
  "access for all",
  "maintenance",
  "compatibility",
] as const;

const FORMS = {
  findings: {
    outcomes: AUTHOR,
    kinds: ["N", "E"],
    fields: z.strictObject({ not_observed: z.array(text), other_needs: otherNeeds }),
  },
  cause: { outcomes: AUTHOR, kinds: ["U", "E"], fields: z.strictObject({ other_needs: otherNeeds }) },
  objective: {
    outcomes: AUTHOR,
    kinds: ["C", "X", "D"],
    fields: z.strictObject({
      subjects: z.array(
        z.strictObject({
          subject: z.enum(SUBJECTS),
          answer: z.enum(["concerned", "covered", "not-concerned"]),
          by: text,
        }),
      ),
      other_needs: otherNeeds,
    }),
  },
  solution: {
    outcomes: AUTHOR,
    kinds: ["O", "D"],
    fields: z.strictObject({ chosen: text, other_needs: otherNeeds }),
  },
  roadmap: {
    outcomes: AUTHOR,
    kinds: ["r"],
    fields: z.strictObject({ estimated_from: text, other_needs: otherNeeds }),
  },
  "review-analysis": REVIEW,
  "review-roadmap": REVIEW,
} as const satisfies Record<WaveActivity, Form>;

/** What one of them returns, once read. */
export type Step<A extends WaveActivity> = Read<(typeof FORMS)[A]>;

export function judgeStep<A extends WaveActivity>(activity: A, value: unknown): JudgedAs<(typeof FORMS)[A]> {
  const judged = readAs(FORMS[activity], value);
  const errors = "returned" in judged ? wrongNames(judged.returned) : [];
  return errors.length > 0 ? { errors } : judged;
}

/** The names that `fields` must hold. */
function wrongNames({ statements, fields: read }: Step<WaveActivity>): string[] {
  if ("chosen" in read && !statements.O.some((one) => one.id === read.chosen))
    return [`fields.chosen: ${read.chosen} is not an option; those are: ${ids(statements.O)}`];
  if ("subjects" in read)
    return SUBJECTS.filter((name) => read.subjects.filter((one) => one.subject === name).length !== 1).map(
      (name) => `fields.subjects: ${name} must be answered, once`,
    );
  return [];
}
const ids = (all: readonly { readonly id: string }[]) => all.map((one) => one.id).join(", ") || "none";
