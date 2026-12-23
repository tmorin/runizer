// Trial, thrown away later: do the tables of states of a wave and of a run hold together, stops and parallel runs included (S-89)? No token.
// The three functions of dev-01: evolve(state, line), decide(state), and what the engine does is in play.mjs.
export const MAX = { LOW: { review: 2, task: 2, back: 1 }, MEDIUM: { review: 3, task: 3, back: 2 }, HIGH: { review: 3, task: 3, back: 2 } };
const END = ["done", "given-up", "split"], up = { LOW: "MEDIUM", MEDIUM: "HIGH", HIGH: "HIGH" };
const fresh = () => ({ review: 0, task: 0, back: 0, bad: 0, cut: 0 });
export const start = () => ({ wave: "none", step: 1, count: fresh(), marks: [], runs: [], moving: {}, launches: 0, last: {}, questions: {}, n: 0, fixUsed: false, acts: {}, joining: null, need: 0, used: [], seen: {} });
export const newRun = (id, more = {}) => ({ id, state: "not-started", phase: null, after: [], lane: null, form: "full", profile: "LOW", count: fresh(), tasks: 0, passed: 0, used: [], blocks: [], refusals: 0, part: false, action: null, retro: false, committed: false, copy: false, straight: false, proven: false, ...more });
export const run = (s, id) => s.runs.find((r) => r.id === id);

export const read = (lines) => lines.reduce((s, l) => evolve(s, l, true), start());
export function evolve(s0, l, own = false) {
	const s = own ? s0 : structuredClone(s0), r = l.run ? run(s, l.run) : null, key = l.run ?? "wave"; s.n++;
	switch (l.kind) {
		case "several": s.n--; return l.lines.reduce((x, y) => evolve(x, y, true), s); // one decision, one line
		case "created": s.wave = "analysing"; s.alone = !!l.alone; s.parallel = l.parallel; if (l.alone) { s.wave = "supervising"; s.runs = [newRun("r1", l.alone)]; } break;
		case "launch-started": s.moving[l.launch] = { run: l.run, activity: l.activity, of: l.of }; s.launches++; break;
		case "launch-ended": { const m = s.moving[l.launch]; delete s.moving[l.launch]; if (!["lost", "stopped"].includes(l.ended)) s.last[m.run ?? "wave"] = { activity: m.activity, of: m.of, ended: l.ended, ...l.result }; break; }
		case "count": delete s.last[key]; (r ?? s).count[l.what]++; break;
		case "state": {
			delete s.last[key];
			if (r) { const from = r.phase; if (l.to) r.state = l.to; if (l.phase !== undefined) r.phase = l.phase; Object.assign(r, structuredClone(l.set ?? {})); if (l.restart) r.count = { ...fresh(), back: r.phase === "verification" || from === "verification" ? 0 : r.count.back }; if (l.cause) r.used.push(l.cause); if (l.block) r.blocks.push(l.block); }
			else { if (l.to) s.wave = l.to; if (l.step) s.step = l.step; if (l.restart) s.count = fresh(); if (l.cause) s.used.push(l.cause); if (l.closing) s.closing = l.closing; }
			break; }
		case "roadmap": delete s.last[key]; if (l.set) for (const [id, v] of Object.entries(l.set)) Object.assign(run(s, id), structuredClone(v)); for (const x of l.add ?? []) x.first ? s.runs.unshift(newRun(x.id, x)) : s.runs.splice(l.at ?? s.runs.length, 0, newRun(x.id, x)); if (l.fix) s.fixUsed = true; break;
		case "question-opened": s.questions[l.id] = { run: l.run, options: l.options, why: l.why }; break;
		case "question-closed": { const q = s.questions[l.id]; delete s.questions[l.id]; s.last[q.run ?? "wave"] = { activity: "human", ended: "answered", why: q.why, answer: l.answer }; break; }
		case "paused": s.marks.push(l.reason); break;
		case "resumed": s.marks = s.marks.filter((m) => m !== l.reason); break;
		case "join-started": s.joining = l.run; break;
		case "joined": s.joining = null; s.last[l.run] = { activity: "join", ended: l.as }; break;
		case "action-started": s.acts[l.run] = "started"; break;
		case "action-ended": s.acts[l.run] = l.ok ? "done" : "failed"; r.action = l.ok ? "done" : "failed"; break;
		case "committed": if (r && l.what === "run") r.committed = true; if (l.what === "closing") s.closed = true; break;
		default: throw new Error(`line without a rule: ${l.kind}`);
	}
	return s;
}

