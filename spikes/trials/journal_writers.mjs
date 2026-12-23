// Trial, thrown away later: can commands write straight into the journal while the work goes on, without a folder of requests? No token.
// Six writers append lines at once, each may be killed at any time; one reader follows. Each write starts by a line end, so that a line cut by a crash spoils only itself.
import fs from "node:fs";
import os from "node:os";
import { spawn } from "node:child_process";
const [, me, role, file, id] = process.argv;
if (role === "write") {
	const fd = fs.openSync(file, "a");
	for (let n = 0; n < 3000; n++) {
		const line = Buffer.from(`\n${JSON.stringify({ id, n, text: "x".repeat((n * 37) % 3000) })}\n`);
		if (fs.writeSync(fd, line) !== line.length) throw new Error("short write");
		fs.writeSync(1, `${n}\n`);
	}
} else {
	const dir = fs.mkdtempSync(`${os.tmpdir()}/journal-`), f = `${dir}/journal.jsonl`;
	fs.writeFileSync(f, '{"cut by a cra');
	const said = {}, t0 = Date.now(), all = [];
	for (let i = 0; i < 6; i++) {
		const p = spawn(process.execPath, [me, "write", f, String(i)], { stdio: ["ignore", "pipe", "inherit"] });
		let out = ""; p.stdout.on("data", (d) => { out += d; });
		if (i > 2) setTimeout(() => p.kill("SIGKILL"), 60 + i * 15);
		all.push(new Promise((r) => p.on("close", () => { said[i] = out.split("\n").filter(Boolean).length; r(); })));
	}
	await Promise.all(all);
	const kept = {}; let bad = 0, disorder = 0;
	for (const l of fs.readFileSync(f, "utf8").split("\n").filter(Boolean)) {
		try { const { id, n } = JSON.parse(l); if (n !== (kept[id] ?? 0)) disorder++; kept[id] = n + 1; } catch { bad++; }
	}
	console.log("lines said written:", said, "\nlines kept:        ", kept, `\nunreadable: ${bad} (1 expected, the cut one); out of order: ${disorder}; ${Date.now() - t0} ms`);
	// how long before the work sees a line
	const g = `${dir}/g`; fs.writeFileSync(g, ""); const waits = [];
	for (let k = 0; k < 20; k++) { const seen = new Promise((r) => { const w = fs.watch(g, () => { w.close(); r(performance.now()); }); }); await new Promise((r) => setTimeout(r, 10)); const t = performance.now(); fs.appendFileSync(g, "\n{}\n"); waits.push(await seen - t); }
	console.log("seen after, at worst:", Math.max(...waits).toFixed(1), "ms"); fs.rmSync(dir, { recursive: true });
}
