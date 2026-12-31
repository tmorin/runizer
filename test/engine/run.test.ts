// What the script decides of a run when the agents, the reader or the tests say no: played in memory, down to its pages.
import assert from "node:assert/strict";
import { test } from "node:test";
import { PLAN_EXAMPLES } from "../../src/agents/plan-forms.ts";
import { type Line, roundBefore, stateAfter, workOf } from "../../src/domain/index.ts";
import { type Played, played, type Told } from "../tools/player.ts";
import {
  ALL_WELL,
  AROUND,
  ASK,
  E,
  F,
  FILES,
  K,
  N,
  needs,
  PLAN_OF_RUN,
  planned,
  retry,
  task,
  verdict,
  work,
} from "../tools/results.ts";

const LIGHT = { result: needs() };
const [asked, design, planning, pass] = [
  PLAN_OF_RUN.needs,
  PLAN_OF_RUN.design,
  PLAN_OF_RUN.planning,
  PLAN_OF_RUN["review-plan"],
].map((result) => ({ result })) as [Told, Told, Told, Told];
const PLAN = [asked, design, planning, pass];
const FIRST = ["needs 1", "design 1", "planning 1", "review-plan 1"];
/** The two tasks, then the reader of the whole. */
const CODE: readonly Told[] = [{ result: task(), files: FILES }, { result: task() }, { result: verdict() }];
const refuses = { result: verdict({ outcome: "rework", statements: [F] }) };
const closes = { result: verdict({ statements: [{ ...F, status: "closed" }] }) };
/** A rounding that the test of K1 does not accept, and a file that nobody needs. */
const WRONG: Told = {
  result: task(),
  files: { ...FILES, "src/total.js": "wrong", "src/export.js": "" },
  red: ["total has two decimals"],
};
const settled = (how: "upheld" | "closed", why = "it is so") => ({
  settled: [{ finding: "F1", how, why }],
});
const pageOf = ({ pages }: Played, name = "result") => pages.get(`${name}.md`) ?? "";
const isPutBack = ({ lines }: Played) => lines.some((one) => one.kind === "noted" && one.what === "put-back");
const checks = ({ lines }: Played) =>
  lines.flatMap((one) => (one.kind === "checked" ? [`${one.check} ${one.answer}`] : []));

const many = Object.fromEntries([1, 2, 3, 4, 5, 6].map((one) => [`f${one}.js`, ""]));
const { "test/total.test.js": _tests, ...noTest } = FILES;
const ENDS: [string, Told, RegExp][] = [
  ["RN-94 more than five files", { result: work(), files: many }, /6 files are changed, 5 at most/],
  ["RN-56 a check is no, and nothing changed", { result: work() }, /no test that passes.*K1/],
  ["CG-C2 the test of a check not seen", { result: work(), files: noTest }, /no test that passes.*K1/],
];
for (const [what, answer, said] of ENDS)
  test(`${what}: the run ends, says why, commits nothing, and sets its work aside`, () => {
    const run = played({}, LIGHT, answer, answer);
    assert.match(run.said, said);
    assert.match(run.said, /^Nothing is committed\.$/m);
    assert.ok(isPutBack(run));
  });

test("RN-91 RN-94 a light run that is not light after all goes on in the full form", () => {
  const run = played(
    {},
    ...[LIGHT, { ...WRONG, result: work({ not_light: "a contract changes" }) }],
    // The same code would be as big: it is not allowed, and is asked once more.
    ...[{ result: retry("code") }, { result: retry("needs") }, ...PLAN, ...CODE],
  );
  assert.match(run.said, /Done\./);
  assert.match(pageOf(run), /^Full form, /m);
  assert.match(pageOf(run), /code: one of needs, design/);
  assert.deepEqual(
    run.launches.map((one) => one.activity),
    [
      ...["needs", "light-work", "diagnosis", "diagnosis", "needs", "design", "planning", "review-plan"],
      ...["task", "task", "verification"],
    ],
  );
});

