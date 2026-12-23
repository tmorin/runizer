// Plays the light run on a small project, four needs at once, one of them cut in the middle. Uses the login of Claude Code.   node play.mjs [case...]
import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os"; import { dirname, join } from "node:path";
const here = import.meta.dirname, FILES = {
	"package.json": '{\n  "name": "shop",\n  "type": "module",\n  "scripts": { "test": "node --test" }\n}\n',
	"README.md": "# Shop\n\nA small tool for invoices.\n\n    node bin/shop.js list           shows the invoices\n    node bin/shop.js total <id>     shows the total of one\n\nCommits: `fix: ...`, `feat: ...`.\n",
	"src/invoice.js": "export function total(invoice) {\n  let sum = 0;\n  for (const line of invoice.lines) sum += line.price * line.quantity;\n  return sum;\n}\n\nexport function isPaid(invoice) {\n  return invoice.payments.reduce((s, p) => s + p.amount, 0) >= total(invoice);\n}\n",
	"src/store.js": "import { readFileSync } from 'node:fs';\n\n// Prices are in euros, as numbers.\nexport function load(path = new URL('../data/invoices.json', import.meta.url)) {\n  return JSON.parse(readFileSync(path, 'utf8'));\n}\n",
	"src/list.js": "import { total } from './invoice.js';\n\nexport function list(invoices) {\n  return invoices.map((i) => `${i.id}  ${i.customer.padEnd(20)} ${total(i)}`).join('\\n');\n}\n",
	"bin/shop.js": "import { load } from '../src/store.js';\nimport { list } from '../src/list.js';\nimport { total } from '../src/invoice.js';\n\nconst [command, ...args] = process.argv.slice(2);\nconst invoices = load();\nif (command === 'list') console.log(list(invoices));\nelse if (command === 'total') console.log(total(invoices.find((i) => i.id === args[0])));\nelse { console.error('usage: shop list | total <id>'); process.exit(2); }\n",
	"data/invoices.json": JSON.stringify([{ id: "A1", customer: "Ada", lines: [{ price: 0.1, quantity: 3 }], payments: [{ amount: 0.3 }] }, { id: "A2", customer: "Grace, Ltd", lines: [{ price: 20, quantity: 2 }], payments: [] }], null, 2) + "\n",
	"test/invoice.test.js": "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { total, isPaid } from '../src/invoice.js';\n\ntest('the total adds the lines', () => {\n  assert.equal(total({ lines: [{ price: 20, quantity: 2 }, { price: 5, quantity: 1 }] }), 45);\n});\n\ntest('an empty invoice has a total of zero', () => {\n  assert.equal(total({ lines: [] }), 0);\n});\n\ntest('an invoice without payment is not paid', () => {\n  assert.equal(isPaid({ lines: [{ price: 1, quantity: 1 }], payments: [] }), false);\n});\n" };
const CASES = { bug: { need: "Invoice A1 is shown as 0.30000000000000004 and is never seen as paid, although the customer paid 0.30. Fix it." }, option: { need: "I want `shop list --unpaid` to show only the invoices not paid yet.", cut: true }, format: { need: "Let users export their invoices to a CSV file that our accountant's software will read." }, already: { need: "The total of an invoice whose list of lines is empty must be zero." } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function play(name) {
	const c = CASES[name], d = mkdtempSync(join(tmpdir(), `light-${name}-`)), t = Date.now(), sh = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", ...a], { cwd: d, encoding: "utf8" });
	for (const [p, x] of Object.entries(FILES)) { mkdirSync(dirname(join(d, p)), { recursive: true }); writeFileSync(join(d, p), x); }
	sh("init", "-q"); sh("add", "-A"); sh("commit", "-qm", "feat: first version");
	const go = (...a) => { const p = spawn("node", [join(here, "run.mjs"), d, ...a], { stdio: ["ignore", "pipe", "pipe"] }); let o = ""; p.stdout.on("data", (x) => (o += x)); p.stderr.on("data", (x) => (o += x)); return { p, end: new Promise((ok) => p.on("close", () => ok(o.trim()))) }; };
	let r = go(c.need), end;
	if (c.cut) { while (r.p.exitCode === null && sh("status", "--porcelain", "src", "bin", "test").stdout === "") await wait(100); r.p.kill("SIGKILL");
		for (const q of readdirSync("/proc").filter((x) => /^\d+$/.test(x))) try { if (readFileSync(`/proc/${q}/environ`, "utf8").includes(`RUNIZER_TRIAL_RUN=${d}`)) process.kill(Number(q), "SIGKILL"); } catch {} // the machine stops: all dies
		const begun = sh("status", "--porcelain").stdout.trim(); await wait(1500); appendFileSync(join(d, "README.md"), "\nWritten by the human during the stop.\n"); writeFileSync(join(d, "notes.txt"), "Notes of the human.\n"); console.log(`[${name}] cut with: ${begun.replace(/\n/g, ", ")}`); r = go(); }
	end = await r.end;
	const ls = readFileSync(join(d, ".runizer/local/journal.jsonl"), "utf8").trim().split("\n").map((x) => JSON.parse(x)), started = Object.fromEntries(ls.filter((l) => l.kind === "launch-started").map((l) => [l.launch, l]));
	console.log(`\n== ${name}: ${end}   (${Math.round((Date.now() - t) / 1000)} s, ${ls.length} lines)   ${d}`);
	for (const l of ls) if (l.kind === "launch-ended") console.log(`  ${l.launch} ${started[l.launch].activity.padEnd(17)} ${l.ended.padEnd(10)} ${l.requests ?? "-"} requests, ${Math.round((l.duration_ms ?? 0) / 1000)} s, tokens new ${(l.tokens?.input ?? 0) + (l.tokens?.cache_write ?? 0)} read ${l.tokens?.cache_read ?? 0} out ${l.tokens?.output ?? 0}${l.refused?.length ? `, refused: ${l.refused.join(" | ")}` : ""}${l.words ? ` ${l.words}` : ""}`); else if (["decided", "put-back", "foreign-change", "noted", "committed"].includes(l.kind)) console.log(`     ${l.kind} ${JSON.stringify({ ...l, n: undefined, at: undefined, kind: undefined, set: undefined }).slice(0, 330)}`);
	console.log(`  commit: ${sh("log", "-1", "--format=%s", "--name-only").stdout.trim().replace(/\n+/g, " | ")}\n  left: ${sh("status", "--porcelain").stdout.trim().replace(/\n/g, ", ")}\n  tests: ${spawnSync("node", ["--test", "--test-reporter=tap"], { cwd: d, encoding: "utf8" }).stdout.match(/^# (pass|fail) \d+/gm)?.join(" ")}`);
}
await Promise.all((process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CASES)).map((n) => play(n).catch((e) => console.log(n, e))));
