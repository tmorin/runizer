// What the first call of a run returns: what must be true at the end, and how it is seen (spec-03, section 2).
import { z } from "zod";
import { type Result, wrongFields } from "../result.ts";
import {
  brokenLinks,
  everyOne,
  leadsTo,
  type Named,
  NO_DEMAND,
  namesTwice,
  nobodyAsked,
  type Statements,
  statementsOf,
} from "../statements.ts";
import { nameOf, namesRefused } from "./tests.ts";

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
  const errors = [...wrong, ...wrongFields(read.error)];
  if (errors.length > 0 || !read.success) return { errors };
  const needs = { statements, fields: read.data };
  const broken = chain(needs);
  return broken.length > 0 ? { errors: broken } : needs;
}

/** The chain from the need to the proof, for a run alone (CG-C1). */
function chain({ statements }: Needs): string[] {
  const { N, FR, NFR, K, X, D } = statements;
  const all = everyOne(statements);
  const cites = (from: readonly Named[], id: string) => from.some((one) => one.from.includes(id));
  const required = [...FR, ...NFR];
  return [
    ...namesTwice(all),
    ...brokenLinks(all, new Set(all.map((one) => one.id))),
    ...[...required, ...K]
      .filter((one) => !leadsTo(one, [...N, ...D], [...required, ...K]))
      .map((one) => nobodyAsked(one)),
    ...(N.length === 0 ? [NO_DEMAND] : []),
    ...namesRefused(K),
    ...(K.length === 0 ? ["no check (K): nothing would say that it is done"] : []),
    ...N.filter((one) => !cites([...required, ...K, ...X], one.id)).map(
      (one) => `${one.id}: no requirement, check nor exclusion answers this demand`,
    ),
    ...required
      .filter((one) => !cites(K, one.id))
      .map((one) => `${one.id}: no check answers this requirement`),
  ];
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