test("CG-42 CG-54 a finding that the diagnosis closes goes to the next reader, who may open it again", () => {
  const repair = { result: task() };
  const first = [LIGHT, { result: work(), files: FILES }, refuses, repair, refuses, repair, refuses];
  const closed = { result: retry("verification", settled("closed", "the example is too rare")) };
  const run = played({}, ...first, closed, closes);
  assert.match(run.said, /Done\./);
  assert.match(pageOf(run), /F1, \*\*closed\*\* by it: the example is too rare/);
  const reader = run.launches.at(-1);
  assert.equal(reader?.activity, "verification");
  assert.deepEqual(
    reader?.results.found?.map((one) => `${one.id} ${one.status}`),
    ["F1 open"],
  );
  const { fields } = reader?.now.directions.at(-1)?.given?.result ?? {};
  assert.deepEqual(Object(fields).settled, settled("closed", "the example is too rare").settled);
  // Upheld, the work is done again: one task more, then the same reader's questions.
  const repaired = played(
    {},
    ...[...first, { result: retry("verification", settled("upheld")) }],
    ...[{ result: retry("code", settled("upheld")) }, repair, closes],
  );
  assert.match(repaired.said, /Done\./);
  const author = repaired.launches.at(-2);
  assert.equal(author?.activity, "task");
  assert.equal(author.now.enlarged, true);
  assert.ok(author.now.what === "run");
  assert.match(
    author.now.added.at(-1)?.text ?? "",
    /Do what the diagnosis says, and nothing else:\nround once, at the end/,
  );
  assert.match(pageOf(repaired), /verification: a finding upheld asks for other work/);
});

test("CG-53 CG-56 CG-60 two directions in all, and a question is on the page, for the human", () => {
  const no = { result: { ...needs(), outcome: "handed-back", reason: "nothing says how", statements: [] } };
  const asks = played({}, no, { result: ASK });
  assert.match(
    asks.said,
    /q-1: How many decimals\?\nWhy: needs: handed back: nothing says how\. What shows it: .*\n {2}a {8}two: as today\n {2}b {8}three: .*\n {2}give-up .*\nAdvised: two/,
  );
  assert.match(pageOf(asks), /q-1, asked to the human: How many decimals\?\*\*\n {4}- a, two: as today\n/);
  assert.match(pageOf(asks), /advised: two: it is money/);
  const again = { result: retry("needs") };
  const twice = played({}, no, again, no, again, no);
  assert.match(twice.said, /given up: needs: handed back: nothing says how\. Given up by the human/i);
  assert.equal(twice.launches.length, 5);
  // Asked twice for nothing: what stopped the work is said first.
  assert.match(
    played({}, no).said,
    /Why: needs: handed back: nothing says how; and no direction was given: diagnosis, asked twice/,
  );
});

test("CG-54 RN-34 a task that is stuck goes on in its code: its files stay, and it is counted again", () => {
  const run = played(
    {},
    ...[...PLAN, WRONG, { result: task() }, { result: retry("code") }],
    // Its first try fails again, and the second one passes.
    ...[{ result: task() }, ...CODE],
  );
  assert.match(run.said, /Done\./);
  assert.deepEqual(run.launched.slice(4), [
    ...["task 1", "task 2", "diagnosis 1", "task 1", "task 2"],
    ...["task 1", "verification 1"],
  ]);
  assert.deepEqual(
    run.launches.slice(7, 9).map((one) => one.now.enlarged),
    [true, true],
  );
  assert.ok(!isPutBack(run));
  assert.equal(run.launches[7]?.now.directions[0]?.kept, null);
  const last = run.lines.findLast((one) => one.kind === "changed" && one.count > 0);
  assert.ok(last?.kind === "changed" && last.files.some((one) => one.path === "src/export.js"));
});

