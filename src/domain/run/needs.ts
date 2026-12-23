// What the first call of a run returns: what must be true at the end, and how it is seen (spec-03, section 2).
import { z } from "zod";
import type { Result } from "../result.ts";
import {
  brokenLinks,
  everyOne,
  type Named,
  namesTwice,
  type Statements,
  statementsOf,
} from "../statements.ts";
import { nameOf, SPEAKABLE } from "./tests.ts";

const text = z.string().min(1);
const texts = z.array(text);
/** In the project, and nowhere else. */
const path = text.refine(
  (one) => !one.startsWith("/") && !one.split("/").includes(".."),
  "a file of the project",
);

/** What an author met on the way. */
export const otherNeeds = z.array(z.strictObject({ title: text, text })).optional();

const fields = z.strictObject({
  run_form: z.enum(["light", "full"]),
  not_light: z.string().optional(),
  files: z.array(path),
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
  const errors = [
    ...wrong,
    ...(read.success ? [] : read.error.issues.map((one) => `fields.${one.path.join(".")}: ${one.message}`)),
  ];
  if (errors.length > 0 || !read.success) return { errors };
  const needs = { statements, fields: read.data };
  const broken = chain(needs);
  return broken.length > 0 ? { errors: broken } : needs;
}

/** The chain from the need to the proof, for a run alone (CG-C1). */
function chain({ statements }: Needs): string[] {
  const { N, FR, NFR, K, X } = statements;
  const all = everyOne(statements);
  const cites = (from: readonly Named[], id: string) => from.some((one) => one.from.includes(id));
  const required = [...FR, ...NFR];
  return [
    ...namesTwice(all),
    ...brokenLinks(all, new Set(all.map((one) => one.id))),
    ...[...required, ...K]
      .filter((one) => !isAsked(one, statements))
      .map((one) => `${one.id}: nobody asked for it: from leads to no demand (N) nor choice (D)`),
    ...(N.length === 0 ? ["no demand (N): what is asked is not said"] : []),
    ...checksByTest({ statements })
      .filter(({ name }) => !SPEAKABLE.test(name))
      .map(
        ({ id }) =>
          `${id}: see.test: a name starts with a letter or a figure, and holds only letters, figures, spaces and _ . , : / + = @ % -`,
      ),
    ...(K.length === 0 ? ["no check (K): nothing would say that it is done"] : []),
    ...N.filter((one) => !cites([...required, ...K, ...X], one.id)).map(
      (one) => `${one.id}: no requirement, check nor exclusion answers this demand`,
    ),
    ...required
      .filter((one) => !cites(K, one.id))
      .map((one) => `${one.id}: no check answers this requirement`),
  ];
}

/** From one requirement or check to another, it comes to a demand or a choice; a fact asks for nothing. */
function isAsked(one: Named, statements: Statements, seen: readonly string[] = []): boolean {
  const { N, FR, NFR, K, D } = statements;
  if (seen.includes(one.id)) return false;
  return one.from.some((name) => {
    if ([...N, ...D].some((other) => other.id === name)) return true;
    const through = [...FR, ...NFR, ...K].find((other) => other.id === name);
    return through !== undefined && isAsked(through, statements, [...seen, one.id]);
  });
}

/** A check that a test answers, with the name that the runner knows. */
export interface Check {
  readonly id: string;
  readonly test: string;
  readonly name: string;
}
export const checksByTest = ({ statements }: Pick<Needs, "statements">): Check[] =>
  statements.K.flatMap(({ id, see }) =>
    "test" in see ? [{ id, test: see.test, name: nameOf(see.test) }] : [],
  );

/** Why a run cannot be light (RN-14), or nothing. */
export function whyNotLight({ statements, fields: { run_form, not_light, files } }: Needs): string | null {
  if (run_form === "full") return not_light || "the needs say so";
  if (not_light) return not_light;
  const count = new Set(files).size;
  if (count > MOST_FILES) return `${count} files are named, ${MOST_FILES} at most`;
  const other = statements.K.find((one) => "command" in one.see);
  return other ? `${other.id} is a command, not a test` : null;
}
