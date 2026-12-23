import { down, gaps, up } from "./model.mjs";
const good = [
	{ id: "N1", text: "users export their invoices" }, { id: "N2", text: "it stays quick with many invoices" }, { id: "N3", text: "also in PDF" },
	{ id: "E1", text: "the list of invoices has no export" }, { id: "E2", text: "a customer has 12 000 invoices" },
	{ id: "U1", text: "the service gives invoices one by one only", from: ["E1"] },
	{ id: "C1", text: "a user gets a CSV of their invoices", from: ["N1"] }, { id: "C2", text: "10 000 invoices in less than 5 s", from: ["N2", "E2"] }, { id: "X1", text: "PDF is another need", from: ["N3"] },
	{ id: "O1", text: "do nothing", from: ["U1"] }, { id: "O2", text: "a list in the service, then a CSV", from: ["U1"] }, { id: "D1", text: "O2: the simplest that can be tested", from: ["O2", "E2"] },
	{ id: "r01", text: "a list in the service", from: ["C2"] }, { id: "r02", text: "the CSV", from: ["C1", "C2"] },
	{ id: "r02/K1", text: "the file has the seven columns", from: ["C1", "D1"], proof: "export.test.ts > seven columns, commit 4c1e" }, { id: "r02/K2", text: "10 000 lines in less than 5 s", from: ["C2"], proof: "export.perf.ts > 10 000 lines, commit 4c1e" },
	{ id: "r02/T1", text: "write the CSV", from: ["r02/K1", "r02/K2"] },
];
const over = new Set(["findings", "diagnosis", "objective", "solution", "roadmap", "r02/needs", "r02/planning", "r02/verification"]);
let bad = 0; const ok = (n, y, more = "") => { if (!y) bad++; console.log(`${y ? "ok  " : "FAIL"} ${n} ${more}`); };
ok("a complete chain has no gap", gaps(good, over).length === 0, gaps(good, over).join("; "));
const edit = (f) => { const l = structuredClone(good); return f(l) ?? l; };
const cases = [
	["a demand forgotten by the objective", (l) => l.filter((i) => i.id !== "X1"), /N3 .*answered by nothing/],
	["a criterion no run declares", (l) => { l.find((i) => i.id === "r02").from = ["C2"]; }, /C1 .*answered by nothing/],
	["a check nobody asked for", (l) => { l.push({ id: "r02/K3", text: "in blue", from: [], proof: "x" }); }, /K3 .*comes from nothing/],
	["a check no task serves", (l) => { l.find((i) => i.id === "r02/T1").from = ["r02/K1"]; }, /K2 .*answered by nothing/],
	["a check without proof", (l) => { delete l.find((i) => i.id === "r02/K1").proof; }, /K1 has no proof/],
	["a link to nothing", (l) => { l.find((i) => i.id === "C1").from = ["N9"]; }, /cites N9/],
	["a cause without a fact", (l) => { l.find((i) => i.id === "U1").from = []; }, /U1 .*comes from nothing/],
	["an action without a yes", (l) => { l.push({ id: "r02/I1", text: "delete the old table", from: ["r02/K1"] }); }, /I1 .*no yes/],
	["a fact nobody used", (l) => { l.push({ id: "E3", text: "the logo is green" }); }, /shown .*E3/],
];
for (const [name, f, want] of cases) { const g = gaps(edit(f), over); ok(name, g.some((x) => want.test(x)), g.join("; ")); }
console.log("\nfrom C2 down to its tests:\n" + down(good, "C2").join("\n")); console.log("\nfrom r02/K1 up to the need:\n" + up(good, "r02/K1").join("\n"));
console.log(bad ? `${bad} failed` : "\nall passed");
