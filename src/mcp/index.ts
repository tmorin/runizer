// The other door: the commands of the command line, as tools of MCP (S-92, CG-94). It adds no rule.
import { McpServer, type ServerContext } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import {
  answering,
  askedFor,
  type Began,
  begin,
  closing,
  neverTyped,
  pause,
  settle,
} from "../commands/index.ts";
import { type Given, Refusal, VERSION } from "../domain/index.ts";
import { awaitStop, failed, HELP, type Outcome, saidOf, status, told, toldAfter } from "../queries/index.ts";

/** Said before the text of `--help`: what differs with tools. A harness cuts what is longer than 4096 characters. */
const BY_TOOLS = `Runizer by tools. In its help for the command line, below, each \`runizer <name>\` is
the tool <name>. These differ:
- Nothing is left in the background. \`start\` and \`answer\` reply at once: tell the human what will be done,
  then call \`follow\`, which replies when the work stops. Do not poll \`status\` instead.
- If the reply says that the tests are not known, \`status\` names them once found: look once, minutes later.
- If \`follow\` is cut, the work goes on: call \`follow\` again, or \`status\` when the human asks.
- \`dashboard\` is no tool: type it in the folder if you have a shell, otherwise tell the human to.
- Call \`answer\` only with what the human said, a new limit of cost included.
`;

/** Serves until the harness closes the input. The work is never here: it goes on without this program. */
export function serve(place: string): void {
  // A harness may give it a terminal of its own.
  neverTyped();
  /** The work that was begun last: once over, it has freed the folder, and `follow` still tells its end. */
  let last: Pick<Began, "top" | "held"> | null = null;

  /** Begins, and replies with what will be done, without waiting for the work (CG-94). */
  async function taken(given: Given | Outcome) {
    if ("outcome" in given) return reply(given);
    const began = await begin(given);
    if (began.outcome !== "began") return reply(began);
    last = began;
    const lines = began.journal.read().lines.filter((one) => one.n > began.from);
    return text(
      [
        ...(began.goes_on === null ? [] : [began.goes_on]),
        ...lines.map(saidOf).filter((one) => one !== null),
        `In the folder ${began.top}. First tell the human what is above, in a few words; then call \`follow\`: it replies when the work stops.`,
      ].join("\n"),
    );
  }

  const server = () => {
    const mcp = new McpServer({ name: "runizer", version: VERSION }, { instructions: BY_TOOLS + HELP });
    const tool = <Input extends z.ZodRawShape>(
      name: string,
      description: string,
      input: Input,
      act: (given: z.output<z.ZodObject<Input>>, call: ServerContext) => Promise<Replied>,
    ) => {
      // Strict: a name written wrong is refused, not dropped, as `start` without its need goes on with a work.
      const inputSchema = z.strictObject(input);
      mcp.registerTool(name, { description, inputSchema }, async (given, call) => {
        try {
          return await act(given, call);
        } catch (error) {
          if (!(error instanceof Refusal)) throw error;
          return reply({ outcome: "refused", id: error.id, problems: error.problems });
        }
      });
    };
    tool(
      "start",
      "Starts a work from a need, or without one goes on with the work that is there. Replies at once.",
      {
        need: z.string().optional().describe("what the human needs, in their own words, whole"),
        run: z.boolean().optional().describe("one change, in one run, without a roadmap"),
        title: z.string().optional().describe("a short name for this work"),
        cost: z
          .number()
          .optional()
          .describe(
            "a limit of cost in dollars; without a need, the new one that the human gives to the work that is stopped",
          ),
      },
      async ({ need, ...options }) => {
        const read = askedFor(need, options);
        if ("wrong" in read) return text(read.wrong, true);
        return taken({ place, ...read, answer: null, close: null });
      },
    );
    tool(
      "follow",
      "Waits until the work stops: a question, a pause or the end. It only looks, and starts nothing.",
      {},
      async (_, { mcpReq }) => {
        const token = mcpReq._meta?.progressToken;
        let progress = 0;
        const sign = (message: string) => {
          if (token === undefined) return;
          progress += 1;
          const params = { progressToken: token, progress, message };
          // Nobody may be there any more to read it: the work does not depend on it.
          mcpReq.notify({ method: "notifications/progress", params }).catch(() => undefined);
        };
        const stop = await awaitStop(place, last, sign, () => mcpReq.signal.aborted);
        return typeof stop === "string" ? text(stop) : text(toldAfter(stop), failed(stop));
      },
    );
    tool(
      "answer",
      "Passes on the answer of the human to the open question; the work goes on. Replies at once.",
      {
        question: z.string().describe("its name, as shown: q-1"),
        option: z.string().describe("the one that the human chose"),
        words: z.string().optional().describe("what the human adds, in their own words"),
      },
      async ({ question, option, words }) =>
        taken(answering(place, { question, option, words: words?.trim() || null })),
    );
    tool("pause", "Stops the work at once; `start` goes on with it.", {}, async () =>
      reply(await pause(place)),
    );
    tool("close", "Closes the work: what is not finished is put aside in git.", {}, async () =>
      taken(await closing(place)),
    );
    tool("status", "Where the work is, and what to do. It changes nothing.", {}, async () =>
      text(status(place)),
    );
    // Refused here: the reply says what the human types (CG-94).
    for (const does of ["confirm", "remove"] as const)
      tool(
        does,
        `Says what the human types to ${does} an item of knowledge: only they may.`,
        { item: z.string().describe("its name in the index: domain/refund") },
        async ({ item }) => {
          const said = settle(place, does, item);
          return typeof said === "string" ? text(said) : reply(said);
        },
      );
    return mcp;
  };
  serveStdio(server);
}

type Replied = ReturnType<typeof text>;
const text = (said: string, isError = false) => ({
  content: [{ type: "text" as const, text: said }],
  isError,
});
const reply = (outcome: Outcome): Replied => text(told(outcome), failed(outcome));
