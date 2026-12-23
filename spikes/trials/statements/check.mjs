import { chain, down, gaps, part, state, unheld, up } from "./model.mjs";
const need = "Users must export their invoices. It must stay quick with many invoices. We would also like PDF.";
const seen = (test, run) => ({ test, run, ok: true });
const good = [
	{ id: "N1", text: "users export their invoices", quote: "export their invoices" }, { id: "N2", text: "it stays quick", quote: "stay quick with many invoices" }, { id: "N3", text: "also in PDF", quote: "also like PDF" },
	{ id: "E1", text: "the list of invoices has no export" }, { id: "E2", text: "a customer has 12 000 invoices" }, { id: "U1", text: "the service gives invoices one by one only", from: ["E1"] },
	{ id: "C1", text: "a user gets a CSV of their invoices", from: ["N1"] }, { id: "C2", text: "10 000 invoices in less than 5 s", from: ["N2", "E2"] }, { id: "X1", text: "PDF is another need", from: ["N3"] },
	{ id: "O1", text: "do nothing", from: ["U1"] }, { id: "O2", text: "a list in the service, then a CSV", from: ["U1"] }, { id: "D1", text: "O2, the simplest that can be tested", from: ["O2", "E2"] },
	{ id: "r01", text: "a list in the service", from: ["C2"] }, { id: "r02", text: "the CSV", from: ["C1", "C2"] },
	{ id: "r01/NFR1", text: "a page of the list in less than 200 ms", from: ["C2"] }, { id: "r01/K1", text: "a page of 500, timed", from: ["r01/NFR1"], proof: seen("list.test.ts > pages", "r01") }, { id: "r01/T1", text: "write the list", from: ["r01/K1"] },
	{ id: "r02/FR1", text: "the CSV has the seven columns of an invoice", from: ["C1", "D1"] }, { id: "r02/NFR1", text: "each export is written in the audit log", from: ["item:operational/audit"] },
	{ id: "r02/K1", text: "the columns of a French and of an American invoice", from: ["r02/FR1"], proof: seen("export.test.ts > seven columns", "r02") }, { id: "r02/K2", text: "10 000 lines, timed", from: ["C2"], proof: seen("export.perf.ts > 10 000 lines", "r02") }, { id: "r02/K3", text: "one line in the log", from: ["r02/NFR1"], proof: { reading: "V", run: "r02" } },
	{ id: "r02/D1", text: "write as a stream", from: ["r02/K2"] }, { id: "r02/T1", text: "write the CSV", from: ["r02/D1", "r02/K1"] },
];
const over = new Set(["objective", "roadmap", ...["r01", "r02"].flatMap((r) => [`${r}/needs`, `${r}/planning`, `${r}/verification`])]);
let bad = 0, n = [0, 0, 0]; const ok = (kind, name, y, more = "") => { n[kind]++; if (!y) bad++; console.log(`${y ? "ok  " : "FAIL"} ${["", "legitimate: ", "over time: "][kind]}${name} ${more}`); };
const get = (l, id) => l.find((i) => i.id === id), edit = (f) => { const l = structuredClone(good); return f(l) ?? l; }, refused = (g) => g.filter((x) => x.startsWith("refused"));
ok(1, "the whole example", gaps(good, over).length === 0, gaps(good, over).join("; "));
const wrong = [
	["a demand forgotten by the objective", (l) => l.filter((i) => i.id !== "X1"), /N3 .*answered by nothing/],
	["a criterion given to no run", (l) => { get(l, "r02").from = ["C2"]; get(l, "r02/FR1").from = ["D1"]; }, /C1 .*given to no run/],
	["a criterion promised by a run and served by nothing", (l) => { get(l, "r01/NFR1").from = ["D1"]; }, /r01 .*declares C2/],
	["a requirement without a check", (l) => { get(l, "r02/K1").from = ["C2"]; }, /FR1 .*has no check/],
	["a requirement nobody asked for", (l) => { l.push({ id: "r02/FR9", text: "in blue" }); }, /FR9 .*asked by nobody/],
	["the same, citing its own run", (l) => { l.push({ id: "r02/FR9", text: "in blue", from: ["r02"] }); }, /FR9 .*asked by nobody/],
	["a check nobody asked for", (l) => { l.push({ id: "r02/K9", text: "in blue", proof: seen("x", "r02") }); }, /K9 .*asked by nobody/],
	["a check without proof", (l) => { delete get(l, "r02/K1").proof; }, /K1 .*has no proof/],
	["a proof written by an agent, not seen by the script", (l) => { get(l, "r02/K1").proof = { test: "it works", run: "r02" }; }, /K1 .*did not see pass/],
	["a link to nothing", (l) => { get(l, "C1").from = ["N9"]; }, /cites N9/],
	["a reason invented to escape the rules", (l) => { l.push({ id: "r02/K9", text: "blue", script: "obvious" }); }, /not on the list/],
	["a citation, written later, of a check already replaced", (l) => { l.push({ id: "r02/K9", replaces: "r02/K1", text: "eight columns", from: ["r02/FR1"], proof: seen("x", "r02") }, { id: "r02/T2", text: "again", from: ["r02/K1"] }); }, /T2 .*already replaced by r02\/K9/],
	["an action without a yes", (l) => { l.push({ id: "r02/I1", text: "delete the old table", from: ["r02/K1"] }); }, /waits .*I1/],
	["a fact nobody used", (l) => { l.push({ id: "E3", text: "the logo is green" }); }, /shown .*E3/],
	["a requirement for a criterion its run did not promise", (l) => { l.push({ id: "r01/FR7", text: "f", from: ["C1"] }, { id: "r01/K7", text: "k", from: ["r01/FR7"], proof: seen("x", "r01") }); }, /shown .*FR7 .*does not declare/],
];
for (const [name, f, want] of wrong) { const g = gaps(edit(f), over); ok(0, name, g.some((x) => want.test(x)), g.join("; ")); }
const more = (...x) => new Set([...over, ...x]);
const right = [
	["a run without criterion cites its own expected result", (l) => { l.push({ id: "r03", text: "tools for the tests" }, { id: "r03/K1", text: "k", from: ["r03"], proof: seen("x", "r03") }); }, more("r03/needs", "r03/verification")],
	["a task that cites only a choice, a check without a task", (l) => { get(l, "r02/T1").from = ["r02/D1"]; }],
	["a check that cites its criterion, without a requirement in between", (l) => { get(l, "r01/K1").from = ["C2"]; return l.filter((i) => i.id !== "r01/NFR1"); }],
	["a criterion whose run was given up, listed as missing by the script", (l) => { l.push({ id: "C3", text: "the button", from: ["N1"], script: "missing" }); }],
	["a finding on anything, even replaced", (l) => { l.push({ id: "r02/K9", replaces: "r02/K1", text: "eight", from: ["r02/FR1"], proof: seen("x", "r02") }, { id: "r02/F1", text: "f", from: ["r02/K1"] }, { id: "r02/F2", text: "f", from: ["file:src/csv.ts:12"] }); }],
	["a choice made at the needs, cited by a requirement", (l) => { l.push({ id: "r02/D2", text: "seven columns, not confirmed", from: ["C1"] }); get(l, "r02/FR1").from.push("r02/D2"); }],
	["the repair of the tests: checks made by the script, one resists", (l) => { l.push({ id: "tests", text: "t" }, { id: "tests/K1", text: "k", from: ["test:old.test"], script: "left on the list" }); }, more("tests/needs", "tests/verification")],
	["the repair run cites the check it restores", (l) => { l.push({ id: "fix", text: "f" }, { id: "fix/FR1", text: "the columns are back", from: ["r02/K1"] }, { id: "fix/K1", text: "k", from: ["fix/FR1"], proof: seen("x", "fix") }); }, more("fix/needs", "fix/verification")],
	["an action whose yes was given at the roadmap", (l) => { l.push({ id: "I1", text: "drop", from: ["r02"], yes: "human" }, { id: "r02/I1", text: "drop table old", from: ["I1"] }); }],
	["a correction, the plan already accepted", (l) => { l.push({ id: "r02/K9", replaces: "r02/K1", text: "eight", from: ["r02/FR1"], proof: seen("x", "r02") }); }],
	["a subject nobody asked for, cited from a choice not confirmed", (l) => { l.push({ id: "D2", text: "invoices are private: only their owner exports them, not confirmed" }, { id: "C3", text: "a user sees no invoice of another", from: ["D2"] }); get(l, "r02").from.push("C3"); l.push({ id: "r02/K8", text: "k", from: ["C3"], proof: seen("x", "r02") }); }],
	["an answer of the human changes a requirement", (l) => { l.push({ id: "N4", text: "eight columns", quote: "answer q2", late: true }, { id: "r02/FR5", replaces: "r02/FR1", text: "eight", from: ["N4", "C1"] }, { id: "r02/K9", replaces: "r02/K1", text: "eight", from: ["r02/FR5"], proof: seen("x", "r02") }); }],
];
for (const [name, f, o] of right) { const g = gaps(edit(f), o ?? over); ok(1, name, !g.some((x) => /^(refused|waits)/.test(x)), g.join("; ")); }
const alone = [{ id: "N1", text: "typo" }, { id: "K1", text: "the help says receive", from: ["N1"], proof: seen("x", "alone") }, { id: "T1", text: "correct it", from: ["K1"] }], O = new Set(["needs", "planning", "verification"]);
ok(1, "a small run alone: a demand, a check, a task", gaps(alone, O, { alone: true }).length === 0);
ok(1, "a statement of a run of another wave", refused(gaps([...alone, { id: "NFR1", text: "as before", from: ["w-3-r02/D5"] }, { id: "K2", text: "k", from: ["NFR1"], proof: seen("x", "alone") }], O, { alone: true, past: (c) => c.startsWith("w-3") })).length === 0);
// over time: the chain is made from the results in force
const res = (run, activity, ...items) => ({ run, activity, items }), P = more("r04/needs", "r04b/planning");
const base = [res(null, "wave", ...good), res(null, "roadmap", { id: "r04", text: "big", from: ["C1"] })];
{ const l = [...base, res("r04", "needs", { id: "r04/FR1", text: "f", from: ["C1"] }), res("r04", "needs", { id: "r04/FR2", text: "f2", from: ["C1"] }, { id: "r04/K2", text: "k", from: ["r04/FR2"] })];
	const c = chain(l); ok(2, "needs done again: the first ones leave the chain", !get(c, "r04/FR1") && refused(gaps(c, P)).length === 0);
	ok(2, "a run given up leaves the chain", !chain(l, { r04: { state: "given-up" } }).some((i) => i.id.startsWith("r04")));
	const s = [...l, res("r04", "planning", { id: "r04/T1", text: "t", from: ["r04/K2"] })]; ok(2, "a run split: its needs stay, its plan leaves", !get(chain(s, { r04: { parts: ["r04a"] } }), "r04/T1") && !!get(chain(s, { r04: { parts: ["r04a"] } }), "r04/K2")); }
{ const loop = [...good, { id: "r02/F1", text: "forgot the header", from: ["r02/T2"] }, { id: "r02/T2", text: "t", from: ["r02/F1"] }]; ok(2, "a task reopened by a finding about itself: no endless loop", up(loop, "r02/T2").length === 2); }
ok(2, "what r01 receives: its criterion and what it comes from, every choice and exclusion, not the other criterion", (() => { const p = part(good, "r01").map((i) => i.id); return ["C2", "N2", "E2", "D1", "X1"].every((x) => p.includes(x)) && !p.includes("C1"); })(), part(good, "r01").map((i) => i.id).join(" "));
for (const [want, runs, closing] of [["not started", {}], ["under way", { r01: { state: "done", saw: true }, r02: { state: "code" } }], ["waiting", { r01: { state: "done", saw: true }, r02: { state: "blocked" } }], ["seen false", { r01: { state: "done", saw: false }, r02: { state: "code" } }], ["seen true", { r01: { state: "done", saw: true }, r02: { state: "done", saw: true } }], ["checks passed", { r01: { state: "done", saw: "reading" }, r02: { state: "done", saw: "reading" } }], ["no run", { r01: { state: "given-up" }, r02: { state: "given-up" } }], ["confirmed", {}, "confirmed"]]) ok(2, `state of C2: ${want}`, state(good, "C2", runs, closing) === want, state(good, "C2", runs, closing));
ok(0, "a sentence of the need that no demand holds is shown", unheld(`${need} It must work on a phone.`, good.filter((i) => i.quote)).join() === "It must work on a phone.");
console.log("\nfrom C2 down to its proofs:\n" + down(good, "C2").join("\n")); console.log("\nfrom r02/K1 up to the need:\n" + up(good, "r02/K1").join("\n"));
console.log(bad ? `\n${bad} failed` : `\nall passed: ${n[0]} gaps found, ${n[1]} legitimate cases accepted, ${n[2]} cases over time`);
