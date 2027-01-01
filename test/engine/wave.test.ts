// What the script decides of a wave, from its steps to its closing: played in memory, down to its pages.
import assert from "node:assert/strict";
import { dirname, join } from "node:path/posix";
import { test } from "node:test";
import { runText } from "../../src/agents/index.ts";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import { decide, doubts, resultsOf, roundBefore, stateAfter } from "../../src/domain/index.ts";
import { willDo } from "../../src/report/index.ts";
import { NOTHING_LEARNT } from "../tools/false-claude.ts";
import { exampleOf } from "../tools/lines.ts";
import { lineAt, type Played, played, type Told } from "../tools/player.ts";
import {
  ASK,
  askAt,
  NEED,
  PLAN_OF_RUN,
  retry,
  STEPS_OF_WAVE,
  task as taskOf,
  verdict,
  work,
} from "../tools/results.ts";
import {
  atFault,
  C2_READ,
  roadmap as cut,
  END,
  FOUR,
  inFull,
  ONLY,
  observed,
  PASS,
  ROADMAP,
  run,
  SHORT,
  STOP,
  steps,
} from "../tools/wave.ts";

const wave = (...told: readonly Told[]) => played({ what: "wave", need: NEED }, ...told);
const pageOf = ({ pages }: Played, name = "wave") => pages.get(`${name}.md`) ?? "";

const { findings, cause, objective, solution, roadmap } = STEPS_OF_WAVE;
const all = [findings, cause, objective, solution, PASS, roadmap, PASS].map((result) => ({ result }));
/** A criterion that a rework will take out: nothing else cites it. */
const C9 = { ...objective.statements[0], id: "C9" };
const larger = { ...objective, statements: [C9, ...objective.statements] };
const [F1] = EXAMPLES["review-analysis"].statements;
const rework = (...statements: object[]) => ({
  result: { ...EXAMPLES["review-analysis"], statements: statements.map((one) => ({ ...F1, ...one })) },
});
const closed = (...findings: object[]) => ({
  result: { ...PASS, statements: findings.map((one) => ({ ...F1, status: "closed", ...one })) },
});
const names = (findings: readonly { readonly id: string }[] = []) => findings.map((one) => one.id);

test("CG-A3 a criterion whose test already passes is on the page, and its reader is told", () => {
  const already = { ...C9, see: { test: "test/total.test.js › total of nothing" } };
  const kept = { ...objective, statements: [already, ...objective.statements] };
  // The one that stays, C4, is seen by a test that passes already.
  const last = objective.statements.map((one) =>
    "id" in one && one.id === "C4" ? { ...already, id: "C4" } : one,
  );
  const played = wave(
    ...all.slice(0, 2),
    ...[{ result: kept }, { result: solution }, rework({ on: "objective" })],
    ...[{ result: { ...objective, statements: last } }, { result: solution }, closed({ on: "objective" })],
    { result: { ...objective, outcome: "handed-back", reason: "enough", statements: [] } },
  );
  assert.match(played.said, /P1: 2 passed, 0 failed[\s\S]*C9: already true[\s\S]*C1: not yet/);
  const told = [4, 7].map((index) => {
    const { activity, now, results = {} } = played.launches[index] ?? {};
    assert.equal(activity, "review-analysis");
    return doubts(results, NEED, now?.checks).filter((one) => one.includes("already passes"));
  });
  assert.deepEqual(
    told.map((one) => one.map((text) => text.slice(0, 35))),
    [["C9: its test already passes today: "], ["C4: its test already passes today: "]].map((one) =>
      one.map((text) => text.slice(0, 35)),
    ),
  );
  // Of what the rework took out, nothing is left; what stays is looked for again.
  const checked = played.lines.flatMap((one) => (one.kind === "checked" ? [one.check] : []));
  assert.deepEqual(checked, ["C9", "C1", "C4", "C1", "C4"]);
  const page = pageOf(played);
  assert.match(
    page,
    /^- C1, .*\n.*\n.*\n {2}- before: .*; not yet, the script saw no test of this name pass$/m,
  );
  assert.match(page, /^- C4, .*\n.*\n.*\n {2}- before: .*; \*\*already true\*\*, the script saw this/m);
});