const rec = (line) => ({ do: "record", line }), launch = (r, activity, of) => ({ do: "launch", run: r?.id, activity, of });
const to = (r, more) => [rec({ kind: "state", run: r?.id, ...more })];
const ask = (s, r, why, options) => rec({ kind: "question-opened", id: `q-${s.n}`, run: r?.id, why, options });
const block = (s, r, cause) => { const again = r.blocks.includes(cause); return [...to(r, { to: "blocked", block: cause }), ask(s, r, "blocked", again || cause === "wrong-objective" ? ["give-up", "close"] : ["unblock", "give-up", "close"])]; };
const busy = (s, id) => Object.values(s.moving).some((m) => (m.run ?? "wave") === id);
export const depsDone = (s, r) => r.after.every((d) => run(s, d)?.state === "done");
export const moves = (r) => r.state === "running";

// What to do now. Everything is computed again at each line: nothing is remembered outside the state.
export function decide(s) {
	if (s.wave === "closed" || s.wave === "none") return [];
	if (s.marks.length) return finishing(s); // paused: no new launch, but what has ended is taken into account
	if (s.wave === "analysing") return busy(s, "wave") || waits(s, null) ? [] : analysis(s);
	if (s.wave === "supervising") return supervise(s);
	return busy(s, "wave") ? [] : closing(s);
}
const waits = (s, id) => Object.values(s.questions).some((q) => (q.run ?? null) === id);
const finishing = (s) => { const all = s.wave === "analysing" ? (s.last.wave ? analysis(s) : []) : s.wave === "supervising" ? s.runs.filter((r) => s.last[r.id] && moves(r)).flatMap((r) => next(s, r)) : []; return all.filter((a) => a.do === "record"); };

function analysis(s) {
	const l = s.last.wave, m = MAX.LOW, names = ["findings", "cause", "objective", "solution", "roadmap"];
	if (!l) return [launch(null, s.count.review && s.redo ? names[s.redo - 1] : names[s.step - 1])];
	if (l.activity === "human") return l.answer === "close" ? to(null, { to: "closing", closing: "asked" }) : to(null, { step: Math.min(s.step, 4), restart: true });
	if (l.ended === "malformed") return s.count.bad ? diagnose() : [rec({ kind: "count", what: "bad" })];
	if (l.activity === "diagnosis") { if (["missing-access", "wrong-objective"].includes(l.cause) || s.used.includes(l.cause)) return [...to(null, {}), ask(s, null, "blocked", ["correct", "close"])]; return to(null, { step: l.step ?? s.step, restart: true, cause: l.cause }); }
	if (l.activity === "review-request") return l.verdict === "pass" ? [...to(null, {}), ask(s, null, "question", ["correct", "close"])] : round();
	if (l.activity.startsWith("review-")) return l.verdict === "rework" ? round(l.back) : l.activity === "review-analysis" ? to(null, { step: 5, restart: true }) : [rec({ kind: "roadmap", add: l.runs }), rec({ kind: "state", to: "supervising" })];
	if (l.ended === "handed-back") return s.step === 5 ? diagnose() : [launch(null, "review-request")];
	if (s.step < 4) return to(null, { step: s.step + 1 });
	return [launch(null, s.step === 4 ? "review-analysis" : "review-roadmap")];
	function round(back) { return s.count.review + 1 >= m.review ? diagnose() : [rec({ kind: "count", what: "review" }), rec({ kind: "state", step: back ?? s.step })]; }
	function diagnose() { return [launch(null, "diagnosis")]; }
}

function supervise(s) {
	if (s.runs.every((r) => END.includes(r.state))) return Object.keys(s.moving).length ? [] : to(null, { to: s.alone && !s.runs.some((r) => r.part) ? "closed" : "closing", closing: "normal" });
	const out = [];
	for (const r of s.runs) if (!END.includes(r.state) && r.state !== "running" && s.last[r.id]) return resume(s, r); // an answer
	for (const r of s.runs) if (r.state === "not-started" && r.after.some((d) => run(s, d)?.state === "given-up")) return to(r, { to: "given-up" });
	const active = s.runs.filter(moves);
	for (const r of active) if (!busy(s, r.id)) out.push(...next(s, r));
	if (active.length) return out;
	const ready = s.runs.filter((r) => (r.state === "not-started" || r.state === "ready") && depsDone(s, r));
	const first = ready[0]; if (!first) return out;
	const lane = s.parallel > 1 && first.lane && first.state === "not-started" ? ready.filter((r) => r.lane === first.lane && r.state === "not-started").slice(0, s.parallel) : [first];
	return lane.flatMap((r) => to(r, { to: "running", phase: r.phase ?? "needs", set: { copy: lane.length > 1 } }));
}
function resume(s, r) {
	const l = s.last[r.id];
	if (l.answer === "close") return to(null, { to: "closing", closing: "asked" }).concat(to(r, { to: "given-up" }), s.runs.filter((x) => x.id !== r.id && !END.includes(x.state)).flatMap((x) => to(x, { to: "given-up" })));
	if (l.answer === "give-up" || (l.why === "action" && l.answer === "no")) return to(r, { to: "given-up" });
	if (l.why === "action") return to(r, { to: "ready", set: { action: "yes" } });
	return to(r, { to: "ready", restart: true });
}

