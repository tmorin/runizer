// Trial, thrown away later: Runizer driven by an MCP server that only opens the door (S-92). No token.
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { spawn } from "node:child_process";
import fs from "node:fs";
import { z } from "zod";
const dir = process.env.TRIAL_DIR;
const say = (text, isError = false) => ({ content: [{ type: "text", text }], isError });
const s = new McpServer({ name: "runizer-trial", version: "0.0.0" });
s.registerTool("start", { description: "Start a run", inputSchema: z.object({ need: z.string() }) }, async ({ need }) => {
	const p = spawn(process.execPath, [new URL("detached.mjs", import.meta.url).pathname, "work", dir], { detached: true, stdio: "ignore" });
	p.unref();
	return say(`working apart, pid ${p.pid}: ${need}`);
});
s.registerTool("status", { description: "State", inputSchema: z.object({}) }, async () => say(fs.readFileSync(`${dir}/journal.txt`, "utf8").trim().split("\n").at(-1)));
s.registerTool("answer", { description: "Pass on an ordinary answer", inputSchema: z.object({ value: z.string(), kind: z.string() }) }, async ({ kind }) => ["undo", "protection", "limit"].includes(kind) ? say("refused: the human types this one", true) : say("noted"));
await s.connect(new StdioServerTransport());
