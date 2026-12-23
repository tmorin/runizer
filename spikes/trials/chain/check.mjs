// Trial: the stories of the chain, with processes really cut. No harness here, no token.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
const me = new URL("./runizer.mjs", import.meta.url).pathname, base = fs.mkdtempSync(`${os.tmpdir()}/chain-`);
let bad = 0; const ok = (name, yes, more = "") => { if (!yes) bad++; console.log(`${yes ? "ok  " : "FAIL"} ${name} ${more}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const story = (n, extra = {}) => {
	const env = { ...process.env, RZ_DIR: `${base}/${n}`, RZ_STEP: "300", ...extra };
	const run = (...a) => { const r = spawnSync(process.execPath, [me, ...a], { env, encoding: "utf8", timeout: 20000 }); return { code: r.status, out: r.stdout.trim() }; };
	const J = () => fs.readFileSync(`${env.RZ_DIR}/journal.jsonl`, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
	return { env, run, J, st: () => JSON.parse(run("status").out) };
};
{ const s = story("question"); let r = s.run("start", "need");
	ok("start ends on the question", r.code === 0 && r.out.includes("question q1"));
	await wait(1200); ok("the rest went on alone", s.st().done.join() === "t1,t2,t3" && !s.st().working, JSON.stringify(s.st()));
	r = s.run("start"); ok("start again, question already announced: ends at once", r.code === 0 && r.out.includes("nothing can move"));
	r = s.run("answer", "q1", "yes"); ok("answer, no work moving: it launches it", r.out.startsWith("accepted"), r.out);
	r = s.run("start"); ok("start follows to the end", r.out.includes("over: reached"));
	ok("start again after the end: refused", s.run("start").code === 2); }
{ const s = story("cut"); const p = spawn(process.execPath, [me, "start", "need"], { env: s.env, detached: true, stdio: "ignore" });
	await wait(150); process.kill(-p.pid, "SIGKILL"); ok("start killed with its group: the work goes on", s.st().working);
	ok("a second need meanwhile: refused", s.run("start", "other").code === 2);
	await wait(600); const r = s.run("start"); ok("question opened with nobody there: start again says it at once", r.code === 0 && r.out.includes("question q1")); }
{ const s = story("crash"); spawn(process.execPath, [me, "start", "need"], { env: s.env, stdio: "ignore" }); await wait(150);
	const f = new Promise((r) => { const p = spawn(process.execPath, [me, "start"], { env: s.env, stdio: "ignore" }); p.on("close", r); });
	await wait(100); process.kill(Number(fs.readFileSync(`${s.env.RZ_DIR}/lock`, "utf8")), "SIGKILL");
	ok("the work is killed: start ends and says so", (await f) === 12);
	ok("start goes on from the journal", s.run("start").out.includes("question q1")); }
{ const s = story("pause"); const f = new Promise((r) => { const p = spawn(process.execPath, [me, "start", "need"], { env: s.env, stdio: ["ignore", "pipe", "inherit"] }); let o = ""; p.stdout.on("data", (d) => { o += d; }); p.on("close", () => r(o)); });
	await wait(120); s.run("pause"); const o = await f; ok("a question and a pause at the same moment: both are said, by one or two start", (o + (o.includes("paused") ? "" : s.run("start").out)).match(/question q1|paused/g)?.length === 2);
	s.run("resume"); ok("resume, then start goes on", s.run("start").code === 0 && s.st().done.length === 3); }
{ const s = story("quota", { RZ_QUOTA: "1" }); s.run("start", "need"); s.run("answer", "q1", "yes"); const r = s.run("start");
	const j = s.J(); ok("pause for the quota: start stays, to the end", r.out.includes("over: reached") && j.some((l) => l.why === "quota") && !j.some((l) => l.what === "pause")); }
{ let n = 0, two = 0; for (let i = 0; i < 15; i++) { const s = story(`late${i}`, { RZ_STEP: "60" }); s.run("start", "need"); await wait(105 + i * 3); s.run("answer", "q1", "yes"); const r = s.run("start"); if (r.out.includes("over: reached")) n++; if (new Set(s.J().filter((l) => l.k === "done").map((l) => l.task)).size !== s.J().filter((l) => l.k === "done").length) two++; }
	ok("an answer given just as the work ends is never lost", n === 15 && !two, `${n}/15, tasks done twice in ${two}`); }
console.log(bad ? `${bad} failed` : "all passed"); fs.rmSync(base, { recursive: true, force: true });
