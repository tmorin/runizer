// What the search of the test command returns, before a run or a wave (CG-A0). Then what a run in the full form returns
// between its needs and its verification (spec-03, sections 3 to 5): the
// design, the planning, the reader of both and of the needs, each task and its reader.
import { z } from "zod";
import { AUTHOR, type Form, REVIEW, type Read } from "../form.ts";
import { path, text, texts } from "../statements.ts";
import { prepareForm, suiteForm } from "../suite.ts";
import { did, subject } from "./code.ts";
import { directionFields } from "./direction.ts";
import { otherNeeds } from "./needs.ts";

/** Asked by a guide or by the specifications, and used by a later version: not refused, not read. */
const later = (...names: string[]) => Object.fromEntries(names.map((name) => [name, z.unknown().optional()]));

export const PLAN_FORMS = {
  "test-command": {
    outcomes: AUTHOR,
    kinds: [],
    fields: z.strictObject({
      suites: z.array(suiteForm).min(1),
      prepare: prepareForm.nullable().optional(),
      from: text,
      left_out: z.array(z.strictObject({ suite: text, why: text })),
      tried: texts,
    }),
  },
  "review-test-command": REVIEW,
  design: {
    outcomes: AUTHOR,
    kinds: ["D", "E"],
    fields: z.strictObject({
      approach: text,
      answers: z.array(z.strictObject({ check: text, how: text })),
      rejected: z.array(z.strictObject({ way: text, why: text })),
      architecture_document: path.nullable(),
      other_needs: otherNeeds,
      /** The items of knowledge that the change makes false (KN-41). */
      items_false: texts.optional(),
    }),
  },
  planning: {
    outcomes: AUTHOR,
    kinds: ["T"],
    fields: z.strictObject({
      subject,
      protected_tests: texts,
      other_needs: otherNeeds,
      ...later("partial", "effect"),
    }),
  },
  "review-plan": REVIEW,
  task: {
    outcomes: AUTHOR,
    kinds: ["D", "E"],
    /** `subject`: corrected, once the project has refused the commit for it (RN-72). */
    fields: z.strictObject({ ...did, subject: subject.optional() }),
  },
  "read-task": REVIEW,
  diagnosis: { outcomes: ["done"], kinds: [], fields: directionFields },
} as const satisfies Record<string, Form>;

export type PlanActivity = keyof typeof PLAN_FORMS;
export type Planned<A extends PlanActivity> = Read<(typeof PLAN_FORMS)[A]>;
export const ofPlan = (activity: string): activity is PlanActivity => Object.hasOwn(PLAN_FORMS, activity);
