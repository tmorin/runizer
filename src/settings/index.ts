// `.runizer/settings.yaml`, written by the human only (spec-06, section 2).
import { parseDocument } from "yaml";
import { z } from "zod";
import { type Problem, type SettingsRead, SIZES } from "../domain/index.ts";

export const SETTINGS = ".runizer/settings.yaml";

const text = z.string().min(1);
const inRepository = text.refine((path) => !path.startsWith("/") && !path.split("/").includes(".."), {
  message: "a folder of the repository",
});
/** Without its mark, the command would run something else than what is asked (FM-12). */
const with_ = (mark: string) =>
  text
    .refine((command) => command.includes(mark), { message: `it must hold ${mark}` })
    .refine((command) => !command.includes(mark) || outOfQuotes(command, mark), {
      message: `${mark} must be out of any quote, and come after no backquote nor $(: Runizer adds the quotes`,
    });

/** Inside quotes or a command inside the command, what replaces the mark could be read by the shell. */
function outOfQuotes(command: string, mark: string): boolean {
  const parts = command.split(mark).slice(0, -1);
  return parts.every((_, index) => {
    const before = parts.slice(0, index + 1).join(mark);
    const left = before.replace(/\\.|'[^']*'|"(?:\\.|[^"\\])*"/g, "");
    return !/['"\\]/.test(left) && !/`|\$\(/.test(before);
  });
}

const suite = z.strictObject({
  run: text.optional(),
  in: inRepository.optional(),
  one: with_("{test}").optional(),
  report: inRepository.optional(),
});
const repository = z.strictObject({
  path: text,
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
const file = z.strictObject({
  form: z.literal(1).optional(),
  harness: text.optional(),
  profile: z.enum(["LOW", "HIGH"]).optional(),
  /** It goes in every brief. */
  instruction: text.max(5000).optional(),
  models: z.record(z.string(), z.partialRecord(z.enum(SIZES), model)).optional(),
  repos: z.record(z.string().regex(/^[A-Za-z0-9-]+$/), repository).optional(),
  commit_trailer: z
    .string()
    .regex(/^[A-Za-z0-9-]+: \S.*$/, "one line, `Key: value`")
    .optional(),
});
type File = z.infer<typeof file>;

/** Settings that can be used, or all that prevents it. */
export type Settled = { readonly settings: SettingsRead } | { readonly problems: readonly Problem[] };

/** Reads the text of the settings; nothing is a project without the file (CG-20). */
export function settle(content: string | undefined): Settled {
  const document = parseDocument(content ?? "", { uniqueKeys: true, version: "1.2" });
  if (document.errors.length > 0)
    return { problems: document.errors.map((error) => ({ found: `${SETTINGS}: ${error.message}` })) };
  const read = file.safeParse(document.toJS() ?? {}, { reportInput: true });
  if (!read.success) return { problems: read.error.issues.map((one) => sentence(one, document.toJS())) };
  const { problems, project } = delivered(read.data);
  const test = (project?.test ?? []).flatMap(({ run, in: folder = ".", one, report }) =>
    run && one && report ? [{ run, in: folder, one, report }] : [],
  );
  if (test.length === 0 || test.length < (project?.test?.length ?? 0)) {
    problems.push({
      found: "The test command is not in the settings; to find it is not delivered yet",
      type_this: `In ${SETTINGS}: repos: {main: {path: ., test: {run: <all the tests>, one: <one test, with {test}>, report: <its result file, JUnit XML>}}}`,
    });
    return { problems };
  }
  if (problems.length > 0) return { problems };
  return {
    settings: {
      harness: read.data.harness ?? null,
      profile: read.data.profile ?? "LOW",
      instruction: read.data.instruction ?? null,
      test,
      commit_trailer: read.data.commit_trailer ?? null,
      models: read.data.models ?? {},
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
