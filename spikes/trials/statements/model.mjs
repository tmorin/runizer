// Trial, thrown away later: is one table of the types of statement enough to find what is missing, and to follow a criterion to its test? No token.
// from: it must cite one of these, or it comes from nothing. to: one of these must cite it, or nothing answers it. A result is judged only once its activity, or the one that must answer, is over.
export const MODEL = {
	N: { name: "demand", by: "findings", from: null, to: ["C", "X"], answered: "objective" },
	E: { name: "fact", by: "findings", from: null },
	U: { name: "cause", by: "diagnosis", from: ["E"], to: ["O"], answered: "solution" },
	C: { name: "criterion", by: "objective", from: ["N"], to: ["r"], answered: "roadmap" },
	X: { name: "exclusion", by: "objective", from: ["N"] },
	O: { name: "option", by: "solution", from: ["U"] },
	D: { name: "choice", by: "solution", from: ["O", "K", "E"] },
	r: { name: "run", by: "roadmap", from: ["C"] },
	K: { name: "check", by: "needs", from: ["C", "N"], to: ["T"], answered: "planning", proven: true },
	T: { name: "task", by: "planning", from: ["K", "F"] },
	I: { name: "action", by: "planning", from: ["K", "r"], yes: true },
	F: { name: "finding", by: "review", from: ["K", "C", "D", "T"] },
};
const type = (id) => id.split("/").pop()[0];
export function gaps(items, over) {
	const all = new Map(items.map((i) => [i.id, i])), out = [];
	for (const i of items) {
		const m = MODEL[type(i.id)], cites = i.from ?? [];
		for (const c of cites) if (!all.has(c)) out.push(`refused   ${i.id} cites ${c}, which does not exist`);
		if (m.from && !cites.some((c) => m.from.includes(type(c))) && !i.why) out.push(`refused   ${i.id} (${m.name}) comes from nothing: it should cite ${m.from.join(" or ")}`);
		const run = i.id.includes("/") ? i.id.split("/")[0] : null;
		if (m.to && over.has(run && m.answered !== "roadmap" ? `${run}/${m.answered}` : m.answered) && !items.some((j) => j.from?.includes(i.id) && m.to.includes(type(j.id)))) out.push(`refused   ${i.id} (${m.name}) is answered by nothing: a ${m.to.map((t) => MODEL[t].name).join(" or ")} should cite it`);
		if (m.proven && over.has(`${run}/verification`) && !i.proof) out.push(`refused   ${i.id} has no proof`);
		if (m.yes && !i.yes) out.push(`waits     ${i.id} (action) has no yes from the human`);
		if (type(i.id) === "E" && over.has("roadmap") && !items.some((j) => j.from?.includes(i.id))) out.push(`shown     ${i.id} (fact) was used by nothing`);
	}
	return out;
}
export function down(items, id, depth = 0) { // from a statement to its proofs
	const i = items.find((x) => x.id === id), l = [`${"  ".repeat(depth)}${id} ${i.text}${i.proof ? `   <- ${i.proof}` : ""}`];
	for (const j of items) if (j.from?.includes(id) && "CrKT".includes(type(j.id))) l.push(...down(items, j.id, depth + 1));
	return l;
}
export function up(items, id, depth = 0) { // from a statement to the need
	const i = items.find((x) => x.id === id); return [`${"  ".repeat(depth)}${id} ${i.text}`, ...(i.from ?? []).flatMap((c) => up(items, c, depth + 1))];
}
