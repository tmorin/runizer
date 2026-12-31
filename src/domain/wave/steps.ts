// What the steps of a wave return, from the need to the roadmap, and what their readers return (spec-02, sections 3
// and 4). Their form only: what they say of each other is not looked at here.
import { z } from "zod";
import { around } from "../around.ts";
import { AUTHOR, anyHarmless, type Form, type JudgedAs, REVIEW, type Read, readAs } from "../form.ts";
import type { WaveActivity } from "../line.ts";
import { otherNeeds } from "../run/needs.ts";
import { answersForm } from "../run/verdict.ts";
import { text } from "../statements.ts";

const FORMS = {
  findings: {
    outcomes: AUTHOR,
    kinds: ["N", "E"],
    fields: z.strictObject({ not_observed: z.array(text), other_needs: otherNeeds }),
  },
  cause: { outcomes: AUTHOR, kinds: ["U", "E"], fields: z.strictObject({ other_needs: otherNeeds }) },
  objective: {
    outcomes: AUTHOR,
    kinds: ["C", "X", "D", "E"],
    fields: z.strictObject({
      around,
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
  observation: {
    outcomes: AUTHOR,
    kinds: [],
    fields: z.strictObject({ answers: answersForm, to_try: z.array(text) }),
  },
  "review-observation": {
    ...REVIEW,
    fields: z.strictObject({
      ...anyHarmless,
      /** Each thing false, given to the finished run that caused it, or to none (spec-02, section 6). */
      run_at_fault: z
        .array(z.strictObject({ run: text.nullable(), breaks: z.array(text), defect: text }))
        .default([]),
    }),
  },
  "review-request": REVIEW,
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
  return [];
}
const ids = (all: readonly { readonly id: string }[]) => all.map((one) => one.id).join(", ") || "none";
