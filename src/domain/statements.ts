// The statements that agents write (spec-06, section 8): one form for each type.
import { z } from "zod";
import type { Result } from "./result.ts";
import { inRepository, oneLine } from "./suite.ts";

/** What an agent writes. Blanks or signs alone say nothing, and git would take the next line for the subject. */
export const text = z.string().regex(/[\p{L}\p{N}]/u, "it says nothing: a letter or a figure at least");
export const texts = z.array(text);
/** In the project, and nowhere else; written in one way only, to be compared. */
export const path = text
  .transform((one) => one.trim())
  .refine((one) => !one.startsWith("/") && !one.split("/").includes(".."), "a file of the project")
  .transform((one) => one.replace(/^(\.?\/)+|(?<=\/)(\.?\/)+/g, ""));
const all = { text, from: texts.default([]) };
const id = (type: string) => z.string().regex(new RegExp(`^${type}[1-9]\\d*$`), `${type} and a number`);
const base = <T extends string>(type: T) => ({ type: z.literal(type), id: id(type), ...all });

export const source = z
  .strictObject({
    resource: text,
    quote: z.string().optional(),
    in: inRepository.optional(),
    exit: z.int().optional(),
    /** Of a command: the words that matter in what it says. */
    output: z.string().optional(),
    harmless: z.boolean().optional(),
  })
  .refine(({ resource }) => !resource.startsWith("command:") || oneLine.safeParse(resource).success, {
    message: "a command is one line, without any hidden character, nor any space but the usual one",
    path: ["resource"],
  });
const sources = z.array(source).min(1);

const byTest = z.strictObject({ test: text });
const byReading = z.strictObject({ read: text, why: text });

const byCommand = z.strictObject({
  command: oneLine,
  in: inRepository.default("."),
  expects: z.strictObject({ exit: z.int().min(0).max(255), output: z.string().optional() }),
  harmless: z.literal(
    true,
    "true: one that cannot be repeated, or writes outside the project, is not a check",
  ),
  /** Too long to be tried before the work (RN-12). */
  lasts: z.boolean().optional(),
});

/** The way to observe: a test, a command, or a reading. */
const see = z.union([byTest, byCommand, byReading], {
  error: 'one of {"test"}, {"command", "in", "expects", "harmless"}, {"read", "why"}',
});
export type See = z.infer<typeof see>;

/** The kinds of work that an agent names; the script draws the rest from them (CG-30). */
export const WORKS = ["mechanical", "hard", "sensitive", "other"] as const;
export type WorkKind = (typeof WORKS)[number];

export const taskForm = z.strictObject({
  ...base("T"),
  files: z.array(path).min(1),
  /** The checks that it makes true, or its own way to be seen when it serves none, as a preparation does. */
  check: z.union([texts.min(1), see], {
    error: 'a list of checks (K), or {"test"}, {"command", "expects", "harmless"}, or {"read", "why"}',
  }),
  after: texts.default([]),
  work: z.enum(WORKS),
  /** The items of knowledge that it needs, by their names (KN-41). */
  items: texts.optional(),
  /** Read once skills are given. */
  skills: z.unknown().optional(),
});
export const findingForm = z.strictObject({
  ...base("F"),
  place: text,
  severity: z.enum(["serious", "noted"]),
  status: z.enum(["open", "closed"]).default("open"),
  on: text.optional(),
  criterion: text.optional(),
});
export const runForm = z.strictObject({
  ...base("r"),
  id: z.string().regex(/^r\d\d$/, "r and two figures"),
  after: z.array(z.strictObject({ run: text, why: text })),
  run_form: z.enum(["light", "full"]),
  not_light: z.string().default(""),
  sensitive: z.boolean(),
  files: texts,
  cost: z.enum(["small", "medium", "large"]),
});
const forms = {
  N: z.strictObject({ ...base("N"), sources, for_whom: text.nullable(), what_for: text.nullable() }),
  E: z.strictObject({ ...base("E"), sources }),
  U: z.strictObject({ ...base("U"), tried: text, ruled_out: texts.default([]) }),
  X: z.strictObject({ ...base("X"), why: text, need: text.optional() }),
  // `confirmed` is given by the human only (FM-41).
  D: z.strictObject({
    ...base("D"),
    principle: z.int().min(1).max(5),
    set_aside: texts.default([]),
    confirmed: z.literal(false, "false: only the human confirms").default(false),
    against: texts.default([]),
  }),
  FR: z.strictObject(base("FR")),
  NFR: z.strictObject(base("NFR")),
  K: z.strictObject({ ...base("K"), see }),
  C: z.strictObject({ ...base("C"), see, today: text }),
  T: taskForm,
  // What cannot be undone: nobody does it before all the rest is verified (RN-45). `from` names the checks that it makes true.
  I: z.strictObject({
    ...base("I"),
    text: text.pipe(oneLine),
    command: oneLine,
    in: inRepository.default("."),
    target: text.pipe(oneLine),
    other_way: text,
  }),
  O: z.strictObject({ ...base("O"), cost: text, risk: text, cannot_undo: text }),
  r: runForm,
  F: findingForm,
};
export type Kind = keyof typeof forms;
export type Statement<K extends Kind> = z.infer<(typeof forms)[K]>;
export type Statements = { readonly [K in Kind]: readonly Statement<K>[] };
export type Named = { readonly id: string; readonly from: readonly string[] };

