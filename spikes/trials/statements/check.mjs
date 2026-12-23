import { down, gaps, up } from "./model.mjs";
const good = [
	{ id: "N1", text: "users export their invoices" }, { id: "N2", text: "it stays quick with many invoices" }, { id: "N3", text: "also in PDF" },
	{ id: "E1", text: "the list of invoices has no export" }, { id: "E2", text: "a customer has 12 000 invoices" },
	{ id: "U1", text: "the service gives invoices one by one only", from: ["E1"] },
	{ id: "C1", text: "a user gets a CSV of their invoices", from: ["N1"] }, { id: "C2", text: "10 000 invoices in less than 5 s", from: ["N2", "E2"] }, { id: "X1", text: "PDF is another need", from: ["N3"] },
	{ id: "O1", text: "do nothing", from: ["U1"] }, { id: "O2", text: "a list in the service, then a CSV", from: ["U1"] }, { id: "D1", text: "O2: the simplest that can be tested", from: ["O2", "E2"] },
	{ id: "r01", text: "a list in the service", from: ["C2"] }, { id: "r01/NFR1", text: "a page of the list is quick", value: "less than 200 ms", from: ["C2"] }, { id: "r01/K1", text: "a page in less than 200 ms", from: ["r01/NFR1"], proof: "list.test.ts > pages, commit 2ab0" }, { id: "r01/T1", text: "write the list", from: ["r01/K1"] }, { id: "r02", text: "the CSV", from: ["C1", "C2"] },
	{ id: "r02/FR1", text: "the export gives a CSV with the seven columns of an invoice", from: ["C1", "D1"] }, { id: "r02/NFR1", text: "the export stays quick", value: "10 000 lines in less than 5 s", from: ["C2"] }, { id: "r02/NFR2", text: "the export is written in the audit log", value: "one line per export", from: ["item:operational/audit"] },
	{ id: "r02/K1", text: "the file has the seven columns", from: ["r02/FR1"], proof: "export.test.ts > seven columns, commit 4c1e" }, { id: "r02/K2", text: "10 000 lines in less than 5 s", from: ["r02/NFR1"], proof: "export.perf.ts > 10 000 lines, commit 4c1e" }, { id: "r02/K3", text: "one line in the log", from: ["r02/NFR2"], proof: "audit.test.ts > export, commit 4c1e" },
	{ id: "r02/T1", text: "write the CSV", from: ["r02/K1", "r02/K2", "r02/K3"] },
];
const over = new Set(["findings", "diagnosis", "objective", "solution", "roadmap", "r01/needs", "r01/planning", "r01/verification", "r02/needs", "r02/planning", "r02/verification"]);
let bad = 0; const ok = (n, y, more = "") => { if (!y) bad++; console.log(`${y ? "ok  " : "FAIL"} ${n} ${more}`); };
ok("a complete chain has no gap", gaps(good, over).length === 0, gaps(good, over).join("; "));
const edit = (f) => { const l = structuredClone(good); return f(l) ?? l; };
const cases = [
	["a demand forgotten by the objective", (l) => l.filter((i) => i.id !== "X1"), /N3 .*answered by nothing/],
	["a criterion no run declares", (l) => { l.find((i) => i.id === "r02").from = ["C2"]; }, /C1 .*answered by nothing/],
	["a check nobody asked for", (l) => { l.push({ id: "r02/K8", text: "in blue", from: [], proof: "x" }); }, /K8 .*comes from nothing/],
	["a check no task serves", (l) => { l.find((i) => i.id === "r02/T1").from = ["r02/K1", "r02/K3"]; }, /K2 .*answered by nothing/],
	["a check without proof", (l) => { delete l.find((i) => i.id === "r02/K1").proof; }, /K1 .*has no proof/],
	["a link to nothing", (l) => { l.find((i) => i.id === "C1").from = ["N9"]; }, /cites N9/],
	["a cause without a fact", (l) => { l.find((i) => i.id === "U1").from = []; }, /U1 .*comes from nothing/],
	["an action without a yes", (l) => { l.push({ id: "r02/I1", text: "delete the old table", from: ["r02/K1"] }); }, /I1 .*no yes/],
	["a criterion declared by a run and served by nothing in its needs", (l) => { l.find((i) => i.id === "r01/NFR1").from = ["r01"]; }, /r01 .*declares C2/],
	["a choice of the wave without an option", (l) => { l.find((i) => i.id === "D1").from = ["E2"]; }, /D1 .*comes from nothing/],
	["a citation of a statement replaced", (l) => { l.push({ id: "r02/K9", replaces: "r02/K1", text: "eight columns", from: ["r02/FR1"], proof: "x" }, { id: "r02/T2", text: "again", from: ["r02/K9"] }); }, /T1 .*K1, which was replaced/],
	["a functional requirement without a check", (l) => { l.find((i) => i.id === "r02/K1").from = ["r02/NFR1"]; }, /FR1 .*answered by nothing/],
	["a non-functional requirement without a value", (l) => { delete l.find((i) => i.id === "r02/NFR1").value; }, /NFR1 .*no value/],
	["a requirement nobody asked for", (l) => { l.push({ id: "r02/FR9", text: "in blue", from: [] }); }, /FR9 .*comes from nothing/],
	["a fact nobody used", (l) => { l.push({ id: "E3", text: "the logo is green" }); }, /shown .*E3/],
];
for (const [name, f, want] of cases) { const g = gaps(edit(f), over); ok(name, g.some((x) => want.test(x)), g.join("; ")); }
// legitimate cases: nothing may be refused
const set = (l, id, o) => Object.assign(l.find((i) => i.id === id), o), more = (...x) => new Set([...over, ...x]);
const right = [
	["a run without criterion: its check comes from its own expected result", (l) => { l.push({ id: "r03", text: "tools for the tests", why: "serves r02" }, { id: "r03/FR1", text: "the tool answers", from: ["r03"] }, { id: "r03/K1", text: "the tool answers", from: ["r03/FR1"], proof: "x" }, { id: "r03/T1", text: "write it", from: ["r03/K1"] }); }, more("r03/needs", "r03/planning", "r03/verification")],
	["a split run: a check moved to a part, not judged yet", (l) => { l.push({ id: "r04", text: "big", from: ["C1"] }, { id: "r04/FR1", text: "f", from: ["C1"] }, { id: "r04/K1", run: "r04a", text: "half", from: ["r04/FR1"], proof: "x" }, { id: "r04/T1", text: "t", from: ["r04/K1"] }, { id: "r04/K2", run: "r04b", text: "other half", from: ["r04/FR1"] }); }, more("r04/planning", "r04a/planning", "r04a/verification")],
	["a check corrected by a diagnosis", (l) => { set(l, "r02/T1", { from: ["r02/K9", "r02/K2", "r02/K3"] }); l.push({ id: "r02/K9", replaces: "r02/K1", text: "eight columns", from: ["r02/FR1"], proof: "x" }); }],
	["a cause ruled out", (l) => { l.push({ id: "U2", text: "the network is slow", from: ["E1"], why: "ruled out: same delay without it" }); }],
	["a criterion whose run was given up", (l) => { l.push({ id: "C3", text: "the button", from: ["N1"], why: "missing: r05 given up" }); }],
	["a finding on a fact, one on a file", (l) => { l.push({ id: "F1", text: "not shown by its evidence", from: ["E1"] }, { id: "r02/F1", text: "nobody asked for this", from: ["file:src/csv.ts:12"] }); }],
	["an exclusion written by a run", (l) => { l.push({ id: "r02/X1", text: "no choice of columns", from: ["C1"] }); }],
	["a design choice of a run", (l) => { l.push({ id: "r02/D1", text: "write as a stream", from: ["r02/K2"] }); }],
	["an action allowed by the settings", (l) => { l.push({ id: "r02/I1", text: "npm publish", from: ["r02/K1"], yes: "settings" }); }],
	["a task made by the script to join a lane", (l) => { l.push({ id: "r02/T2", text: "make it fit", from: [], why: "WV-72" }); }],
	["a light run of a wave: its check cites the criterion", (l) => { l.push({ id: "r06", text: "small", from: ["C1"], light: true }, { id: "r06/K1", text: "k", from: ["C1"], proof: "x" }, { id: "r06/T1", text: "t", from: ["r06/K1"] }); }, more("r06/needs", "r06/planning", "r06/verification")],
	["a run with nothing to change", (l) => { set(l, "r01/K1", { why: "already true (RN-56)" }); return l.filter((i) => i.id !== "r01/T1"); }],
];
for (const [name, f, o] of right) { const g = gaps(edit(f), o ?? over).filter((x) => !x.startsWith("shown")); ok(`legitimate: ${name}`, g.length === 0, g.join("; ")); }
const light = [{ id: "N1", text: "the help has a typo" }, { id: "E1", text: "help.ts, line 4" }, { id: "K1", text: "the help says receive", from: ["N1"], proof: "x" }, { id: "T1", text: "correct it", from: ["K1"] }];
ok("legitimate: a light run alone", gaps(light, new Set(["needs", "planning", "verification"]), { alone: true, light: true }).length === 0);
ok("a run alone that forgets a demand", gaps([...light, { id: "N2", text: "and in French" }], new Set(["needs"]), { alone: true, light: true }).some((x) => /N2/.test(x)));
console.log("\nfrom C2 down to its tests:\n" + down(good, "C2").join("\n")); console.log("\nfrom r02/K1 up to the need:\n" + up(good, "r02/K1").join("\n"));
console.log(bad ? `${bad} failed` : "\nall passed");
