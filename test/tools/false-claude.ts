// Speaks as Claude Code 2.1.357 does, with answers prepared by the test: no model, no token (PR-18).
// FALSE_CLAUDE names a folder: `answers.json` holds what each launch does, in order; what each one received is
// written beside, `1.json`, `2.json`...
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const LEARNS_OF = ["say what the project should keep of this change", "put in order what the project knows"];

export interface Answer {
  /** The result returned; without it, the launch ends without one. */
  readonly result?: unknown;
  /** Files written in the folder of the launch; removed with `null`. */
  readonly files?: Readonly<Record<string, string | null>>;
  /** Those that the author of a change does not say. The others are named for it, by `Project`. */
  readonly unnamed?: readonly string[];
  /** A command that the agent runs. */
  readonly runs?: readonly string[];
  readonly refused?: readonly { tool_name: string; tool_input: Record<string, string> }[];
  /** The server refuses, with this number. */
  readonly status?: number;
  readonly words?: string;
  readonly errors?: string;
  /** It does not end once it has said all. */
  readonly stays?: boolean;
}

export const NOTHING_LEARNT = {
  outcome: "done",
  reason: "",
  statements: [],
  fields: { operations: [] },
  question: null,
};
export const learns = (result: unknown): boolean =>
  typeof (result as { fields?: { operations?: unknown } } | undefined)?.fields?.operations === "object";

if (process.argv.includes("--version")) console.log("2.1.357 (Claude Code)");
else if (import.meta.main) await launch(process.env["FALSE_CLAUDE"] ?? "");

/** The answer of a launch that a stop has cut is given again to the next one: the journal says how many have ended, but
 * for those that took no answer, which cost nothing. */
function ended(): number {
  const [work = ""] = readdirSync(".runizer/waves");
  const journal = readFileSync(join(".runizer/waves", work, "journal.jsonl"), "utf8");
  const taken = journal.split("\n").filter((one) => one.includes('"kind":"launch-ended"'));
  return taken.filter((one) => !/"cost_usd":0[,}]/.test(one)).length + 1;
}

async function launch(folder: string): Promise<void> {
  let brief = "";
  for await (const part of process.stdin.setEncoding("utf8")) brief += part;
  let number = 1;
  while (existsSync(join(folder, `${number}.json`))) number += 1;
  const { env } = process;
  const received = {
    args: process.argv.slice(2),
    brief,
    mark: env["RUNIZER_LAUNCH"],
    inside: env["CLAUDECODE"],
    cache: env["CLAUDE_CODE_PROMPT_CACHE_TTL"],
  };
  const answers: Answer[] = JSON.parse(readFileSync(join(folder, "answers.json"), "utf8"));
  const at = (env["FALSE_CLAUDE_AGAIN"] ? ended() : number) - 1;
  // A retrospective, or the knowledge of a closing, that nobody tells learns nothing: not counted, and costs nothing.
  const quiet =
    LEARNS_OF.some((one) => brief.startsWith(`# Your work: ${one}`)) && !learns(answers[at]?.result);
  if (!quiet) writeFileSync(join(folder, `${number}.json`), JSON.stringify(received));
  const answer: Answer = quiet
    ? { result: NOTHING_LEARNT }
    : (answers[at] ?? { words: `no answer was prepared for launch ${number}` });
  for (const [path, text] of Object.entries(answer.files ?? {})) {
    mkdirSync(dirname(path), { recursive: true });
    if (text === null) rmSync(path);
    else writeFileSync(path, text);
  }
  const [program, ...args] = answer.runs ?? [];
  if (program) execFileSync(program, args, { stdio: "ignore" });
  const say = (event: object) => console.log(JSON.stringify(event));
  say({
    type: "system",
    subtype: "init",
    cwd: process.cwd(),
    model: "claude-sonnet-5",
    permissionMode: "default",
  });
  if (answer.status)
    say({
      type: "assistant",
      message: { content: [{ type: "text", text: answer.words }] },
      error: "unknown",
    });
  if (answer.errors) console.error(answer.errors);
  say({
    type: "result",
    subtype: "success",
    is_error: answer.status !== undefined,
    api_error_status: answer.status ?? null,
    result: answer.words ?? JSON.stringify(answer.result),
    ...(answer.result === undefined ? {} : { structured_output: answer.result }),
    modelUsage: {
      "claude-sonnet-5": {
        ...{ inputTokens: 120, outputTokens: 340, cacheReadInputTokens: 800, cacheCreationInputTokens: 90 },
        costUSD: quiet ? 0 : 0.01,
      },
    },
    total_cost_usd: quiet ? 0 : 0.01,
    permission_denials: answer.refused ?? [],
  });
  process.exitCode = answer.status ? 1 : 0;
  if (answer.stays) setInterval(process.uptime, 120_000);
}
