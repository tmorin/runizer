// All that Runizer knows of Claude Code (CG-17). Tried with 2.1.357, and the tools added with 2.1.358.
import { z } from "zod";
import {
  fromJsonOrNothing,
  type Harness,
  type Launched,
  type LaunchOrder,
  OUTER_FORM,
  type Problem,
  type Refused,
} from "../../domain/index.ts";
import { isSet, run } from "../../process/index.ts";

export const NAME = "claude-code";
const COMMAND = "claude";
/** Names that last: each stands for the latest model of its size. */
const MODELS = { small: "haiku", medium: "sonnet", large: "opus" };
/** Where a project tells it what to do. */
export const INSTRUCTIONS = "CLAUDE.md";
/** What steers the next launch: read at the top of the project, where each one is made (CG-24). */
export const SET_UP = { files: [".claude", ".mcp.json"], but: [".claude/worktrees"] };
/** The one that says "from inside me", and what goes with it (HA-14). No other is touched: the login may be there. */
const INSIDE_ME = ["CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_SSE_PORT", "CLAUDE_CODE_SESSION_ID"];
/** How long what was read stays cheap to read again. */
const CACHE = "CLAUDE_CODE_PROMPT_CACHE_TTL";

export async function find(folder: string): Promise<Harness | null> {
  const ended = await run(COMMAND, ["--version"], { folder });
  if (ended.missing || ended.exit !== 0) return null;
  return {
    name: NAME,
    version: ended.out.trim().split(" ")[0] ?? "",
    around: isSet("CLAUDECODE"),
    models: MODELS,
  };
}

/** Each starts agents, a skill too if it says so (AG-07). */
const LAUNCHERS = ["Agent", "Task", "Workflow", "Skill"];
/** Before the name of a server of tools, then `__` and the name of one of its tools. */
const SERVER = "mcp__";

export const wrongTools = (tools: readonly string[]): Problem[] =>
  tools.flatMap((one) => {
    if (LAUNCHERS.includes(one)) return [{ found: `tools: ${one} launches agents: no launch may (AG-07)` }];
    const [server = "", ...tool] = one.startsWith(SERVER) ? one.slice(SERVER.length).split("__") : [];
    return tool.length > 0
      ? [{ found: `tools: ${one}: a server is added whole`, type_this: `tools: [${SERVER}${server}]` }]
      : [];
  });

/** Six tools, taken away and never allowed (HA-11, HA-12), and those that the settings add. */
function toolsOf(added: readonly string[]): string[] {
  const own = added.filter((one) => !one.startsWith(SERVER));
  const servers = added.filter((one) => one.startsWith(SERVER));
  const only = servers.map((one) => ({ serverName: one.slice(SERVER.length) }));
  return [
    ...["--tools", ["Read", "Edit", "Write", "Bash", "Glob", "Grep", ...own].join(",")],
    // The other servers do not start, and one that the human refuses stays refused, which `--mcp-config` would not do.
    ...(only.length > 0
      ? ["--settings", JSON.stringify({ allowedMcpServers: only })]
      : ["--strict-mcp-config"]),
  ];
}

/** No command written as a skill. */
const ARGUMENTS = [
  "-p",
  ...["--output-format", "stream-json", "--verbose"],
  "--disable-slash-commands",
  ...["--json-schema", JSON.stringify(OUTER_FORM)],
];

/** The brief goes by the standard input (HA-10). */
export async function launch(order: LaunchOrder): Promise<Launched> {
  const { folder, brief, mark, model, effort, tools } = order;
  const ended = await run(COMMAND, [...ARGUMENTS, ...toolsOf(tools), "--model", model, "--effort", effort], {
    folder,
    input: brief,
    without: (name) => INSIDE_ME.includes(name),
    // An hour of cache costs more to write, and the steps of a wave last a few minutes (HA-14).
    plus: isSet(CACHE) ? {} : { [CACHE]: "5m" },
    mark,
    most_ms: order.silent_ms,
    step: steps(order),
  });
  const read = readEvents(ended.out, ended.err.trim());
  if (ended.missing)
    return { ...read, ended: "unavailable", words: `the command ${COMMAND} does not start`, raw: "" };
  return {
    ...read,
    ...(ended.stopped && read.ended !== "answered" ? { ended: "stopped" } : {}),
    raw: ended.out + ended.err,
  };
}

