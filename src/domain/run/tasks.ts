// The tasks of a run that is not light (spec-03, section 5): one after the other, each with its check.
import { type Command, commandsOfChecks } from "../commands.ts";
import { ownWays } from "../form.ts";
import type { Profile } from "../model.ts";
import type { Statement } from "../statements.ts";
import { type Check, nameOf } from "../tests.ts";
import type { Work } from "./code.ts";
import type { Returned } from "./judge.ts";
import { checksByTest, type Needs } from "./needs.ts";
import type { Run } from "./state.ts";
import { serving } from "./within.ts";

/** How many times one task may be done (spec-01, section 6). */
export const TRIES: Record<Profile, number> = { LOW: 2, HIGH: 3 };

/** What the script runs when it ends (RN-42): what only a reading can say waits for a reader. */
export function checksOfTask({ id, check }: Statement<"T">, needs: Needs): Check[] {
  if ("length" in check) return checksByTest(needs).filter((one) => check.includes(one.id));
  return "test" in check ? [{ id, test: check.test, name: nameOf(check.test) }] : [];
}

export function commandsOfTask({ id, from, check }: Statement<"T">, { statements }: Needs): Command[] {
  if ("length" in check) return commandsOfChecks(statements.K).filter((one) => check.includes(one.id));
  return commandsOfChecks([{ id, from, see: check }]);
}

/** Every check of a run that is a command: those of its needs, and those that its tasks bring (RN-50). */
export const commandsOfRun = ({ needs, planning }: Returned): Command[] =>
  commandsOfChecks([...(needs?.statements.K ?? []), ...ownWays(planning?.statements.T ?? [])]);

/**
 * What the plan holds that cannot be undone, each with what is looked at after it and never before: its checks, and after
 * the last one the criteria that they serve. One whose checks were all true before the code is not needed, unless it is
 * what the human did: known by what it does, in this plan or in another one.
 */
export function actionsOfPlan(
  { checks, before, done_by_hand }: Pick<Run, "checks" | "before" | "done_by_hand">,
  { needs, planning, within }: Returned,
) {
  if (!needs) return [];
  const { K } = needs.statements;
  const asked = (planning?.statements.I ?? [])
    .map((one) => ({
      ...{ one, mine: K.filter(({ id }) => one.from.includes(id)) },
      done: done_by_hand.findLast(({ opened: { action } }) =>
        (["command", "in", "target"] as const).every((key) => action?.[key] === one[key]),
      ),
    }))
    .filter(({ mine, done }) => done || mine.some(({ id }) => (before[id] ?? checks[id]) !== "already-true"));
  const criteria = (within?.due ?? []).filter(({ id }) =>
    serving(needs, { id, from: [] }).some((check) => asked.some(({ mine }) => mine.includes(check))),
  );
  return asked.map(({ one, mine, done }, index) => ({
    ...one,
    done,
    asks: `This cannot be undone, and only you do it: ${one.text}. On ${one.target}, in ${one.in === "." ? "the top of the project" : `the folder ${one.in}`}, type: ${one.command}`,
    after: [...commandsOfChecks(mine), ...(index === asked.length - 1 ? criteria : [])],
  }));
}

/** How many times the verification of the whole may send back to the code (spec-01, section 6). */
export const RETURNS = 2;

/** What the authors of the code gave: a light run has one, then one for each task. */
export function workOf({ work, design, planning, tasks = {}, task }: Returned): Work | undefined {
  const done = [
    ...Object.entries(tasks).map(([id, one]) => ({ ...one, name: `${id}: ` })),
    ...(task ? [{ ...task, name: "The task under way: " }] : []),
  ];
  const all = [...(work ? [{ ...work, name: "" }] : []), ...done];
  const [first] = all;
  const design_said = work?.fields.design ?? design?.fields.approach;
  // Only a task that the script added may correct them: those of the plan come before any commit (RN-72).
  const planned = planning?.statements.T.map((one) => one.id) ?? [];
  const added = Object.entries(tasks).filter(([id]) => !planned.includes(id));
  const last = <K extends "subject" | "partial" | "effect">(name: K) =>
    added.findLast(([, { fields }]) => fields[name] !== undefined)?.[1].fields[name] ??
    (work ?? planning)?.fields[name];
  const subject = last("subject");
  if (!first || design_said === undefined || subject === undefined) return undefined;
  return {
    statements: {
      ...first.statements,
      D: all.flatMap((one) => one.statements.D),
      E: all.flatMap((one) => one.statements.E),
    },
    fields: {
      ...work?.fields,
      did: all.map((one) => one.name + one.fields.did).join("\n"),
      files_added: all.flatMap((one) => one.fields.files_added),
      other_needs: all.flatMap((one) => one.fields.other_needs ?? []),
      ...{ design: design_said, subject },
      ...{ partial: last("partial") ?? [], effect: last("effect") ?? "unknown" },
    },
  };
}

/** The files that the plan names. */
export const plannedFiles = ({ needs, planning }: Returned): readonly string[] =>
  planning ? planning.statements.T.flatMap((one) => one.files) : (needs?.fields.files ?? []);

/** What a repair of the whole may touch: nothing when no code was written. */
export const touched = ({ changed }: Pick<Run, "changed">, results: Returned): string[] =>
  changed ? [...new Set([...plannedFiles(results), ...changed.files.map((one) => one.path)])] : [];
