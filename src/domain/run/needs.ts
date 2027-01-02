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
  /** The results that it holds, in order, each one to be kept if the next ones were given up (RN-80). One letter each. */
  parts: z
    .array(z.strictObject({ text, checks: z.array(text).min(1), why: text }))
    .min(2)
    .max(26)
    .nullable()
    .optional(),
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
  const errors = [...wrong, ...wrongFields(read.error), ...badlyShared(statements.K, read.data?.parts)];
  return errors.length > 0 || !read.success ? { errors } : { statements, fields: read.data };
}

/** Each check is in one part, and in one only (RN-81). */
function badlyShared(K: Statements["K"], parts: Needs["fields"]["parts"]): string[] {
  const shared = (parts ?? []).flatMap((one) => one.checks);
  if (shared.length === 0) return [];
  const all = [...new Set([...K.map((one) => one.id), ...shared])];
  return all.flatMap((id) => {
    if (!K.some((one) => one.id === id)) return [`fields.parts: ${id} is not a check of these needs`];
    const count = shared.filter((one) => one === id).length;
    return count === 1 ? [] : [`fields.parts: ${id} is in ${count} parts: each check is in one`];
  });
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