const ALREADY = { ...K, see: { test: "test/total.test.js › total of nothing" } };
test("RN-56 nothing to change, refused by its reader, and the finding closed: what was seen at the start holds", () => {
  const closed = retry("verification", settled("closed", "the example is too rare"));
  const run = played(
    {},
    ...[{ result: needs({ statements: [N, E, ALREADY] }) }, refuses, { result: closed }, closes],
  );
  assert.match(run.said, /Done/);
  assert.equal(run.launches.length, 4);
  assert.doesNotMatch(pageOf(run), /no test that passes/);
});

test("RN-56 nothing had to change, and the reader says that it is not what was asked: the run stops", () => {
  const run = played({}, { result: needs({ statements: [N, E, ALREADY] }) }, refuses);
  assert.match(run.said, /Given up: .*F1: A negative price/);
});

const asks = (one: object) => ({
  result: needs({
    statements: PLAN_OF_RUN.needs.statements.map((old) => ("id" in old && old.id === "K1" ? one : old)),
    fields: PLAN_OF_RUN.needs.fields,
  }),
});
const [found] = PLAN_EXAMPLES["review-plan"].statements;
/** What the reader of the plan finds. */
const reads = (outcome: "pass" | "rework", ...findings: object[]) => ({
  result: {
    ...PLAN_OF_RUN["review-plan"],
    outcome,
    statements: findings.map((one) => ({ ...found, ...one })),
  },
});
const finds = reads("rework", { text: "K1 asks less than N1", on: "K1" });
/** What the diagnosis of a wrong check says. */
const replan = {
  ...{ ...ASK.fields, direction: "replan", question: null },
  check_wrong: { check: "K1", what: "no code gives 0.3 there", right: "three prices of 0.1 give 0.3" },
};

test("CG-52 CG-55 RN-33 a check that nothing can pass is corrected; one made weaker is refused by its reader", () => {
  const nothing = { ...K, see: { test: "test/total.test.js › total has no error" } };
  const weaker = { ...K, text: "Does it give a number?", see: { test: "a.js › total is a number" } };
  const run = played(
    {},
    ...[asks(nothing), design, planning, pass, ...CODE.slice(0, 1), { result: task() }],
    ...[{ result: { ...ASK, fields: replan } }, asks(weaker), design, planning, finds],
    ...[asks(K), design, planning, reads("pass", { status: "closed", on: "K1" }), ...CODE],
  );
  assert.match(run.said, /needs, again: the diagnosis says so/);
  assert.match(run.said, /Done\./);
  assert.match(pageOf(run), /\*\*code, L7: replan\.\*\*[\s\S]*K1 is wrong: no code gives 0\.3 there/);
});

/** What the needs were before the first direction that made them again. */
const askedFirst = ({ launches }: Played) =>
  JSON.stringify(launches.at(-1)?.now.directions.find((one) => one.needs)?.needs?.result);
const badly = { result: { ...PLAN_OF_RUN.needs, outcome: "ok" } };

test("CG-08 CG-54 the needs asked twice for nothing in a rework, then made again: their names are still theirs", () => {
  const run = played(
    {},
    ...[asked, design, planning, finds, badly, badly, { result: retry("needs", settled("upheld")) }],
    ...[asked, design, planning],
  );
  assert.match(run.said, /Given up: review-plan, asked twice/);
  const again = run.launches[7];
  assert.equal(again?.activity, "needs");
  assert.match(JSON.stringify(roundBefore("needs", again.results)?.findings), /K1 asks less than N1/);
});

test("CG-52 the needs made again in the middle of their rework: their reader sees what was asked first", () => {
  const already = { ...K, text: "A number?", see: { test: "test/total.test.js › total of one price" } };
  const run = played(
    {},
    ...[asked, design, planning, finds, badly, badly, { result: retry("needs", settled("upheld")) }],
    ...[asks(already), { result: verdict() }],
  );
  assert.match(run.said, /nothing had to change/);
  assert.equal(run.launches.at(-1)?.activity, "verification");
  assert.match(askedFirst(run) ?? "", /total has two decimals/);
});

