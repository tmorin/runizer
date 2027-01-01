// `.runizer/settings.yaml`, written by the human only (spec-06, section 2).
import { join } from "node:path";
import { parse, parseDocument } from "yaml";
import { z } from "zod";
import {
  inRepository,
  oneLine,
  type Problem,
  prepareForm,
  type SettingsRead,
  SIZES,
  suiteGiven,
} from "../domain/index.ts";
import { read } from "../files/index.ts";
import { configHome } from "../process/index.ts";

export const SETTINGS = ".runizer/settings.yaml";

const text = z.string().min(1);
const suite = suiteGiven.partial();
const repository = z.strictObject({
  path: text,
  exit: z.enum(["none", "push", "pull-request"]).optional(),
  prepare: prepareForm.extend({ in: prepareForm.shape.in.default(".") }).optional(),
  /** One suite, or a list. */
  test: z
    .preprocess(
      (given) => (Array.isArray(given) ? given : [given]),
      z.array(suite).min(1, "one suite, or a list of them"),
    )
    .optional(),
});
/** It goes in the command line of the harness: never an option. */
const model = z.string().regex(/^[A-Za-z0-9][\w.:/@[\]-]*$/, "the name of a model");
const tool = z.string().regex(/^[A-Za-z][\w-]*$/, "the name of a tool, alone");
/** Compared word for word with that of a plan: one way to write it. */
const folder = inRepository.refine(
  (path) => path === "." || path.split("/").every((part) => part !== "" && part !== "."),
  { message: "`.`, or a folder without `./` before it nor `/` after it" },
);
const file = z.strictObject({
  form: z.literal(1).optional(),
  harness: text.optional(),
  profile: z.enum(["LOW", "HIGH"]).optional(),
  /** It goes in every brief. */
  instruction: text.max(5000).optional(),
  limits: z
    .strictObject({
      cost: z.number().positive().optional(),
      off_limits: z
        // No pattern, nor a step that would make the path read otherwise than it is compared.
        .array(
          z
            .string()
            .regex(
              /^(?!\/)(?!(.*\/)?(\.\.?)?\/)(?!(.*\/)?\.\.?$)[^*?[]+$/,
              "a path from the top of the project, without a pattern",
            ),
        )
        .optional(),
    })
    .optional(),
  /** Compared with the plans word for word (CG-6G). */
  actions: z
    .strictObject({
      allow: z.array(z.strictObject({ run: oneLine, in: folder.default("."), target: oneLine })).optional(),
      never: z
        .array(
          z
            .strictObject({ run: oneLine.optional(), target: oneLine.optional() })
            .refine(({ run, target }) => (run === undefined) !== (target === undefined), {
              message: "`run` or `target`, one of them: each one forbids alone",
            }),
        )
        .optional(),
    })
    .optional(),
  tools: z.array(tool).optional(),
  models: z.record(z.string(), z.partialRecord(z.enum(SIZES), model)).optional(),
  repos: z.record(z.string().regex(/^[A-Za-z0-9-]+$/), repository).optional(),
  commit_trailer: z
    .string()
    .regex(/^[A-Za-z0-9-]+: \S.*$/, "one line, `Key: value`")
    .optional(),
  index_line: z.boolean().optional(),
});
type File = z.infer<typeof file>;

const account = z.strictObject({ tell: text.optional() });
/** The command that tells the human: of their account on this machine, never of a project (CG-6A). */
export function tellCommand(): string | null {
  const content = read(join(configHome(), "runizer", "config.yaml"));
  return account.parse(parse(content ?? "") ?? {}).tell ?? null;
}

/** Settings that can be used, or all that prevents it. */
export type Settled = { readonly settings: SettingsRead } | { readonly problems: readonly Problem[] };

/** Reads the text of the settings; nothing is a project without the file (CG-20). */
export function settle(content: string | undefined): Settled {
  const document = parseDocument(content ?? "", { uniqueKeys: true, version: "1.2" });
  if (document.errors.length > 0)
    return { problems: document.errors.map((error) => ({ found: `${SETTINGS}: ${error.message}` })) };
  const given = file.safeParse(document.toJS() ?? {}, { reportInput: true });
  if (!given.success) return { problems: given.error.issues.map((one) => sentence(one, document.toJS())) };
  const { problems, project } = delivered(given.data);
  const test = (project?.test ?? []).flatMap(({ run, in: folder = ".", one, report, ...rest }) =>
    run && one && report ? [{ run, in: folder, one, report, ...rest }] : [],
  );
  if (test.length < (project?.test?.length ?? 0)) {
    problems.push({
      found: `${SETTINGS}: test: run, one and report go together; without any of them, an agent looks for them`,
      type_this: `repos: {main: {path: ., test: {run: <all the tests>, one: <one test, with {test}>, report: <its result file, JUnit XML>}}}`,
    });
    return { problems };
  }
  if (project?.prepare && test.length === 0)
    problems.push({
      found: `${SETTINGS}: prepare: it goes with test; without test, an agent looks for both`,
    });
  if (problems.length > 0) return { problems };
  const { allow = [], never = [] } = given.data.actions ?? {};
  return {
    settings: {
      harness: given.data.harness ?? null,
      profile: given.data.profile ?? "LOW",
      instruction: given.data.instruction ?? null,
      test,
      ...(project?.prepare ? { prepare: project.prepare } : {}),
      ...(given.data.limits?.off_limits?.length ? { off_limits: given.data.limits.off_limits } : {}),
      ...(allow.length + never.length > 0
        ? {
            actions: {
              allow: allow.map(({ run, ...one }) => ({ command: run, ...one })),
              never: never.map(({ run, target }) => (run === undefined ? { target } : { command: run })),
            },
          }
        : {}),
      ...(project?.exit === "push" ? { exit: "push" as const } : {}),
      commit_trailer: given.data.commit_trailer ?? null,
      ...(given.data.index_line ? { index_line: true as const } : {}),
      cost: given.data.limits?.cost ?? null,
      ...(given.data.tools?.length ? { tools: given.data.tools } : {}),
      models: given.data.models ?? {},
    },
  };
}

/** What the file asks for and this version does not do is refused, never ignored (CG-27). */
function delivered(read: File): { problems: Problem[]; project: z.infer<typeof repository> | undefined } {
  const repositories = Object.entries(read.repos ?? {});
  const [name, project] = repositories.find(([, one]) => one.path === ".") ?? [];
  const problems: Problem[] = [];
  if (repositories.length > 0 && !project)
    problems.push({
      found: `${SETTINGS}: repos: one repository, and only one, has the path \`.\`: the project`,
    });
  const asked: [string, unknown, unknown][] = [
    [`repos.${name}.exit`, project?.exit === "pull-request" ? project.exit : undefined, "none"],
    ...repositories
      .filter(([other]) => other !== name)
      .map(([other]): [string, unknown, unknown] => [`repos.${other}`, "a second repository", undefined]),
  ];
  for (const [key, value, usual] of asked)
    if (value !== undefined && value !== usual)
      problems.push({
        found: `${SETTINGS}: ${key}: ${JSON.stringify(value)} is not delivered yet`,
        type_this:
          usual === undefined ? `Remove ${key}` : `Remove ${key}, or give it ${JSON.stringify(usual)}`,
      });
  return { problems, project };
}

/** The key, what was found, what is allowed (CG-21, FM-10). */
function sentence(issue: z.core.$ZodIssue, given: unknown): Problem {
  const at = written(issue.path, given);
  const key = at.join(".");
  if (issue.code === "unrecognized_keys") {
    const known = keysAt(issue.path);
    return {
      found: `${SETTINGS}: ${issue.keys.map((one) => [...at, one].join(".")).join(", ")} is unknown`,
      type_this: `Allowed here: ${known.join(", ")}`,
    };
  }
  const value = issue.input === undefined ? "" : `, found ${JSON.stringify(issue.input).slice(0, 100)}`;
  return { found: `${SETTINGS}: ${key || "the file"}: ${issue.message}${value}` };
}

const some = z.record(z.string(), z.unknown());
/** One suite alone is read as a list: its number is not in the file. */
function written(path: readonly PropertyKey[], given: unknown): PropertyKey[] {
  let at = given;
  return path.filter((step) => {
    if (typeof step === "number" && !Array.isArray(at)) return false;
    at = Array.isArray(at) ? at[Number(step)] : some.safeParse(at).data?.[String(step)];
    return true;
  });
}

function keysAt(path: readonly PropertyKey[]): string[] {
  let at: unknown = file;
  for (const step of path) {
    at = inner(at);
    if (at instanceof z.ZodObject) at = at.shape[String(step)];
    else if (at instanceof z.ZodRecord) at = at.valueType;
    else if (at instanceof z.ZodArray) at = at.element;
  }
  at = inner(at);
  if (at instanceof z.ZodRecord && at.keyType instanceof z.ZodEnum) return at.keyType.options.map(String);
  return at instanceof z.ZodObject ? Object.keys(at.shape) : [];
}
const inner = (at: unknown): unknown =>
  at instanceof z.ZodOptional ? inner(at.unwrap()) : at instanceof z.ZodPipe ? inner(at.out) : at;
