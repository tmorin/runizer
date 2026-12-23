#!/usr/bin/env node
// Trial, thrown away later: the whole chain of S-95. The work is a process apart, `start` follows it and ends when there is something to say. No agent, no token: a task is a wait.
//   runizer.mjs start NEED | start | answer QUESTION OPTION | pause | resume | status      (folder: RZ_DIR, length of a task: RZ_STEP ms)
// The wave: t1; question q1 opens; t2 and t3 do not depend on it; t4 does. With RZ_QUOTA, a pause for the quota comes after t2 and lifts by itself.
import { spawn } from "node:child_process";
import fs from "node:fs";
const dir = process.env.RZ_DIR, step = Number(process.env.RZ_STEP ?? 1000), J = `${dir}/journal.jsonl`, LOCK = `${dir}/lock`;
const [cmd, ...args] = process.argv.slice(2);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const add = (l) => { const f = fs.openSync(J, "a"); fs.writeSync(f, `\n${JSON.stringify({ t: Date.now(), pid: process.pid, ...l })}\n`); fs.fsyncSync(f); fs.closeSync(f); };
const lines = () => fs.existsSync(J) ? fs.readFileSync(J, "utf8").split("\n").flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }) : [];
const holder = () => { try { const p = Number(fs.readFileSync(LOCK, "utf8")); process.kill(p, 0); return p; } catch { return null; } };
function state() {
	const s = { need: null, done: [], q: {}, paused: null, over: false, asks: [], announced: [] };
	for (const l of lines()) {
		if (l.k === "need") s.need = l.need;
		if (l.k === "done") s.done.push(l.task);
		if (l.k === "question") s.q[l.q] = null;
		if (l.k === "answered") s.q[l.q] = l.option;
		if (l.k === "paused") { s.paused = l.why; s.pausedAt = l.t; }
		if (l.k === "resumed") s.paused = null;
		if (l.k === "over") s.over = true;
		if (l.k === "asked") s.asks.push(l);
		if (l.k === "outcome") s.asks = s.asks.filter((a) => a.id !== l.id);
		if (l.k === "announced") s.announced.push(l.what);
	}
	s.open = Object.keys(s.q).filter((q) => s.q[q] === null);
	return s;
}
const launch = () => spawn(process.execPath, [process.argv[1], "work"], { detached: true, stdio: "ignore" }).unref();

async function work() {
	try { fs.writeFileSync(LOCK, String(process.pid), { flag: "wx" }); } catch { if (holder()) return; fs.writeFileSync(LOCK, String(process.pid)); }
	for (;;) {
		let s = state();
		for (const a of s.asks) {
			if (a.what === "pause") add({ k: "paused", why: "human" });
			if (a.what === "resume") add({ k: "resumed" });
			if (a.what === "answer") add({ k: "answered", q: a.q, option: a.option });
			add({ k: "outcome", id: a.id });
		}
		s = state();
		if (s.paused === "quota") { await wait(step * 3); add({ k: "resumed" }); continue; }
		if (s.paused) break;
		const next = ["t1", "t2", "t3", "t4"].find((t) => !s.done.includes(t) && (t !== "t4" || s.q.q1));
		if (!next) { if (s.done.length === 4) add({ k: "over" }); break; }
		await wait(step); add({ k: "done", task: next });
		if (next === "t1") add({ k: "question", q: "q1" });
		if (next === "t2" && process.env.RZ_QUOTA) add({ k: "paused", why: "quota" });
	}
	fs.unlinkSync(LOCK);
	if (state().asks.length) launch(); // asked while this process was ending
}
async function ask(a) {
	const id = Math.random().toString(36).slice(2, 8); add({ k: "asked", id, to: holder(), ...a });
	const t = Date.now();
	while (state().asks.some((x) => x.id === id)) { if (!holder()) { launch(); await wait(100); } if (Date.now() - t > step + 4000) return "asked, not seen yet"; await wait(50); }
	return `accepted after ${Date.now() - t} ms`;
}
async function follow() {
	let said = 0, dead = 0;
	for (;;) {
		const s = state(), news = []; // everything never announced is said, together
		for (; said < s.done.length; said++) console.log(`${s.done[said]} done`);
		const say = (what, text) => { if (!s.announced.includes(what)) news.push({ what, text }); };
		if (s.over) say("over", "over: reached");
		for (const q of s.open) say(q, `question ${q}: keep the old address? yes / no. Then: answer ${q} yes, and start`);
		if (s.paused === "human") say(`pause ${s.pausedAt}`, "paused. Then: resume, and start");
		if (news.length) { for (const n of news) { add({ k: "announced", what: n.what }); console.log(n.text); } process.exit(0); } // a question or a pause is no failure for a harness
		dead = holder() ? 0 : dead + 1;
		if (dead > 10) { const why = s.paused ? ["paused. Then: resume, and start", 0] : s.open.length ? [`nothing can move without an answer: ${s.open}`, 0] : ["the work has stopped. Then: start", 12]; console.log(why[0]); process.exit(why[1]); }
		await wait(50);
	}
}
if (cmd === "work") await work();
else if (cmd === "start") {
	fs.mkdirSync(dir, { recursive: true });
	const s = state();
	if (args[0]) { if (holder() || (s.need && !s.over)) { console.log("refused: a wave is under way here"); process.exit(2); } add({ k: "need", need: args[0] }); }
	else if (!s.need || (s.over && s.announced.includes("over"))) { console.log("refused: nothing to go on with"); process.exit(2); }
	if (!holder() && !s.over) launch();
	await follow();
} else if (cmd === "status") { const s = state(); console.log(JSON.stringify({ working: !!holder(), done: s.done, open: s.open, paused: s.paused, over: s.over })); }
else console.log(await ask(cmd === "answer" ? { what: cmd, q: args[0], option: args[1] } : { what: cmd }));
