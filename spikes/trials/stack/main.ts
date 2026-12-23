import { spawnSync } from "node:child_process";
import { Command } from "commander";
import { parse } from "yaml";
import { z } from "zod";
type State = { readonly kind: "done" } | { readonly kind: "failed"; readonly why: string };
const Settings = z.strictObject({ on: z.string() });
const show = (s: State): string => { switch (s.kind) { case "done": return "done"; case "failed": return s.why; } };
const program = new Command("runizer");
program.command("status").action(() => { console.log(show({ kind: "done" }), Settings.parse(parse("on: x")), process.version, spawnSync("git", ["--version"]).stdout.toString().trim()); });
program.command("mcp").action(async () => {
	const { McpServer } = await import("@modelcontextprotocol/server"); const { StdioServerTransport } = await import("@modelcontextprotocol/server/stdio");
	const s = new McpServer({ name: "r", version: "0" }); s.registerTool("status", { description: "s", inputSchema: z.object({}) }, async () => ({ content: [{ type: "text" as const, text: `ok ${process.version}` }] }));
	await s.connect(new StdioServerTransport());
});
await program.parseAsync();