function next(s, r) {
	const l = s.last[r.id], m = MAX[r.profile], diagnose = () => [launch(r, "diagnosis", r.phase)];
	const go = (phase, more = {}) => to(r, { phase, ...more });
	const round = (back) => r.count.review + 1 >= m.review ? diagnose() : [rec({ kind: "count", run: r.id, what: "review" }), rec({ kind: "state", run: r.id, phase: back ?? r.phase })];
	if (l?.activity === "diagnosis" && l.ended !== "malformed") return remedy(s, r, l);
	if (l?.ended === "malformed") return l.activity === "diagnosis" && r.count.bad ? block(s, r, "missing-access") : r.count.bad ? (r.phase === "retrospective" ? go("closing", { set: { retro: true } }) : diagnose()) : [rec({ kind: "count", run: r.id, what: "bad" })];
	if (l?.activity === "review-request") return request(s, r, l);
	if (l?.ended === "question") return [launch(r, "review-request", { kind: "question" })];
	switch (r.phase) {
		case "needs": if (!l) return [launch(r, "needs")]; if (l.ended === "handed-back") return diagnose(); if (l.ended === "protected") return block(s, r, "no-answer-left"); return l.already ? go("verification", { set: { straight: true, tasks: 0 } }) : r.form === "light" ? go("code", { set: { tasks: 1, passed: 0 } }) : go(r.count.check ? "planning" : "design");
		case "design": if (!l) return [launch(r, "design")]; return l.ended === "handed-back" ? diagnose() : go("planning");
		case "planning": if (!l) return [launch(r, "planning")]; if (l.ended === "handed-back") return diagnose(); if (l.activity === "planning") return [launch(r, "review-plan", { tasks: l.tasks, action: l.action })];
			return l.verdict === "rework" ? round(l.back) : go("code", { set: { tasks: l.of.tasks, passed: 0, straight: false, action: r.action ?? (l.of.action ? "none" : null) } });
		case "code": if (!l) return r.passed >= r.tasks ? go("verification") : [launch(r, r.form === "light" ? "light-work" : "task")];
			if (l.ended === "handed-back") return r.form === "light" ? go("design", { set: { form: "full" }, restart: true }) : diagnose();
			return l.check ? to(r, { set: { passed: r.passed + 1, count: { ...r.count, task: 0 } } }) : r.count.task + 1 >= m.task ? diagnose() : [rec({ kind: "count", run: r.id, what: "task" })];
		case "verification": return verify(s, r, l, m, go, diagnose);
		case "retrospective": return l ? go("closing", { set: { retro: true } }) : [launch(r, "retrospective")];
		case "closing": return r.committed ? to(r, { to: "done" }) : [{ do: "commit", run: r.id, what: "run" }];
	}
}
function verify(s, r, l, m, go, diagnose) {
	if (l?.activity === "join" && l.ended === "put-back") return r.count.back >= m.back ? diagnose() : [rec({ kind: "count", run: r.id, what: "back" }), rec({ kind: "state", run: r.id, phase: "code", set: { tasks: r.tasks + 1, proven: false } })]; // "make it fit"
	if (!l && !r.proven) return [launch(r, "verification")];
	if (l?.activity === "verification") {
		if (l.verdict === "yes") return to(r, { set: { proven: true } });
		if (l.verdict === "earlier") return diagnose();
		if (l.verdict === "checks" && (r.form === "light" || r.straight)) return go("needs", { set: { form: "full", straight: false }, restart: true });
		if (r.straight) return go("design", { set: { straight: false } });
		return r.count.back >= m.back ? diagnose() : [rec({ kind: "count", run: r.id, what: "back" }), rec({ kind: "state", run: r.id, phase: "code", set: { passed: Math.max(0, r.tasks - 1) } })];
	}
	if (r.copy) return s.joining || s.runs.some((x) => x.id !== r.id && moves(x) && !x.copy) ? [] : // the run that joined keeps the folder until its commit (EN-21)
		 l?.ended === "joined" ? to(r, { set: { copy: false } }) : [{ do: "join", run: r.id }];
	if (r.action === "none" || r.action === "failed") return [...to(r, { to: "waiting" }), ask(s, r, "action", ["yes", "no"])];
	if (r.action === "yes") return s.acts[r.id] === "started" ? [] : [{ do: "act", run: r.id }];
	return go(r.retro ? "closing" : "retrospective");
}
function request(s, r, l) {
	const k = l.of.kind;
	if (k === "question") return l.verdict === "pass" ? [...to(r, { to: "waiting" }), ask(s, r, "question", ["go-on"])] : r.count.review + 1 >= MAX[r.profile].review ? [launch(r, "diagnosis", r.phase)] : [rec({ kind: "count", run: r.id, what: "review" })];
	if (l.verdict !== "pass") return r.refusals ? block(s, r, "no-answer-left") : to(r, { set: { refusals: 1 } }).concat(launch(r, "diagnosis", r.phase));
	if (k === "too-big") { const at = s.runs.indexOf(r), a = `${r.id}a`, b = `${r.id}b`; const set = { [r.id]: { state: "split" } }; for (const x of s.runs) if (x.after.includes(r.id)) set[x.id] = { after: x.after.map((d) => d === r.id ? b : d) };
		return [rec({ kind: "roadmap", run: r.id, set, at: at + 1, add: [{ id: a, after: r.after, part: true, phase: "design" }, { id: b, after: [a], part: true, phase: "design" }] })]; }
	if (k === "wrong-scope") return to(r, { phase: "needs", restart: true, cause: k });
	return [rec({ kind: "roadmap", run: r.id, fix: true, add: [{ id: "fix", first: true, isFix: true }] }), rec({ kind: "state", run: r.id, to: "waiting", cause: k, set: { waitsFix: true } })];
}
export const LATE = ["verification", "retrospective", "closing"];
export const allowed = (s, r) => ["wrong-scope", "wrong-approach", "wrong-check", "disagreement", "missing-intention", "missing-access", "wrong-objective", ...(r.part || LATE.includes(r.phase) ? [] : ["too-big"]), ...(r.profile === "HIGH" ? [] : ["hard"]), ...(s.runs.some((x) => x.state === "done") && !r.isFix ? ["earlier-run-wrong"] : [])];
function remedy(s, r, l) {
	const c = l.cause;
	if (["missing-access", "wrong-objective"].includes(c)) return block(s, r, c);
	if (r.used.includes(c)) return block(s, r, "same-cause-twice");
	if (["too-big", "wrong-scope"].includes(c)) return [launch(r, "review-request", { kind: c })];
	if (c === "earlier-run-wrong") return s.fixUsed ? block(s, r, "no-answer-left") : [launch(r, "review-request", { kind: c })];
	const on = { restart: true, cause: c };
	if (c === "wrong-approach") return to(r, { phase: "design", ...on, set: { form: "full" } });
	if (c === "wrong-check") return to(r, { phase: "needs", ...on, set: { form: "full" } });
	if (c === "hard") return to(r, { ...on, set: { profile: up[r.profile] } });
	return to(r, on); // disagreement, missing-intention: goes on where it stopped
}
// A run that waited for the repair run goes on when it has ended, whatever its end (WV-66).
export const afterFix = (s) => s.runs.filter((r) => r.waitsFix && r.state === "waiting" && END.includes(run(s, "fix")?.state) && (run(s, "fix").state !== "split" || s.runs.filter((x) => x.id.startsWith("fix") && x.id !== "fix").every((x) => END.includes(x.state))));
function closing(s) {
	const l = s.last.wave;
	if (s.closed) return to(null, { to: "closed" });
	if (s.closing === "limit") return [{ do: "commit", what: "closing" }];
	const order = ["observation", "review-observation", "knowledge", "review-knowledge"], at = l ? order.indexOf(l.activity) : -1;
	if (l?.activity === "review-observation" && l.verdict === "earlier" && !s.fixUsed && s.closing === "normal") return [rec({ kind: "roadmap", fix: true, add: [{ id: "fix", first: true, isFix: true }] }), rec({ kind: "state", to: "supervising" })];
	return at + 1 < order.length ? [launch(null, order[at + 1])] : [{ do: "commit", what: "closing" }];
}
