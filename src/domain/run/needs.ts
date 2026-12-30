// What the first call of a run returns: what must be true at the end, and how it is seen (spec-03, section 2).
import { z } from "zod";
import { found } from "../around.ts";
import { commandsOfChecks } from "../commands.ts";
import { type Result, wrongFields } from "../result.ts";
import { path, type Statements, statementsOf, text, texts } from "../statements.ts";
import { type Check, seenByTest } from "../tests.ts";

/** What an author met on the way. Only the pages read it: whatever its form, it never loses the work beside it. */
export const otherNeeds = z.preprocess(
  (all) => (all === undefined || Array.isArray(all) ? all : all === null ? [] : [all]),
  z
    .array(
      z.strictObject({ title: text, text }).or(
        z.unknown().transform((one) => ({
          title: "In the words of the agent",
          text: typeof one === "string" ? one : JSON.stringify(one),
        })),
      ),
    )
    .optional(),
);

const fields = z.strictObject({
  run_form: z.enum(["light", "full"]),
  not_light: z.string().optional(),
  files: z.array(path),
  /** Of a run alone. One of a wave receives what the wave found (S-175). */
  around: found.default([]),
  changed_on_purpose: texts.optional(),
  advice_kept: texts.optional(),
  advice_left: texts.optional(),
  other_needs: otherNeeds,
});

export interface Needs {
  readonly statements: Statements;
  readonly fields: z.infer<typeof fields>;
}

const KINDS = ["N", "E", "U", "FR", "NFR", "K", "X", "D"] as const;
/** Five files at most, tests included (RN-14, RN-92). */
export const MOST_FILES = 5;

export function readNeeds(result: Result): Needs | { errors: string[] } {
  const { errors: wrong, ...statements } = statementsOf(result, KINDS);
  const read = fields.safeParse(result.fields);
  const errors = [...wrong, ...wrongFields(read.error)];
  return errors.length > 0 || !read.success ? { errors } : { statements, fields: read.data };
}

export const checksByTest = ({ statements }: Pick<Needs, "statements">): Check[] => seenByTest(statements.K);

/** Why a run cannot be light (RN-14), or nothing. */
export function whyNotLight({ statements, fields }: Needs): string | null {
  const { run_form, not_light, files } = fields;
  if (run_form === "full") return not_light || "the needs say so";
  if (not_light) return not_light;
  if (commandsOfChecks(statements.K).length > 0)
    return "a check is a command, which another agent must judge";
  const count = new Set(files).size;
  return count > MOST_FILES ? `${count} files are named, ${MOST_FILES} at most` : null;
}