test("CG-14 CG-15 a step asked twice stops the wave", () => {
  const badly = { result: { ...cause, statements: [], outcome: "ok" } };
  const played = wave({ result: findings }, badly, badly);
  assert.match(played.said, /not reached: cause, asked twice, gave a wrong result: outcome/);
  const moves = played.lines.flatMap((one) => (one.kind === "state" ? [`${one.to} ${one.why}`] : []));
  assert.deepEqual(moves.slice(-2), ["closing malformed", "closed closed"]);
  assert.match(pageOf(played), /^## What was understood of the need\n\n- N1\. /m);
});

test("CG-40 S-166 the maximum: read three times and still refused, the wave closes and says why", () => {
  const played = wave(
    ...[...all.slice(0, 6), rework({}, { id: "F2" })],
    ...[{ result: roadmap }, rework({}, { id: "F2" })],
    ...[{ result: roadmap }, rework({}, { id: "F2", status: "closed" })],
  );
  assert.match(played.said, /not reached: read 3 times, and still refused: F1: Nothing says/);
  // Said once, on the last line as on the page.
  const last = played.said.split("not reached:")[1] ?? "";
  assert.equal(last.match(/read 3 times/g)?.length, 1);
  assert.deepEqual(played.launched.slice(5), [
    ...["roadmap 1", "review-roadmap 1", "roadmap 2", "review-roadmap 2", "roadmap 3", "review-roadmap 3"],
    // It gave nothing, twice: what stopped the work is what is said.
    ...["diagnosis 1", "diagnosis 1"],
  ]);
  assert.match(pageOf(played), /- r03\. .*[\s\S]*- F\d+, serious: Nothing says/);
  const [author, reader] = played.launches.slice(7);
  assert.deepEqual(names(roundBefore("roadmap", author?.results ?? {})?.findings), ["F1", "F2"]);
  assert.deepEqual(names(roundBefore("review-roadmap", reader?.results ?? {})?.findings), ["F1", "F2"]);
});

test("CG-13 CG-42 a reader that does not say what to do again, or makes light of a finding, is asked once more", () => {
  const played = wave(
    ...all.slice(0, 4),
    ...[rework({ on: "roadmap" }), rework({ on: "solution" }, { id: "F2", severity: "noted" })],
    ...[{ result: solution }, closed({ status: "open", severity: "noted" }), closed({}, { id: "F2" })],
    ...all.slice(5),
  );
  assert.match(played.said, /step 6, the runs/);
  const errors = played.errors.join("\n");
  assert.match(errors, /F1: on: roadmap; the name of a statement read, or one of: findings, cause/);
  assert.match(errors, /F1: severity: it was serious[\s\S]*F2: a finding of the reading before/);
  assert.deepEqual(played.launched.slice(4, 9), [
    ...["review-analysis 1", "review-analysis 1", "solution 2", "review-analysis 2", "review-analysis 2"],
  ]);
});

test("CG-08 CG-30 CG-40 in HIGH: the larger model; three rounds, and a name taken out is never given again", () => {
  const refused = rework({ on: "C9" });
  const run = played(
    { what: "wave", need: NEED, profile: "HIGH" },
    ...all.slice(0, 2),
    ...[{ result: larger }, { result: solution }, refused],
    ...[{ result: objective }, { result: solution }, refused],
    ...[{ result: larger }, { result: objective }, { result: solution }, closed({ on: "objective" })],
    ...all.slice(5),
  );
  const [created] = run.lines;
  assert.ok(created?.kind === "created");
  assert.match(willDo(created), /profile HIGH: the model opus, with a medium effort/);
  // CG-25: each size, as another one than that of this launch may be replaced.
  assert.doesNotMatch(willDo(created), /^ {2}models/m);
  const models = { [created.harness]: { small: "mine" } };
  const test = created.settings.test.map((one) => ({
    ...one,
    related: "r {files}",
    fast: "quick",
    share: 5,
  }));
  const settings = { ...created.settings, models, test, off_limits: ["infra/"], index_line: true as const };
  const all_said = willDo({ ...created, settings, models: { ...created.models, small: "mine" } });
  assert.match(all_said, /^ {2}models {6}small: mine, medium: \w+, large: opus$/m);
  assert.match(all_said, /r \{files\}[\s\S]*quick[\s\S]*5%[\s\S]*infra\/[\s\S]*points to the knowledge/);
  assert.match(run.said, /step 6, the runs/);
  assert.deepEqual(run.launched.slice(8, 12), [
    ...["objective 3", "objective 3", "solution 3", "review-analysis 3"],
  ]);
  const before = roundBefore("objective", run.launches[8]?.results ?? {});
  assert.ok(before && "taken" in before && before.taken?.includes("C9"));
  assert.match(run.errors.join("\n"), /C9: this name was given to something else in a round before/);
});

test("CG-32 CG-50 CG-53 CG-54 a roadmap refused three times is made again from the solution, and keeps its names", () => {
  const no = rework({ on: "r01" });
  const back = {
    ...{ ...ASK.fields, direction: "retry", question: null, goes_on_at: "solution" },
    ...{ different: "the file first", settled: [{ finding: "F1", how: "upheld", why: "it is so" }] },
  };
  const played = wave(
    ...[...all.slice(0, 6), no, { result: roadmap }, no, { result: roadmap }, no],
    ...[{ result: { ...ASK, fields: back } }, { result: solution }, { result: PASS }, { result: roadmap }],
    ...[closed({ on: "r01" }), STOP, { result: ASK }],
  );
  assert.match(played.said, /step 4, solution, again: the diagnosis says so/);
  assert.match(played.said, /step 6, the runs/);
  assert.deepEqual(played.launched.slice(10, 16), [
    ...["review-roadmap 3", "diagnosis 1", "solution 1"],
    ...["review-analysis 1", "roadmap 1", "review-roadmap 1"],
  ]);
  const { results: told } = played.launches[11] ?? {};
  assert.deepEqual(told?.stuck?.places, ["findings", "cause", "objective", "solution", "roadmap"]);
  assert.equal(told.stuck.may_replan, false);
  assert.deepEqual(names(told.stuck.open), ["F1"]);
  assert.ok(told.roadmap);
  for (const { now } of played.launches.slice(12, 16))
    assert.match(JSON.stringify(now.directions.at(-1)?.given?.result), /the file first/);
  // What was found, and the names given, are not lost on the way.
  const again = roundBefore("roadmap", played.launches[14]?.results ?? {});
  assert.deepEqual(names(again?.findings), ["F1"]);
  // The large model until the analysis has passed, but for its reader.
  assert.deepEqual(
    played.launches.slice(12, 15).map((one) => one.now.enlarged),
    [true, true, false],
  );
  assert.match(
    pageOf(played),
    /direction taken\n\n- \*\*roadmap, L12: retry, at solution\.\*\* read 3 times/,
  );
});

test("WV-42 SC-11 each run receives its line, what it comes from, and what the runs before did, chose and prove", () => {
  const [asked, wrote] = run("one");
  const choice = {
    ...{ type: "D", id: "D3", text: "Written once", from: ["C4"], principle: 5 },
    set_aside: ["twice"],
  };
  const noted = { type: "F", id: "F1", text: "The name is short", from: [], place: "src/one.js:1" };
  const read = verdict({ statements: [{ ...noted, severity: "noted", status: "open" }] });
  const played = wave(
    ...[...ROADMAP, asked, { ...wrote, result: { ...work(), statements: [choice] } }, { result: read }],
    { result: { ...NOTHING_LEARNT, fields: { operations: [], advice: ["Sort by date first"] } } },
    ...run("two"),
  );
  const received = played.launches
    .slice(7, 14)
    .flatMap(({ results }) => (results.within ? [runText(results.within)] : []));
  assert.equal(received.length, 7);
  for (const text of received.slice(0, 4)) {
    assert.match(
      text,
      /"id":"r01"[\s\S]*"id":"C4"[\s\S]*come[s]? from[\s\S]*"id":"N1"[\s\S]*"id":"D2"[\s\S]*"id":"X1"/,
    );
    assert.doesNotMatch(text, /"id":"(r02|C1|C2)"|Done before|Tests that prove/);
  }
  // The reader of the second run knows which tests of the first one it must find whole.
  for (const text of received.slice(4)) {
    assert.match(text, /"id":"r02"[\s\S]*"id":"C1"[\s\S]*Done before, by r01[\s\S]*The total is rounded/);
    assert.match(text, /It chose:\n\n- \{"text":"Written once","set_aside":\["twice"\]\}/);
    assert.match(text, /left open:\n\n- \{"text":"The name is short"/);
    assert.match(text, /advice[^\n]*neither a fact nor an order[^\n]*\n\n- \{"text":"Sort by date first"\}/);
    assert.match(
      text,
      /never to be weakened[\s\S]*\{"test":"test\/one\.test\.js › the file of one","proves":\["K1 of r01","C4"\]\}/,
    );
  }
  assert.match(pageOf(played, "runs/r01/needs"), /## What this run does of it[\s\S]*\*\*C4\.\*\*/);
});

test("SC-05 CG-53 CG-54 CG-64 CG-91 WV-61 WV-92 a run that does not advance: tried otherwise, asked, answered, stopped again, given up; the others go on", () => {
  const two = inFull("two", [], ["C1"]);
  const plan = two.slice(1, 4);
  // Its test never passes: twice, the maximum in LOW.
  const fails = Array(2).fill({ ...two[4], red: ["the file of two"] });
  const ask = { result: askAt("code") };
  const game = played(
    { what: "wave", need: NEED, takes: ["a"] },
    ...[...FOUR, ...run("one"), ...two.slice(0, 4), ...fails, { result: retry("design") }],
    ...[...plan, ...fails, ask, ...fails, ask],
    ...[...run("three"), ...END],
  );
  assert.deepEqual(
    game.launched.slice(14, 28),
    [
      ...["task 1", "task 2", "diagnosis 1", "design 1", "planning 1", "review-plan 1"],
      // Counted again after the direction, then after the answer.
      ...["task 1", "task 2", "diagnosis 1", "task 1", "task 2", "diagnosis 1"],
      ...["needs 1", "light-work 1"],
    ],
    game.errors.join("\n"),
  );
  assert.match(game.said, /q-2: How many decimals\?[\s\S]*Answered already at this same place: 1\./);
  assert.equal(game.said.match(/Answered already/g)?.length, 1);
  assert.match(game.said, /q-1 is answered: a[\s\S]*q-2 is answered: give-up[\s\S]*r03 begins/);
  assert.match(
    game.said,
    /^Closed, objective partly reached: C2, C4 confirmed; r02 was given up: T1, .*\(q-2\); r04 was not started: it needs r02; not true: C1$/m,
  );
  assert.match(pageOf(game), /- Still to reach: [^\n]*A user gets a file with their invoices/);
});

test("RN-02 a run of a wave may be designed and planned: its names go on after those of the wave", () => {
  const [asked, wrote, read] = run("two");
  const { needs: _, design, planning, "review-plan": pass } = PLAN_OF_RUN;
  const [choice] = design.statements;
  const [first] = planning.statements;
  const fields = { run_form: "full", not_light: "a format", files: [] };
  const plan = [
    { ...Object(asked.result), fields },
    {
      ...design,
      statements: [{ ...choice, id: "D3", from: ["C1", "K1"] }],
      fields: { ...design.fields, answers: [{ check: "K1", how: "a file" }] },
    },
    { ...planning, statements: [{ ...first, from: ["K1", "D3"], files: Object.keys(wrote.files ?? {}) }] },
    pass,
  ].map((result) => ({ result }));
  const own = { ...choice, id: "D4", from: ["D3"] };
  const done = { ...wrote, result: { ...taskOf(), statements: [own] } };
  const played = wave(...[...ROADMAP, ...run("one"), ...plan, done, read, STOP, { result: ASK }]);
  assert.match(played.said, /r03 was given up/);
  assert.equal(played.launches.length, 20);
  assert.match(pageOf(played, "runs/r02/result"), /^Full form/m);
  assert.match(pageOf(played, "runs/r02/design"), /\*\*D3\.[\s\S]*\*\*D4\./);
  const { within } = played.launches[16]?.results ?? {};
  assert.ok(within);
  assert.match(runText(within), /Done before, by r02[\s\S]*It chose:[\s\S]*toLine/);
});

const C2 = (answer: string, place = "src/three.js:1: its name") => observed({ check: "C2", answer, place });
const refuses = (on: string): Told => {
  const [found] = EXAMPLES["review-observation"].statements;
  return { result: { ...EXAMPLES["review-observation"], statements: [{ ...found, on }] } };
};

test("CG-A4 WV-90 SC-11 the closing runs no test, and sees in the last pass that a criterion is false", () => {
  const [asked, wrote, read] = run("three");
  // The last run takes away the test of the first one, and its reader sees nothing.
  const files = { ...wrote.files, "test/one.test.js": null };
  const played = wave(
    ...[...steps(C2_READ), ...run("one"), ...run("two")],
    ...[asked, { ...wrote, files }, read, C2("no"), atFault(null, "C4", "C2")],
  );
  assert.match(played.said, /^Closed, objective partly reached: C1 confirmed; not true: C4, C2$/m);
  assert.equal(
    played.lines.filter((one) => one.kind === "tests-started" && one.scope === "complete").length,
    4,
  );
  assert.match(pageOf(played), /- C4, \*\*false\*\*(.*\n)* {2}- at the end: the script did not see it pass/);
  // WV-66: what its reader said of it is kept, though no run is at fault.
  assert.match(pageOf(played), /no finished run: the name is lost by null[^\n]*: no run added/);
});

const FAULT: Told = atFault("r01", "C2");
const YES: Told = { result: PASS };
const isLate = ({ pages }: Played) => /Defect of/.test(pages.get("wave.md") ?? "");

test("WV-66 CG-52 WV-64 a finished run at fault is repaired by one more, a full one, and the closing is made again", () => {
  // What it restores is cited by its name.
  const fixed = inFull("two", [], ["C2", "r01/K1"]);
  const made = wave(...SHORT, ...ONLY, C2("no"), FAULT, YES, ...fixed, C2("yes"), YES);
  assert.deepEqual(made.errors, []);
  assert.match(
    made.said,
    /fix1 is added: Repair[\s\S]*fix1 begins[\s\S]*step 7[\s\S]*^Closed, objective reached\.$/m,
  );
  assert.deepEqual(made.launched.slice(10, 14), [
    "observation 1",
    "review-observation 1",
    "review-request 1",
    "needs 1",
  ]);
  // Nothing of the closing before is given to the new one.
  assert.equal(roundBefore("observation", made.launches.at(-2)?.results ?? {}), null);
  const { within } = made.launches[13]?.results ?? {};
  assert.ok(within);
  assert.match(
    runText(within),
    /does its line[\s\S]*the name is lost by r01[\s\S]*r01\/result\.md[\s\S]*"id":"r01\/K1"/,
  );
  const page = pageOf(made);
  assert.match(page, /at fault, seen at a closing: \[r01\]/);
  assert.match(page, /## Changes of the plan[^#]*\*\*fix1 added,\*\*/);
  assert.match(pageOf(made, "runs/fix1/result"), /^Full form/m);
  assert.ok(!isLate(made));
});

test("WV-66 no run is added beyond three, after one that failed, for one added, or when nothing depends on the defect", () => {
  const fixed = inFull("two", [], ["C2"]);
  const again = [C2("no"), FAULT, YES, ...fixed];
  // Its check is already true: it has nothing to change.
  const useless = [...again.slice(0, 4), { result: verdict() }];
  const lost = [
    { result: { ...work(), outcome: "handed-back", reason: "it cannot be made" } },
    { result: ASK },
  ];
  const no = [C2("no"), FAULT];
  const cases: [string, Told[], number, RegExp][] = [
    ["beyond three", [...again, ...useless, ...useless, ...no], 3, /3 runs were added already/],
    ["one given up", [C2("no"), FAULT, YES, ...lost, ...no], 1, /fix1 was given up/],
    ["one added", [...again, C2("no"), atFault("fix1", "C2")], 1, /a run added never leads to another one/],
    ["nothing depends", [C2("yes"), atFault("r01")], 0, /no criterion nor test depends on it/],
    ["refused", [...no, rework({ on: undefined })], 0, /its reader refused it/],
  ];
  for (const [what, told, count, why] of cases) {
    const made = wave(...SHORT, ...ONLY, ...told);
    assert.equal(made.lines.filter((one) => one.kind === "statement-written").length, count, what);
    assert.equal(made.launches.length, 10 + told.length, what);
    assert.match(pageOf(made), why, what);
    // The need filed holds the defect: alone, or with the criterion that it leaves false.
    assert.equal(isLate(made), what === "nothing depends", what);
    assert.match(pageOf(made), /not done when it was said\n\n[^#]*the name is lost by/, what);
  }
});

test("WV-66 a defect on which nothing depends stays on the page and is filed, though the closing made again is silent", () => {
  const entry = (breaks: string[], defect: string) => ({ run: "r01", breaks, defect });
  const both = { run_at_fault: [entry(["C2"], "the name is lost"), entry([], "a file stays open")] };
  const named: Told = { result: { ...PASS, fields: both } };
  const fixed = inFull("two", [], ["C2"]);
  const made = wave(...SHORT, ...ONLY, C2("no"), named, YES, ...fixed, C2("yes"), YES);
  assert.match(made.said, /^Closed, objective reached\.$/m);
  assert.match(pageOf(made), /r01: a file stays open: no run added, no criterion nor test depends on it/);
  assert.match(pageOf(made), /Defect of r01: a file stays open/);
  assert.doesNotMatch(pageOf(made), /Defect of r01: the name is lost/);
});

test("WV-66 none is added once the human closes the wave", () => {
  const { lines } = wave(...SHORT, ...ONLY, C2("no"), FAULT, YES);
  const before = lines.slice(
    0,
    lines.findIndex((one) => one.kind === "launch-started" && one.activity === "review-request"),
  );
  const next = (all: readonly (typeof lines)[number][]) => {
    const state = stateAfter(all);
    assert.ok(state);
    return decide(state, resultsOf);
  };
  assert.match(JSON.stringify(next(before)), /review-request/);
  const n = before.length;
  const closes = { ...exampleOf("resumed"), after: "pause", close: "typed" } as const;
  assert.doesNotMatch(
    JSON.stringify(next([...before, lineAt(n + 1, exampleOf("paused")), lineAt(n + 2, closes)])),
    /review-request/,
  );
});

test("CG-15 WV-66 what is false at the closing is given to a finished run, or to none: never left out", () => {
  const made = wave(...SHORT, ...ONLY, C2("no"), YES, atFault("r07", "C1"));
  assert.match(
    made.errors.join("\n"),
    /C2 is false: in the[\s\S]*C1 is not false[\s\S]*r07 is not a finished run/,
  );
});

test("CG-B9 CG-91 a right missing in a run of a wave: given, this run goes on where it was", () => {
  const [asked, ...rest] = ONLY;
  const refused: Told = { tools_refused: [{ to: "run", what: "Bash make" }] };
  const made = wave(...SHORT, asked, refused, ...rest, C2("yes"), { result: PASS });
  assert.match(made.said, /^Closed, objective reached\.$/m);
  assert.equal(made.lines.filter((one) => one.kind === "paused").length, 1);
});

test("CG-B9 WV-91 a right missing at a closing: nothing is left to close, and the page does not say to", () => {
  const refused: Told = { tools_refused: [{ to: "run", what: "Bash make" }] };
  const made = pageOf(wave(...SHORT, ...ONLY, refused, refused));
  assert.match(made, /does not let an agent run \(Bash make\)/);
  assert.doesNotMatch(made, /runizer close/);
});

test("AG-23 a reader never satisfied: what it refuses is not observed, and nothing is asked", () => {
  const round = [C2("yes"), refuses("C2")];
  const played = wave(...SHORT, ...ONLY, ...round, ...round, ...round);
  assert.match(played.said, /^Closed, objective partly reached: C[^;]* confirmed; not observed: C2$/m);
  assert.equal(played.launches.length, 10 + 6);
  assert.match(pageOf(played), /by the readers\n\n(.*\n)* {2}- F1, serious: The button is hidden/);
  const again = roundBefore("observation", played.launches[12]?.results ?? {});
  assert.match(JSON.stringify(again?.findings), /The button is hidden/);
  assert.match(
    pageOf(played),
    /- C2, \*\*not observed\*\*(.*\n)* {2}- at the end: not looked at: its reader refuses the answer: The button is hidden/,
  );
  // What to try is refused: the criteria are not concerned.
  const tried = [C2("yes"), refuses("to_try")];
  assert.match(wave(...SHORT, ...ONLY, ...tried, ...tried, ...tried).said, /^Closed, objective reached\.$/m);
});

test("CG-15 an answer is given for each criterion by reading, with a file that is there", () => {
  const played = wave(...SHORT, ...ONLY, C2("yes", "src/nowhere.js:3: there"), observed());
  const errors = played.errors.join("\n");
  assert.match(errors, /C2: place: starts with a file of the project; found: src\/nowhere\.js/);
  assert.match(errors, /C2 must be answered, once/);
  assert.match(
    played.said,
    /partly reached: C[^;]* confirmed; observation, asked twice, gave a wrong result.*; not observed: C2/,
  );
});

test("WV-91 nothing blocks a closing: what stops there leaves the criteria not observed", () => {
  const back = { ...EXAMPLES.observation, outcome: "handed-back", reason: "no eyes", fields: {} };
  for (const [answer, why] of [
    [{ status: 429 }, "the harness is unavailable"],
    [{ result: back }, "observation: handed back: no eyes"],
  ] as const) {
    const played = wave(...SHORT, ...ONLY, answer);
    assert.match(played.said, new RegExp(`partly reached: C[^;]* confirmed; ${why}; not observed: C2`), why);
    assert.equal(played.launches.length, 11, why);
    assert.match(played.said, /then that of the closing/);
  }
});

test("WV-90 no run is done: no agent looks at a project that has not changed", () => {
  const [asked] = run("one");
  const no = { result: { ...work(), outcome: "handed-back", reason: "it cannot be made" } };
  const played = wave(...steps(C2_READ), asked, no, { result: ASK });
  assert.match(
    played.said,
    /objective not reached: r01 was given up.*; not true: C1, C4; not observed: C2$/m,
  );
  assert.equal(played.launches.length, 10);
});

test("CG-CA CG-C3 WV-97 the page leads from each criterion to its runs and its proof, or says which is missing", () => {
  const [asked, wrote] = run("two");
  const no = { ...wrote, result: { ...work(), outcome: "handed-back", reason: "it cannot be made" } };
  const [last, wrote_last, read] = run("three");
  const D3 = { type: "D", id: "D3", text: "Once", from: ["C2"], principle: 5, set_aside: [] };
  const free = { ...cut, statements: cut.statements.map((one) => ({ ...one, after: [] })) };
  const played = wave(
    ...[...steps(C2_READ, free), ...run("one"), asked, no, { result: ASK }, last],
    ...[{ ...wrote_last, result: { ...work(), statements: [D3] } }, read, C2("yes"), { result: PASS }],
  );
  const said = pageOf(played);
  const about = (id: string) => said.split(new RegExp(`^- ${id}, `, "m"))[1]?.split("\n- ")[0] ?? "";
  assert.match(
    about("C4"),
    /^\*\*confirmed\*\*[\s\S]*by \[r01\]\(runs\/r01\/result\.md\), done: K1 yes\n[\s\S]*the script saw it pass/,
  );
  assert.match(
    about("C1"),
    /^\*\*not reached\*\*[\s\S]*by \[r02\][^\n]*, given up: K1 not yet\n[\s\S]*did not see it pass/,
  );
  assert.match(about("C2"), /^\*\*confirmed\*\*[\s\S]*judged by an agent \(L19\), .* \(L20\)/);
  assert.doesNotMatch(said, /Not proven by a test/);
  assert.match(
    said,
    /not confirmed\n\n( *- .*\n)+- \[r03\]\(runs\/r03\/result\.md\): 1 in \[design\]\(runs\/r03\/design\.md\)/,
  );
  assert.match(said, /^- \[r03\]\(.*\): .* tokens read/m);
  assert.doesNotMatch(said, /\| L(8|15) \|/);
  // Every link of every page leads to a page, or to the journal.
  const links = [...played.pages].flatMap(([name, text]) =>
    [...text.matchAll(/\]\(([^)]+)\)/g)].map((link) => join(dirname(name), link[1] ?? "")),
  );
  assert.ok(played.pages.size > 1 && links.length > 0);
  assert.deepEqual(
    links.filter((path) => path !== "journal.jsonl" && !played.pages.has(path)),
    [],
  );
  // The page of a run begins with what it promised.
  assert.match(pageOf(played, "runs/r01/result"), /proof\n\n- \*\*C4\. .*\n {2}- K1\. /);
});

test("CG-AH the time of the tests of a wave ends on the pass that it keeps, not on that of work put back", () => {
  const [asked, wrote] = run("two");
  const back = { result: { ...verdict(), outcome: "handed-back", reason: "no eyes", statements: [] } };
  const played = wave(...steps(C2_READ), ...run("one"), asked, wrote, back, { result: ASK });
  assert.match(pageOf(played), /^All the tests: .*; 1 name more\.$/m);
});

test("WV-26 KN-33 a choice against what the human confirmed is asked, and their answer holds until the end", () => {
  const { statements } = solution;
  const against = (one: object) => ({ ...one, against: ["domain/refund: it says 14 days"] });
  const goes = {
    result: { ...solution, statements: statements.map((one) => ("principle" in one ? against(one) : one)) },
  };
  const game = (by: string, ...takes: string[]) =>
    ({ what: "wave", need: NEED, takes, items: [{ id: "domain/refund", verified: [{ by }] }] }) as const;
  const before = all.slice(0, 3);
  const sure = "human:operator";
  const stands = played(game(sure, "change"), ...before, goes, goes, { result: PASS });
  assert.match(
    stands.said,
    /confirmed. Which one stands\?\nWhy: solution: .*`domain\/refund` .*it says 14 days/,
  );
  assert.deepEqual(stands.launched.slice(3, 6), ["solution 1", "solution 1", "review-analysis 1"]);
  // Their yes is to the choice that they read, not to another one against the same item.
  const other = {
    result: {
      ...goes.result,
      statements: goes.result.statements.map((one) =>
        "principle" in one ? { ...one, text: "Another way" } : one,
      ),
    },
  };
  const twice = played(game(sure, "change", "change"), ...before, goes, other, other, { result: PASS });
  assert.deepEqual(
    twice.launched.slice(3, 7),
    [..."111"].map(() => "solution 1").concat("review-analysis 1"),
  );
  // Kept, it is not to be named again.
  const keeps = played(game(sure, "keep"), ...before, goes, goes, all[3] ?? {}, { result: PASS });
  assert.match(keeps.errors.join(), /domain\/refund: the human keeps it \(q-1\)/);
  assert.equal(keeps.launched[6], "review-analysis 1");
  // What a process checked is no word of theirs.
  assert.equal(played(game("process:x"), ...before, goes, { result: PASS }).launched[4], "review-analysis 1");
});
