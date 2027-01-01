// What a launch gives back, in two times: the outer form, the same for all, then that of its activity (FM-40).
import { z } from "zod";
import type { Tokens } from "./line.ts";
import type { Effort } from "./model.ts";

const statement = z.looseObject({
  type: z.string(),
  id: z.string(),
  text: z.string().min(1),
  from: z.array(z.string()).optional(),
});
const outer = z.strictObject({
  outcome: z.enum(["done", "handed-back", "pass", "rework"]),
  reason: z.string(),
  statements: z.array(statement),
  fields: z.looseObject({}),
  question: z.looseObject({}).nullable(),
});
export type Result = z.infer<typeof outer>;

/** The form given to the harness: one only, as another one makes it pay its cache again (spec-06, section 8). */
const { $schema: _refusedByHarnesses, ...form } = z.toJSONSchema(outer);
export const OUTER_FORM: object = form;

/** How a launch ended, whatever the harness says of itself (HA-20). */
export interface Launched {
  readonly ended: "answered" | "no-result" | "unavailable" | "stopped";
  /** What was returned, if anything: not checked yet. */
  readonly result: unknown;
  /** The words of the harness, when there is no answer, or its warnings. */
  readonly words: string;
  /** Tokens by model; a model or a kind that is not said is unknown (CG-72). */
  readonly tokens: Readonly<Record<string, Tokens>>;
  /** In dollars, as the harness gives it (CG-70); absent if it does not. */
  readonly cost_usd?: number;
  /** What the harness did not let the agent do. */
  readonly refused: readonly Refused[];
  /** All that came out, as it came. */
  readonly raw: string;
}
export interface Refused {
  readonly to: "write" | "run" | "other";
  readonly what: string;
}

/** What a launch is given. */
export interface LaunchOrder {
  readonly folder: string;
  readonly brief: string;
  /** Written in the environment of the launch, and so of all that it starts. */
  readonly mark: string;
  readonly model: string;
  readonly effort: Effort;
  /** Added by the settings to the short list (CG-18). */
  readonly tools: readonly string[];
  /** Stopped if it completes no step for this long; while a tool runs, for that long (CG-16). */
  readonly silent_ms: number;
  readonly tool_ms: number;
}

/** The outer form, or all that is wrong in it: the key, what was found, what is allowed (CG-13). */
export function readOuter(
  allowed: readonly Result["outcome"][],
  value: unknown,
): Result | { errors: string[] } {
  const read = outer.safeParse(value);
  if (!read.success) return { errors: read.error.issues.map(wrong) };
  if (!allowed.includes(read.data.outcome))
    return { errors: [`outcome: ${read.data.outcome}; allowed here: ${allowed.join(", ")}`] };
  return read.data;
}

/** An answer, and not the one awaited: handed back, or a question to the human. */
export interface Instead {
  readonly result: Result;
  readonly instead: string;
}

/** The outer form, whatever the activity (CG-13): what was awaited, something instead, or what is wrong. */
export function readAnswer(
  allowed: readonly Result["outcome"][],
  value: unknown,
): { readonly result: Result } | Instead | { errors: string[] } {
  const result = readOuter(allowed, value);
  if ("errors" in result) return result;
  if (result.outcome === "handed-back") {
    if (result.reason === "") return { errors: ["reason: empty; it says why the work is handed back"] };
    return { result, instead: `handed back: ${result.reason}` };
  }
  if (result.question)
    return { result, instead: `a question to the human: ${JSON.stringify(result.question)}` };
  return { result };
}

/** What is wrong in `fields`, in the same words for every activity. */
export const wrongFields = (error: z.ZodError | undefined): string[] =>
  error?.issues.map((one) => `${["fields", ...one.path].join(".")}: ${one.message}`) ?? [];

const wrong = (issue: z.core.$ZodIssue): string =>
  `${issue.path.join(".") || "the result"}: ${issue.message}`;
