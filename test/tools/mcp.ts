// A client of MCP, just what the tests of `runizer mcp` need: one message a line, on its input and output.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { z } from "zod";
import { PROGRAM, type Project } from "./project.ts";

const message = z.looseObject({
  id: z.number().optional(),
  params: z.looseObject({ progressToken: z.unknown().optional(), message: z.string().optional() }).optional(),
  result: z
    .looseObject({
      instructions: z.string().optional(),
      tools: z.array(z.looseObject({ name: z.string() })).optional(),
      content: z.array(z.looseObject({ text: z.string() })).optional(),
    })
    .optional(),
});
type Result = NonNullable<z.infer<typeof message>["result"]>;

/** `in_terminal`: the harness gives one to the server, which reads then what it is sent, and its echo comes back. */
export async function client(project: Project, in_terminal = false) {
  const line = [process.execPath, PROGRAM, "mcp"];
  const [program = "", ...args] = in_terminal ? ["script", "-qec", line.join(" "), "/dev/null"] : line;
  const server = spawn(program, args, { cwd: project.top, env: project.env });
  project.after(() => server.kill("SIGKILL"));
  const replies = new Map<number, (result: Result) => void>();
  /** Each sign received. */
  const signs: { progressToken?: unknown; message?: string | undefined }[] = [];
  createInterface({ input: server.stdout }).on("line", (line) => {
    // Anything else than the protocol on this output fails here.
    const { id, params, result } = message.parse(JSON.parse(line));
    if (params) signs.push(params);
    if (id !== undefined && result) replies.get(id)?.(result);
  });
  let last = 0;
  const send = (said: object) => server.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", ...said })}\n`);
  const ask = (method: string, params: object) => {
    last += 1;
    const id = last;
    const reply = new Promise<Result>((resolve) => replies.set(id, resolve));
    send({ id, method, params });
    return { id, reply };
  };
  /** A call under way: its token is its name. */
  const begin = (name: string, args: object = {}) =>
    ask("tools/call", { name, arguments: args, _meta: { progressToken: `${name}-${last + 1}` } });
  const call = async (name: string, args?: object) =>
    (await begin(name, args).reply).content?.[0]?.text ?? "";
  const hello = { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } };
  const { instructions = "" } = await ask("initialize", hello).reply;
  send({ method: "notifications/initialized" });
  const cancel = (id: number) => send({ method: "notifications/cancelled", params: { requestId: id } });
  return { server, instructions, ask, begin, call, cancel, signs };
}