test("RN-42 a task refused twice: the run ends, says which one and why, and its work is set aside", () => {
  const nothing = { result: task(), files: { "src/other.js": "1" } };
  const run = played({}, ...PLAN, nothing, nothing);
  assert.match(run.said, /Given up: T1, done 2 times, is still refused: K1 \(.*total has two decimals\): no/);
  assert.match(run.said, /Nothing is committed/);
  assert.match(pageOf(run, "plan"), /^- \*\*T1, not done\./m);
  assert.ok(isPutBack(run));
});

test("CG-42 CG-45 CG-47 a finding on the design: the design and the planning are done again, not the needs", () => {
  const noted = { id: "F2", severity: "noted", on: "K1" };
  const run = played(
    {},
    ...[asked, design, planning, reads("rework", { on: "T1" }, { id: "F3", on: "D2" }, noted)],
    ...[design, planning],
    reads("pass", { status: "closed", on: "design" }, { id: "F3", status: "closed", on: "design" }, noted),
  );
  assert.match(run.said, /design, again: refused by its reader/);
  assert.deepEqual(run.launched.slice(0, 7), [...FIRST, "design 2", "planning 2", "review-plan 2"]);
  const author = run.launches[4]?.results ?? {};
  assert.ok(author.needs);
  assert.ok(!author.design && !author.planning);
  const before = roundBefore("design", author);
  assert.deepEqual(
    before?.findings.map((one) => one.id),
    ["F1", "F3", "F2"],
  );
  assert.ok("approach" in (before?.mine.fields ?? {}));
  const reader = roundBefore("review-plan", run.launches[6]?.results ?? {});
  assert.ok(reader?.findings.some((one) => one.id === "F3"));
  assert.deepEqual(reader?.changed, []);
  assert.match(
    pageOf(run),
    /^- L4, review-plan: \*\*refused\*\*\n {2}- F\d+, serious: [\s\S]*^- L7, review-plan: passed\n {2}- F\d+, noted: /m,
  );
});

test("RN-11 RN-14 a finding on the needs: their checks are looked for again, and a run once read stays full", () => {
  const other = needs({ statements: [...needs().statements, { ...K, id: "K2" }] });
  const run = played(
    {},
    ...[asked, design, planning, reads("rework", { on: "needs" }), { result: other }],
    ...[design, planning, reads("pass", { status: "closed", on: "needs" })],
  );
  assert.deepEqual(run.launched.slice(4, 8), ["needs 2", "design 2", "planning 2", "review-plan 2"]);
  assert.deepEqual(checks(run), ["K1 not-yet", "K2 already-true", "K1 not-yet", "K2 not-yet"]);
  // All the tests once, and one of them alone: nothing more, whatever the number of checks and of rounds.
  assert.equal(run.lines.filter((one) => one.kind === "tests-started").length, 2);
});

test("CG-C1 CG-15 a design that cites nothing known is asked once more, then the run ends", () => {
  const [choice] = PLAN_EXAMPLES.design.statements;
  const wrong = { result: { ...PLAN_OF_RUN.design, statements: [{ ...choice, from: ["K9"] }] } };
  const run = played({}, asked, wrong, wrong);
  assert.match(run.said, /Given up: design, asked twice, gave a wrong result: D2: from: K9 does not exist/);
});

test("CG-02 a rework cut short: the page says which part is the one that was refused", () => {
  const back = { result: { ...PLAN_OF_RUN.planning, outcome: "handed-back", reason: "it cannot be cut" } };
  const run = played({}, asked, design, planning, reads("rework", { on: "design" }), design, back);
  assert.doesNotMatch(pageOf(run, "design"), /Of the round before/);
  assert.match(pageOf(run, "plan"), /^Of the round before: the plan was refused/m);
  assert.match(
    pageOf(run),
    /^The plan was refused.* Of the round before: planning\.\n\nChosen without you, not confirmed: \d+ in \[design\]/m,
  );
  assert.match(pageOf(run), /review-plan: \*\*refused\*\*\n {2}- F\d+, serious/);
});

