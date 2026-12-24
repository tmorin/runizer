// What the steps of a wave return, from the need to the roadmap, and what their readers return (spec-02, sections 3
// and 4). Their form only: what they say of each other is not looked at here.
import { z } from "zod";
import type { WaveActivity } from "../line.ts";
import { type Instead, type Result, readAnswer, wrongFields } from "../result.ts";
import { otherNeeds } from "../run/needs.ts";
import { namesRefused } from "../run/tests.ts";
import { disagreement, notRead } from "../run/verdict.ts";
import { everyOne, type Kind, namesTwice, type Statements, statementsOf } from "../statements.ts";

/** Each must be answered at the objective (CG-C9). */
export const SUBJECTS = [
  "speed",
  "security and private data",
  "reliability",
  "access for all",
  "maintenance",
  "compatibility",
] as const;

const text = z.string().min(1);
const review = {
  outcomes: ["pass", "rework"],
  kinds: ["F"],
  fields: z.strictObject({ links_false: z.array(text).default([]), ...notRead }),
} as const;
const author = ["done", "handed-back"] as const;
const FORMS = {
  findings: {
    outcomes: author,
    kinds: ["N", "E"],
    fields: z.strictObject({ not_observed: z.array(text), other_needs: otherNeeds }),
  },
  cause: { outcomes: author, kinds: ["U", "E"], fields: z.strictObject({ other_needs: otherNeeds }) },
  objective: {
    outcomes: author,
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
    outcomes: author,
    kinds: ["O", "D"],
    fields: z.strictObject({ chosen: text, other_needs: otherNeeds }),
  },
  roadmap: {
    outcomes: author,
    kinds: ["r"],
    fields: z.strictObject({ estimated_from: text, other_needs: otherNeeds }),
  },
  "review-analysis": review,
  "review-roadmap": review,
} as const satisfies Record<
  WaveActivity,
  { outcomes: readonly Result["outcome"][]; kinds: readonly Kind[]; fields: z.ZodType }
>;

/** What one of them returns, once read. */
export interface Step<A extends WaveActivity> {
  readonly statements: Statements;
  readonly fields: z.infer<(typeof FORMS)[A]["fields"]>;
}
export type StepJudged<A extends WaveActivity> =
  { readonly errors: string[] } | Instead | { readonly result: Result; readonly returned: Step<A> };

export function judgeStep<A extends WaveActivity>(activity: A, value: unknown): StepJudged<A> {
  const { outcomes, kinds, fields } = FORMS[activity];
  const answer = readAnswer(outcomes, value);
  if ("errors" in answer || "instead" in answer) return answer;
  const { result } = answer;
  const { errors: wrong, ...statements } = statementsOf(result, kinds);
  const read = fields.safeParse(result.fields);
  const errors = [
    ...wrong,
    ...wrongFields(read.error),
    ...namesTwice(everyOne(statements)),
    ...namesRefused(statements.C),
    ...disagreement(result, statements.F),
    ...(read.data ? wrongNames(statements, read.data) : []),
  ];
  if (errors.length > 0) return { errors };
  return { result, returned: { statements, fields: read.data as Step<A>["fields"] } };
}

/** The names that `fields` must hold. */
function wrongNames(statements: Statements, read: Step<WaveActivity>["fields"]): string[] {
  if ("chosen" in read && !statements.O.some((one) => one.id === read.chosen))
    return [`fields.chosen: ${read.chosen} is not an option; those are: ${ids(statements.O)}`];
  if ("subjects" in read)
    return SUBJECTS.filter((name) => read.subjects.filter((one) => one.subject === name).length !== 1).map(
      (name) => `fields.subjects: ${name} must be answered, once`,
    );
  return [];
}
const ids = (all: readonly { readonly id: string }[]) => all.map((one) => one.id).join(", ") || "none";
