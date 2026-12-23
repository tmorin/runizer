// Trial, thrown away later: can a script follow a need to its proofs and find what is missing? No token.
// Second table. The first one asked every statement for a precise source: tried on real documents, it refused too much. Only what breaks the chain need -> proof is refused; the rest is shown to the reviewer.
// A statement: id, text, from; and when it applies: run (the part that holds it), replaces, script (a reason only the script writes), proof {test | command | reading, run, ok}, yes.
export const TYPES = { N: "demand", E: "fact", U: "cause", C: "criterion", X: "exclusion", O: "option", D: "choice", r: "run", FR: "functional requirement", NFR: "non-functional requirement", K: "check", T: "task", I: "action", F: "finding" };
const ASKED = ["N", "C", "FR", "NFR", "D", "K", "item", "test"]; // what may be the origin of something to deliver
const SCRIPT = ["missing", "left on the list", "made by the script"]; // each lifts one gap: given to no run; without proof; asked by nobody
const last = (id) => id.split("/").pop();
export const type = (id) => /^(file|item|test):/.test(id) ? id.split(":")[0] : /^([A-Z]+)\d/.test(last(id)) ? last(id).match(/^[A-Z]+/)[0] : "r";
const holder = (i) => i.run ?? (i.id.includes("/") ? i.id.slice(0, i.id.lastIndexOf("/")) : null);

