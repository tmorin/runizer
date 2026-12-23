// Trial, thrown away later: is one table of the types of statement enough to find what is missing, and to follow a criterion to its test? No token.
// from: a statement cites one of these, or it comes from nothing. to: one of these cites it, or nothing answers it; judged once `after` is over.
// A statement holds: id, text, from; and, when it applies: run (the run or the part that holds it, when its name says another one), replaces, why (ruled out, missing, or out of the rule, with the reason), proof, yes.
export const MODEL = {
	N: { name: "demand", to: ["C", "X"], after: "objective", alone: ["FR", "NFR", "X"], afterAlone: "needs", light: ["K", "X"] },
	E: { name: "fact", unused: "roadmap" },
	U: { name: "cause", from: ["E"], to: ["O"], after: "solution" },
	C: { name: "criterion", from: ["N"], to: ["r"], after: "roadmap" },
	X: { name: "exclusion", from: ["N", "C", "r"] },
	O: { name: "option", from: ["U"] },
	D: { name: "choice", from: ["O"], inRun: ["K"] },
	r: { name: "run", from: ["C", "K"], eachBy: ["FR", "NFR"], lightBy: ["K"], after: "needs" },
	FR: { name: "functional requirement", from: ["C", "N", "r"], to: ["K"], after: "needs" }, // what it must do
	NFR: { name: "non-functional requirement", from: ["C", "N", "r", "item"], to: ["K"], after: "needs", measure: true }, // how well: with a value; may come from a rule of knowledge
	K: { name: "check", from: ["FR", "NFR"], light: ["C", "N", "r"], to: ["T"], after: "planning", proof: "verification" },
	T: { name: "task", from: ["K", "F"] },
	I: { name: "action", from: ["K", "r"], yes: true },
	F: { name: "finding", from: ["N", "E", "U", "C", "X", "O", "D", "r", "FR", "NFR", "K", "T", "I", "file"] },
	P: { name: "advice", from: ["r"], to: ["K", "X", "P"], after: "never" }, // the needs of a run say what they keep and leave out (RN, section 2)
};
const last = (id) => id.split("/").pop(), type = (id) => id.startsWith("file:") ? "file" : id.startsWith("item:") ? "item" : /^r\d/.test(last(id)) ? "r" : last(id).match(/^[A-Z]+/)[0];
const holder = (i) => i.run ?? (i.id.includes("/") ? i.id.split("/")[0] : null);
export function gaps(items, over, { alone = false, light = false } = {}) {
	const out = [], old = new Set(items.map((i) => i.replaces).filter(Boolean)), live = items.filter((i) => !old.has(i.id)), all = new Map(items.map((i) => [i.id, i]));
	const isLight = (run) => light || !!all.get(run)?.light;
	const say = (what, i, text) => out.push(`${what.padEnd(8)} ${i.id} (${MODEL[type(i.id)].name}) ${text}`);
	const cited = (id, types, run) => live.some((j) => j.from?.includes(id) && types.includes(type(j.id)) && (!run || holder(j) === run));
	for (const i of live) {
		const m = MODEL[type(i.id)], run = holder(i), done = (a) => over.has(run && type(i.id) !== "r" ? `${run}/${a}` : a);
		for (const c of i.from ?? []) if (!["file", "item"].includes(type(c)) && (!all.has(c) || old.has(c))) say("refused", i, `cites ${c}, which ${old.has(c) ? "was replaced" : "does not exist"}`);
		if (i.why) { say("shown", i, `is out of the chain: ${i.why}`); continue; }
		const from = run && m.inRun ? m.inRun : type(i.id) === "K" && isLight(run) ? m.light : m.from;
		if (from && !i.from?.some((c) => from.includes(type(c)))) say("refused", i, `comes from nothing: it should cite ${from.join(" or ")}`);
		const to = alone && m.alone ? (light ? m.light : m.alone) : m.to, after = alone && m.afterAlone ? m.afterAlone : m.after;
		if (to && done(after) && !cited(i.id, to)) say("refused", i, `is answered by nothing: it needs ${to.join(" or ")}`);
		if (m.eachBy && over.has(`${last(i.id)}/${m.after}`)) for (const c of i.from.filter((c) => type(c) === "C")) if (!cited(c, i.light ? m.lightBy : m.eachBy, last(i.id))) say("refused", i, `declares ${c}, and nothing in its needs serves it`);
		if (m.measure && !i.value) say("refused", i, "gives no value to reach");
		if (m.proof && done(m.proof) && !i.proof) say("refused", i, "has no proof");
		if (m.yes && !i.yes) say("waits", i, "has no yes, neither from the human nor from the settings");
		if (m.unused && done(m.unused) && !live.some((j) => j.from?.includes(i.id))) say("shown", i, "was used by nothing");
	}
	return out;
}
export function down(items, id, depth = 0) { // from a statement to its proofs
	const i = items.find((x) => x.id === id);
	return [`${"  ".repeat(depth)}${id} ${i.text}${i.proof ? `   <- ${i.proof}` : ""}`, ...items.filter((j) => j.from?.includes(id) && ["C", "FR", "NFR", "K", "T"].includes(type(j.id))).flatMap((j) => down(items, j.id, depth + 1))];
}
export function up(items, id, depth = 0) { // from a statement to the need
	const i = items.find((x) => x.id === id); return [`${"  ".repeat(depth)}${id} ${i.text}`, ...(i.from ?? []).flatMap((c) => up(items, c, depth + 1))];
}