test("CG-C2 the test of a task, taken out by a later one, is missed at the verification", () => {
  const own = planned({ check: { test: "test/total.test.js › total of one price" } });
  const without = FILES["test/total.test.js"].replace(/^test\("total of one price.*\n/m, "");
  const second = { result: task(), files: { "test/total.test.js": without } };
  const [first = {}, , last = {}] = CODE;
  const run = played({}, asked, design, own, pass, first, second, first, last);
  assert.match(run.said, /T3, made .*no test that passes has the name of these checks: T1 \([\s\S]*Done\./);
});

test("RN-70 CG-C1 the page goes from each demand to its proof, and says first what is not proven", () => {
  const { statements: _, ...rest } = PLAN_OF_RUN.needs;
  const more = [
    ...[N, E, { ...N, id: "N2", text: "An empty bill is said to be empty" }],
    { type: "FR", id: "FR1", text: "The total is rounded once", from: ["N1"] },
    { type: "X", id: "X1", text: "Other currencies", from: ["N1"], why: "nobody has any" },
    { type: "D", id: "D1", text: "Euros", from: [], principle: 2, set_aside: ["cents"] },
    { type: "FR", id: "FR2", text: "Cents are not written", from: ["D1"] },
    { ...K, from: ["FR1"] },
    { ...K, id: "K3", from: ["FR2"] },
    { ...K, id: "K2", from: ["N1", "N2"], see: { read: "src/total.js", why: "a text" } },
  ];
  const fields = PLAN_EXAMPLES.design.fields as { answers: object[] };
  const each = [...fields.answers, { ...fields.answers[0], check: "K3" }];
  const answers = { result: { ...PLAN_EXAMPLES.design, fields: { ...fields, answers: each } } };
  const plan = planned({ check: ["K1", "K3"], files: ["src/total.js"] });
  const no = { check: "K2", answer: "no", place: "src/total.js:1" };
  const not = { result: verdict({ outcome: "rework", fields: { answers: [no] } }) };
  const run = played(
    {},
    ...[{ result: { ...rest, statements: more } }, answers, plan, pass],
    ...[...CODE.slice(0, 2), not, { result: task() }, not],
  );
  const said = pageOf(run);
  assert.match(said, /^## Not proven\n\n- K2 is not true: .*\n\n## Each demand/m);
  assert.match(
    said,
    /N1\. .*\n {2}- FR1, required: .*\n {4}- K1\. .*\(T1\)\n {2}- K2\. .*\*\*no\*\*.*\n {2}- X1, \*\*left out\*\*: .*\n- \*\*N2\. .*\n {2}- K2, above$/m,
  );
  assert.match(said, /^- `src\/total\.js`, changed, planned for T1$/m);
  assert.match(said, /no demand\*\*\n {2}- FR2, required: .*\n {4}- K3\. /);
  const asks = pageOf(run, "needs");
  assert.match(asks, /not confirmed\n\n- \*\*D1\.\*\* Euros\n {2}- set aside: cents/);
  assert.match(asks, /## Around the change, asked by nobody\n\n- those who call the total: E1\n/);
});

test("RN-52 RN-55 CG-44 refused three times by the reader of the whole: no commit, and the finding is said", () => {
  const repair = { result: task() };
  const run = played({}, ...ALL_WELL.slice(0, 2), refuses, repair, refuses, repair, refuses);
  assert.match(run.said, /Why: verified 3 times, .*; and no direction was given: /);
  assert.match(
    run.said,
    /Given up: verified 3 times, and still refused: .* refuses it: F1: A negative price is wrong \(src\/total\.js:1\)\. Given up by the human.*\nNothing is committed/,
  );
});

const repaired = [{ result: retry("code") }, { result: task() }, { result: verdict() }];
test("RN-72 CG-53 a refused commit is looked at by a fresh agent, and the third one is a question: the human has put the hook right", () => {
  const run = played(
    { hooks: ["refuses", "refuses", "refuses"], takes: ["go-on"] },
    ...[...ALL_WELL, ...repaired, ...repaired, { result: verdict() }],
  );
  const back = ["diagnosis 1", "task 1", "verification 1"];
  // The same work, read again: nothing is written.
  assert.deepEqual(run.launched.slice(3), [...back, ...back, "verification 1"]);
  assert.match(run.said, /Why: the project refuses the commit\n/);
  assert.match(run.said, /Done\.\nOne commit/);
});

test("RN-72 reformatted, refused, repaired, reformatted again: committed", () => {
  const again = { result: verdict() };
  const run = played(
    { hooks: ["reformats", "refuses", "reformats"] },
    ...[...ALL_WELL, again, ...repaired, again],
  );
  assert.match(run.said, /Done\.\nOne commit/);
});

test("RN-72 a refused first line: the last one that a task gives is that of the commit, though no file changed", () => {
  const more = (subject: string) => [
    ...[
      { result: retry("code") },
      { result: task({ subject, partial: [subject] }), files: {} },
      { result: verdict() },
    ],
  ];
  const run = played(
    { hooks: ["refuses", "refuses"] },
    ...ALL_WELL,
    ...more("fix: one"),
    ...more("fix: two"),
  );
  assert.match(run.said, /Done\.\nOne commit/);
  const { subject, partial } = workOf(run.launches.at(-1)?.results ?? {})?.fields ?? {};
  // A list of tests that was refused is corrected in the same way (CG-A5).
  assert.deepEqual([subject, partial], ["fix: two", ["fix: two"]]);
  // Nothing was refused yet: the task of a plan has no say.
  const early = played(
    {},
    ...PLAN,
    { result: task({ subject: "fix: early" }), files: FILES },
    ...CODE.slice(1),
  );
  assert.match(early.said, /Done\.\nOne commit/);
  assert.equal(
    workOf(early.launches.at(-1)?.results ?? {})?.fields.subject,
    "feat(export): give the invoices as CSV",
  );
});

test("RN-72 WV-51 refused once, sent back to the design, then given up for another reason: it is still known, and its work stays out of git", () => {
  const run = played({ hooks: ["refuses"] }, ...ALL_WELL, { result: retry("design") });
  const refusedOnce = (lines: readonly Line[]) => {
    const state = stateAfter(lines);
    assert.ok(state?.what === "run");
    return state.was_refused;
  };
  assert.match(run.said, /Given up: design, asked twice/);
  assert.ok(refusedOnce(run.lines));
  // Its hook may have refused it too.
  assert.ok(refusedOnce(played({ hooks: ["reformats"] }, ...ALL_WELL).lines));
  assert.ok(!refusedOnce(played({}, ...ALL_WELL).lines));
});

test("CG-42 a reader who says nothing of what was found before is asked once more", () => {
  const silent = { result: verdict() };
  const run = played({}, ...ALL_WELL.slice(0, 2), refuses, { result: task() }, silent, closes);
  assert.match(run.said, /Done\./);
  assert.match(run.errors.join("\n"), /^F1: a finding of the reading before; say if it is open/m);
});

test("RN-55 CG-44 a test that is red after the change is repaired too", () => {
  const broken = { result: work(), files: FILES, red: ["total of one price"] };
  const run = played({}, LIGHT, broken, { result: task(), files: FILES }, { result: verdict() });
  assert.match(run.said, /T1, made .*tests are red: total of one price[\s\S]*Done\.\nOne commit/);
});

test("RN-55 RN-94 a repair keeps a light run light, and one with no file at all stops", () => {
  const four = Object.fromEntries([1, 2, 3, 4].map((one) => [`src/${one}.js`, "1"]));
  const run = played({}, ...ALL_WELL.slice(0, 2), refuses, { result: task(), files: four });
  assert.match(run.said, /Given up: the work is not light after all: 6 files/);
  const none = needs({ fields: { run_form: "light", files: [], around: AROUND } });
  assert.match(
    played({}, { result: none }, { result: work() }).said,
    /Why: no test that passes has the name/,
  );
});