const moved = z.looseObject({
  type: z.enum(["assistant", "user"]),
  message: z.looseObject({
    content: z.array(
      z.looseObject({ type: z.string(), id: z.string().optional(), tool_use_id: z.string().optional() }),
    ),
  }),
});
/** A step is an answer of the model, or a tool that ends: no other event is one. How long the next one may take (CG-16). */
export function steps({ silent_ms, tool_ms }: Pick<LaunchOrder, "silent_ms" | "tool_ms">) {
  const running = new Set<string>();
  return (line: string): number | undefined => {
    const event = moved.safeParse(fromJsonOrNothing(line)).data;
    for (const block of event?.message.content ?? []) {
      if (block.type === "tool_use" && block.id) running.add(block.id);
      if (block.type === "tool_result" && block.tool_use_id) running.delete(block.tool_use_id);
    }
    return event && (running.size > 0 ? tool_ms : silent_ms);
  };
}

const count = z.int().nonnegative().optional();
/** An odd figure is an unknown one: it never hides the answer. */
const last = z.looseObject({
  type: z.literal("result"),
  is_error: z.boolean().optional(),
  api_error_status: z.number().nullish(),
  result: z.string().optional(),
  structured_output: z.unknown().optional(),
  total_cost_usd: z.number().nonnegative().optional().catch(undefined),
  modelUsage: z
    .record(
      z.string(),
      z.looseObject({
        inputTokens: count,
        outputTokens: count,
        cacheReadInputTokens: count,
        cacheCreationInputTokens: count,
      }),
    )
    .optional()
    .catch(undefined),
  permission_denials: z
    .array(
      z.looseObject({ tool_name: z.string(), tool_input: z.looseObject({}).optional().catch(undefined) }),
    )
    .optional()
    .catch(undefined),
});
/** An error of the message itself: the login, for instance, which has no number. */
const message = z.looseObject({ type: z.literal("assistant"), error: z.string().optional() });
const NOT_THE_SERVER = ["invalid_request", "max_output_tokens"];

/** Neither the exit code nor the word "success" proves anything: only a result does (HA-20). */
export function readEvents(out: string, err: string): Omit<Launched, "raw"> {
  // A line that is not an event says nothing: it is kept raw.
  const events = out.split("\n").map(fromJsonOrNothing);
  const end = events.map((one) => last.safeParse(one).data).findLast((one) => one !== undefined);
  const error = events.map((one) => message.safeParse(one).data).findLast((one) => one !== undefined)?.error;
  const result = end?.structured_output ?? null;
  const refusedByServer =
    end?.is_error === true && (end.api_error_status ? end.api_error_status !== 400 : error !== undefined);
  const unavailable = refusedByServer && !NOT_THE_SERVER.includes(error ?? "");
  return {
    ended: result !== null ? "answered" : unavailable ? "unavailable" : "no-result",
    result,
    // With a result, these are only its warnings: a folder that nobody trusted, for instance (HA-41).
    words: [result === null ? (end?.result ?? "") : "", err].filter((text) => text !== "").join("\n"),
    tokens: Object.fromEntries(
      Object.entries(end?.modelUsage ?? {}).map(([model, used]) => [
        model,
        {
          input: used.inputTokens ?? null,
          output: used.outputTokens ?? null,
          cache_read: used.cacheReadInputTokens ?? null,
          cache_write: used.cacheCreationInputTokens ?? null,
        },
      ]),
    ),
    ...(end?.total_cost_usd === undefined ? {} : { cost_usd: end.total_cost_usd }),
    refused: (end?.permission_denials ?? []).map(({ tool_name, tool_input }) => ({
      to: KIND_OF_TOOL[tool_name] ?? "other",
      what: `${tool_name} ${tool_input?.["command"] ?? tool_input?.["file_path"] ?? ""}`.trim(),
    })),
  };
}
const KIND_OF_TOOL: Record<string, Refused["to"]> = { Edit: "write", Write: "write", Bash: "run" };