// The chain is made from the last accepted result of each activity; a run given up, or the plan of a run that was split, is out.
export function chain(results, runs = {}) {
	const kept = new Map();
	for (const r of results) if (runs[r.run]?.state !== "given-up" && !(runs[r.run]?.parts && ["design", "planning"].includes(r.activity))) kept.set(`${r.run ?? ""}/${r.activity}`, r);
	return [...kept.values()].sort((a, b) => results.indexOf(a) - results.indexOf(b)).flatMap((r) => r.items).filter((i) => type(i.id) !== "r" || runs[i.id]?.state !== "given-up");
}
export function gaps(items, over, { alone = false, past = () => false } = {}) { // past: is it the full name of a statement of an earlier run?
	const out = [], at = new Map(items.map((i, n) => [i.id, n])), replaced = new Map(items.flatMap((i, n) => i.replaces ? [[i.replaces, { by: i.id, at: n }]] : []));
	const now = (id) => { let x = id; while (replaced.has(x)) x = replaced.get(x).by; return x; }; // what was written before a correction follows it
	const live = items.filter((i) => !replaced.has(i.id)), cites = (j) => (j.from ?? []).map(now);
	const say = (what, i, text) => out.push(`${what.padEnd(8)} ${i.id} (${TYPES[type(i.id)] ?? "?"}) ${text}`);
	const cited = (id, types, ok = () => true) => live.some((j) => j.id !== id && types.includes(type(j.id)) && cites(j).includes(id) && ok(j));
	for (const i of live) {
		const t = type(i.id), run = holder(i), done = (a) => over.has(run ? `${run}/${a}` : a), from = cites(i), own = items.find((x) => x.id === run);
		if (i.script && !SCRIPT.includes(i.script)) say("refused", i, `gives a reason that is not on the list: ${i.script}`);
		for (const c of i.from ?? []) {
			if (["file", "item", "test"].includes(type(c))) continue;
			if (!at.has(c)) { if (!past(c)) say("refused", i, `cites ${c}, which does not exist`); }
			else if (replaced.has(c) && replaced.get(c).at < at.get(i.id) && t !== "F") say("refused", i, `cites ${c}, already replaced by ${now(c)}`);
		}
		const freeRun = own && !cites(own).some((c) => type(c) === "C");
		if (t === "C" && !from.some((c) => ASKED.includes(type(c)))) say("refused", i, "was asked by nobody");
		if (["FR", "NFR", "K"].includes(t) && i.script !== "made by the script" && !from.some((c) => ASKED.includes(type(c)) || (c === run && freeRun))) say("refused", i, "was asked by nobody");
		if (t === "N" && over.has(alone ? "needs" : "objective") && !cited(i.id, alone || i.late ? ["X", "FR", "NFR", "K"] : ["C", "X"])) say("refused", i, "is answered by nothing");
		if (t === "C" && !alone && over.has("roadmap") && i.script !== "missing" && !cited(i.id, ["r"]) && !cited(i.id, ["C"])) say("refused", i, "is given to no run");
		if (t === "r" && over.has(`${i.id}/needs`)) for (const c of from.filter((c) => type(c) === "C")) if (!cited(c, ["FR", "NFR", "K"], (j) => (j.id.startsWith(`${i.id}/`) || holder(j) === i.id))) say("refused", i, `declares ${c}, and nothing in its needs serves it`);
		if (["FR", "NFR"].includes(t) && done("needs") && !cited(i.id, ["K"])) say("refused", i, "has no check");
		if (t === "K" && done("verification") && i.script !== "left on the list" && !(i.proof && (i.proof.reading || i.proof.ok))) say("refused", i, i.proof ? "has a proof that the script did not see pass" : "has no proof");
		if (t === "I" && !i.yes && !from.some((c) => type(c) === "I" && items[at.get(c)]?.yes)) say("waits", i, "has no yes");
		if (["U", "O", "D", "T"].includes(t) && !from.length && !i.script) say("shown", i, "says not what it comes from");
		if (["FR", "NFR", "K"].includes(t) && own && !freeRun) for (const c of from) if (type(c) === "C" && !cites(own).includes(c)) say("shown", i, `serves ${c}, which its run does not declare`);
		if (t === "E" && over.has("roadmap") && !cited(i.id, Object.keys(TYPES))) say("shown", i, "was used by nothing");
	}
	return out;
}
const walk = (items, id, next, line, depth = 0, seen = new Set()) => seen.has(id) ? [] : (seen.add(id), [`${"  ".repeat(depth)}${line(id)}`, ...next(id).flatMap((j) => walk(items, j, next, line, depth + 1, new Set(seen)))]);
const text = (items) => (id) => { const i = items.find((x) => x.id === id), p = i?.proof; return `${id} ${i?.text ?? ""}${p ? `   <- ${p.test ?? p.command ?? `read by ${p.reading}`}, seen at ${p.run}` : ""}`; };
export const down = (items, id) => walk(items, id, (x) => items.filter((j) => j.from?.includes(x) && ["C", "FR", "NFR", "K"].includes(type(j.id))).map((j) => j.id), text(items)); // from a statement to its proofs
export const up = (items, id) => walk(items, id, (x) => items.find((j) => j.id === x)?.from ?? [], text(items)); // from a statement to the need
const END = ["done", "given-up"];
export function state(items, c, runs, closing) { // the state of a criterion; runs: { r01: { state, saw: true | false | "reading" } }, in the order they ended
	if (closing) return closing;
	const all = items.filter((i) => type(i.id) === "r" && i.from?.includes(c)).map((i) => runs[i.id] ?? { state: "not-started" }).filter((r) => r.state !== "given-up"), is = (...s) => all.some((r) => s.includes(r.state));
	if (!all.length) return "no run";
	const seen = all.filter((r) => r.state === "done" && r.saw !== undefined).at(-1);
	if (seen?.saw === false) return "seen false";
	if (is("waiting", "blocked")) return "waiting";
	if (all.every((r) => r.state === "not-started")) return "not started";
	if (all.some((r) => !END.includes(r.state))) return "under way";
	return seen?.saw === true ? "seen true" : "checks passed";
}
export function part(items, run) { // what a run receives of the wave
	const own = items.find((i) => i.id === run), got = new Set(), add = (id) => { if (got.has(id)) return; got.add(id); for (const c of items.find((i) => i.id === id)?.from ?? []) add(c); };
	for (const c of own.from ?? []) add(c);
	for (const i of items) if (!i.id.includes("/") && ["D", "X"].includes(type(i.id))) add(i.id);
	return items.filter((i) => got.has(i.id));
}
export const unheld = (need, demands) => need.split(/(?<=[.;!?\n])\s+/).filter((s) => s.trim() && !demands.some((d) => d.quote && (s.includes(d.quote) || d.quote.includes(s.trim())))); // the sentences of the need that no demand quotes
