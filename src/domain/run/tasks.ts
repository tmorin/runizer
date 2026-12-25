// The tasks of a run that is not light (spec-03, section 5): one after the other, each with its check.
import type { Profile } from "../model.ts";
import type { Statement } from "../statements.ts";
import type { Work } from "./code.ts";
import type { Returned } from "./judge.ts";
import { type Check, checksByTest, type Needs } from "./needs.ts";
import { nameOf } from "./tests.ts";

/** How many times one task may be done (spec-01, section 6). */
export const TRIES: Record<Profile, number> = { LOW: 2, HIGH: 3 };

/** What the script runs when it ends (RN-42): what only a reading can say waits for a reader. */
export function checksOfTask({ id, check }: Statement<"T">, needs: Needs): Check[] {
  if ("length" in check) return checksByTest(needs).filter((one) => check.includes(one.id));
  return "test" in check ? [{ id, test: check.test, name: nameOf(check.test) }] : [];
}

/** What the authors of the code gave: of a light run, one result; otherwise, one for each task. */
export function workOf({ work, design, planning, tasks = {}, task }: Returned): Work | undefined {
  const [first, ...others] = [
    ...Object.entries(tasks).map(([id, one]) => ({ ...one, name: `${id}: ` })),
    ...(task ? [{ ...task, name: "The task under way: " }] : []),
  ];
  if (work || !first || !design || !planning) return work;
  const all = [first, ...others];
  return {
    statements: {
      ...first.statements,
      D: all.flatMap((one) => one.statements.D),
      E: all.flatMap((one) => one.statements.E),
    },
    fields: {
      did: all.map((one) => one.name + one.fields.did).join("\n"),
      tests_written: all.flatMap((one) => one.fields.tests_written),
      files_added: all.flatMap((one) => one.fields.files_added),
      other_needs: all.flatMap((one) => one.fields.other_needs ?? []),
      design: design.fields.approach,
      subject: planning.fields.subject,
    },
  };
}

/** The files that the plan names. */
export const plannedFiles = ({ needs, planning }: Returned): readonly string[] =>
  planning ? planning.statements.T.flatMap((one) => one.files) : (needs?.fields.files ?? []);
