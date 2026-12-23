// Plays many waves with chance: agents that fail, a human who answers, pauses, and the program killed anywhere. Then checks what must always hold.
//   node play.mjs [number of waves] [first seed]   |   node play.mjs seed <seed> [last lines]
import { start, read, evolve, decide, run, allowed, afterFix, MAX } from "./model.mjs";
const N = Number(process.argv[2] ?? 4000);
const chance = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
class Killed extends Error {}
export const MOST = 400;
// One wave in four: many kills. One in four: everything fails, and the human always says "go on".
const how = (i) => [{ bad: 0.1 }, { bad: 0.4 }, { bad: 0.3, kills: 0.15 }, { worst: true }][i % 4];
export function play(seed, { kills = 0.02, bad = 0.25, worst = false } = {}) {
	const rnd = chance(seed), one = (list) => list[Math.floor(rnd() * list.length)], fails = () => worst || rnd() < bad;
	const lines = [], disk = { procs: {}, commits: [], acted: {}, yes: {}, halfJoin: null }, seen = new Set(), wrong = [], stats = { launches: 0, kills: 0, answers: 0 };
	let s = start(), dead = 0; const by = {};
	const alone = rnd() < 0.3 ? { form: rnd() < 0.6 ? "light" : "full" } : null;
	const add = (l) => { const b = s; s = evolve(s, l); lines.push(l); for (const x of l.lines ?? [l]) mark(b, x); };
	const mark = (b, l) => { if (l.run && run(b, l.run) && run(s, l.run)) { const x = run(b, l.run), y = run(s, l.run); if (x.phase !== y.phase || x.state !== y.state) seen.add(`${x.state === "running" ? x.phase : x.state} > ${y.state === "running" ? y.phase : y.state}`); } };
	const maybe = () => { if (rnd() < kills) throw new Killed(); }; // between two instructions, anywhere
	const effect = (does, line) => { maybe(); does(); maybe(); add(line); maybe(); };
	const result = (m) => { // what an agent returns
		const r = m.run ? run(s, m.run) : null, x = rnd();
		if (worst && !r) return { ended: "answered", result: { verdict: "pass", runs: roadmap() } }; // the wave reaches its runs, where all fails
		if (m.activity === "diagnosis") return { ended: x < 0.05 ? "malformed" : "answered", result: { cause: r ? one(allowed(s, r).filter((c) => !worst || !["missing-access", "wrong-objective"].includes(c))) : one(["wrong-approach", "hard", "disagreement", "missing-access"]), step: 1 + Math.floor(rnd() * 5) } };
		if (m.activity === "verification") return { ended: "answered", result: { verdict: fails() ? one(["no", "no", "checks", ...(s.runs.some((y) => y.state === "done") ? ["earlier"] : [])]) : "yes" } };
		if (m.activity === "review-observation") return { ended: "answered", result: { verdict: fails() ? "earlier" : "pass" } };
		if (m.activity.startsWith("review-")) return { ended: "answered", result: { verdict: fails() ? "rework" : "pass", back: r ? one(["needs", "design", "planning"]) : m.activity === "review-roadmap" ? 5 : 1 + Math.floor(rnd() * 4), runs: roadmap() } };
		if (["task", "light-work"].includes(m.activity)) return x < 0.05 ? { ended: one(["handed-back", "malformed", "question"]) } : { ended: "answered", result: { check: !fails() } };
		if (["retrospective", "observation", "knowledge"].includes(m.activity)) return { ended: x < 0.05 && m.run ? "malformed" : "answered" };
		return x < 0.12 ? { ended: r ? one(["handed-back", "malformed", "question", ...(m.activity === "needs" ? ["protected"] : [])]) : one(["handed-back", "malformed"]) } : { ended: "answered", result: { tasks: 1 + Math.floor(rnd() * 3), action: rnd() < 0.2, already: m.activity === "needs" && rnd() < 0.05 } };
	};
	const roadmap = () => { const n = 1 + Math.floor(rnd() * 4); return Array.from({ length: n }, (_, i) => { const lane = rnd() < 0.5 ? "a" : null; return { id: `r${i + 1}`, form: rnd() < 0.3 ? "light" : "full", lane, after: i && !lane && rnd() < 0.6 ? [`r${1 + Math.floor(rnd() * i)}`] : [] }; }); };
	const holds = () => { // what must be true at every instant
		const writers = Object.values(disk.procs).filter((p) => ["task", "light-work"].includes(p.activity)).map((p) => run(s, p.run)?.copy ? p.run : "folder");
		if (new Set(writers).size !== writers.length) wrong.push("two agents write in the same folder");
		if (disk.halfJoin && writers.includes("folder")) wrong.push("an agent writes during a join");
		for (const [r, n] of Object.entries(disk.acted)) if (n > (disk.yes[r] ?? 0)) wrong.push(`action of ${r} done ${n} times for ${disk.yes[r] ?? 0} yes`);
		if (s.marks.length && disk.newWhilePaused) wrong.push("a launch started during a pause");
	};
	function recover() { // a new working process: what is alive is stopped, then each line without its end is settled
		s = read(lines); disk.procs = {};
		for (const id of Object.keys(s.moving)) add({ kind: "launch-ended", launch: id, ended: "lost" });
		if (s.joining) { const at = s.joining; disk.halfJoin = null; add({ kind: "joined", run: at, as: "put-back-stop" }); add({ kind: "state", run: at }); }
		for (const [r, a] of Object.entries(s.acts)) if (a === "started") add({ kind: "action-ended", run: r, ok: false });
		for (const c of disk.commits) { const [r, what] = c.split(" "); if (what === "run" && !run(s, r).committed) add({ kind: "committed", run: r, what }); if (what === "closing" && !s.closed) add({ kind: "committed", what }); }
	}
	function perform(a) {
		if (a.do === "record") return effect(() => {}, a.line);
		if (a.do === "launch") { const id = `L${s.launches + 1}`; maybe(); by[id] = a.run; add({ kind: "launch-started", launch: id, run: a.run, activity: a.activity, of: a.of }); maybe(); disk.procs[id] = a; by[id] = a.run; stats.launches++; if (s.marks.length) disk.newWhilePaused = true; return holds(); }
		if (a.do === "commit") return effect(() => disk.commits.push(`${a.run ?? "wave"} ${a.what}`), { kind: "committed", run: a.run, what: a.what });
		if (a.do === "act") { add({ kind: "action-started", run: a.run }); maybe(); disk.acted[a.run] = (disk.acted[a.run] ?? 0) + 1; holds(); maybe(); return add({ kind: "action-ended", run: a.run, ok: !(rnd() < 0.2) }); }
		if (a.do === "join") { if (s.joining) return; if (s.runs.some((x) => x.id !== a.run && x.state === "running" && !x.copy)) wrong.push("a join while another run has the folder"); add({ kind: "join-started", run: a.run }); disk.halfJoin = a.run; holds(); maybe(); const ok = !(rnd() < bad); disk.halfJoin = null; maybe(); return add({ kind: "joined", run: a.run, as: ok ? "joined" : "put-back" }); }
	}
	for (let turn = 0; turn < 3000 && s.launches < MOST; turn++) {
		try {
			if (!lines.length) add({ kind: "created", alone, parallel: rnd() < 0.5 ? 3 : 1 });
			if (dead) { recover(); dead = 0; }
			if (s.wave === "closed") break;
			for (const r of afterFix(s)) add({ kind: "state", run: r.id, to: "ready", restart: true, set: { waitsFix: false } });
			const acts = decide(s);
			if (acts.length) { const rs = acts.filter((a) => a.do === "record"); if (acts[0].do === "record") { effect(() => {}, rs.length > 1 ? { kind: "several", lines: rs.map((a) => a.line) } : rs[0].line); continue; } let whole = acts[0].do === "record"; for (const a of acts) { if (!whole && a !== acts[0] && a.do === "record") break; perform(a); if (a.do !== "launch" && a.do !== "record") break; } if (kills && rnd() < 0.01 && !s.marks.length && s.wave !== "closed") add({ kind: "paused", reason: "human" }); continue; }
			const ids = Object.keys(disk.procs);
			if (ids.length) { const id = one(ids), m = s.moving[id]; const e = result(m); delete disk.procs[id]; maybe(); add({ kind: "launch-ended", launch: id, ...e }); continue; }
			if (s.marks.length) { add({ kind: "resumed", reason: s.marks[0] }); disk.newWhilePaused = false; continue; }
			const q = Object.entries(s.questions)[0];
			if (q) { const answer = worst && q[1].options.includes("unblock") ? "unblock" : one(q[1].options); stats.answers++; if (answer === "yes") disk.yes[q[1].run] = (disk.yes[q[1].run] ?? 0) + 1; add({ kind: "question-closed", id: q[0], answer }); continue; }
			wrong.push(`nothing to do, and not finished: ${s.wave} ${s.runs.map((r) => `${r.id}:${r.state}/${r.phase}`).join(" ")}`); break;
		} catch (e) { if (!(e instanceof Killed)) throw new Error(`seed ${seed}: ${e.stack}`); dead = 1; stats.kills++; }
	}
	for (const x of s.runs) { const used = lines.flatMap((l) => l.lines ?? [l]).filter((l) => l.kind === "count" && l.run === x.id).length, got = lines.filter((l) => (l.kind === "launch-ended" && l.ended !== "lost" && by[l.launch] === x.id) || (l.kind === "joined" && l.run === x.id)).length; if (used > got) wrong.push(`a result counted twice: ${x.id}`); }
	const after = {}; for (const l of lines.flatMap((x) => x.lines ?? [x])) { if (l.kind === "count") after[l.run ?? "wave"] = true; else if (l.kind === "launch-ended") after[by[l.launch] ?? "wave"] = false; else if (l.kind === "joined") after[l.run] = false; else if (l.kind === "launch-started" && l.activity === "diagnosis" && after[l.run ?? "wave"]) wrong.push("a result used twice"); }
	if (s.runs.filter((x) => x.isFix).length > 1) wrong.push("two repair runs");
	if (disk.halfJoin) wrong.push("a join left half done");
	if (s.wave !== "closed" && !wrong.length) wrong.push(`never ends: ${s.launches} launches`);
	const twice = disk.commits.filter((c, i) => disk.commits.indexOf(c) !== i); if (twice.length) wrong.push(`done twice: ${twice}`);
	for (const r of s.runs) if (r.state === "done" && !disk.commits.includes(`${r.id} run`)) wrong.push(`${r.id} done without commit`);
	if (JSON.stringify(read(lines)) !== JSON.stringify(s)) wrong.push("the state read again is another one");
	return { wrong, seen, stats, lines, s };
}
if (process.argv[2] === 'seed') { const p = play(Number(process.argv[3]), how(process.argv[3])); for (const l of p.lines.slice(-Number(process.argv[4] ?? 40))) console.log(JSON.stringify(l).slice(0, 220)); console.log(p.wrong, JSON.stringify(p.s).slice(0, 1500)); process.exit(); }
const all = new Set(), errors = new Map(), sum = { launches: 0, kills: 0, answers: 0 }; let most = 0;
const from = Number(process.argv[3] ?? 1);
for (let i = from; i < from + N; i++) { const p = play(i, how(i)); p.seen.forEach((x) => all.add(x)); for (const k in sum) sum[k] += p.stats[k]; most = Math.max(most, p.stats.launches); for (const w of p.wrong) { const k = w.replace(/\d+/g, "#").slice(0, 90); errors.has(k) ? errors.get(k).n++ : errors.set(k, { n: 1, seed: i, w }); } }
console.log(`${N} waves, ${sum.launches} launches, ${sum.kills} kills, ${sum.answers} answers; the longest has ${most} launches`);
console.log([...all].sort().join("\n"));
console.log(errors.size ? [...errors.values()].map((e) => `WRONG ${e.n} times (seed ${e.seed}): ${e.w}`).join("\n") : "nothing wrong");