/** The statements by type, and all that is wrong: the name, the key, what is allowed. */
export function statementsOf(
  result: Result,
  allowed: readonly Kind[],
): Statements & { readonly errors: string[] } {
  const found = Object.fromEntries(KINDS.map((kind) => [kind, []])) as unknown as Record<Kind, unknown[]>;
  const errors: string[] = [];
  for (const one of result.statements) {
    const kind = allowed.find((name) => name === one.type);
    if (!kind) {
      errors.push(`${one.id}: type ${one.type}; allowed here: ${allowed.join(", ")}`);
      continue;
    }
    const read = forms[kind].safeParse(one);
    if (read.success) found[kind].push(read.data);
    else
      errors.push(
        ...read.error.issues.map((issue) =>
          [one.id, issue.path.join("."), issue.message].filter(Boolean).join(": "),
        ),
      );
  }
  return { ...(found as unknown as Statements), errors };
}

/** All of them, in one list. */
export const everyOne = (statements: Statements | undefined): Named[] =>
  KINDS.flatMap((kind): readonly Named[] => statements?.[kind] ?? []);
const KINDS = Object.keys(forms) as Kind[];

/** Links to a statement that does not exist (CG-C1). `known` holds the items and the tests that may be cited too. A finding is of a
 * reading, not of the chain: an agent may cite the one it was given, though its round is over. */
export const brokenLinks = (all: readonly Named[], known: ReadonlySet<string>): string[] =>
  all.flatMap((one) =>
    one.from
      .filter((name) => !/^F\d+$/.test(name) && !known.has(name))
      .map((name) => `${one.id}: from: ${name} does not exist`),
  );

/** All the names met from these ones, by what each leads to. */
export function reached(from: readonly string[], next: (name: string) => readonly string[]): Set<string> {
  const met = new Set(from);
  for (const name of met) for (const other of next(name)) met.add(other);
  return met;
}

/** Whether its links come to one of `ends`, straight or through others: a fact asks for nothing (CG-C1). */
export function leadsTo(one: Named, ends: readonly Named[], through: readonly Named[]): boolean {
  const met = reached(one.from, (name) => through.find((other) => other.id === name)?.from ?? []);
  return ends.some((end) => met.has(end.id));
}

export const NO_DEMAND = "no demand (N): what is asked is not said";
export const nobodyAsked = ({ id }: Named) =>
  `${id}: nobody asked for it: from leads to nothing that this work must do: no demand (N), no criterion that it promises (C), no choice (D)`;

/** Numbers come from the agent: the script checks that each is given once (CG-08). */
export function namesTwice(all: readonly Named[]): string[] {
  const names = all.map((one) => one.id);
  return [...new Set(names.filter((name, index) => names.indexOf(name) !== index))].map(
    (name) => `${name}: this name is given twice`,
  );
}
