import assert from "node:assert/strict";
import { test } from "node:test";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import {
  type Activity,
  decide,
  isInVain,
  judge,
  judgeStep,
  type Line,
  type LineContent,
  type LineOf,
  saidBy,
  stopsHere,
} from "../../src/domain/index.ts";
import { exampleOf, ONE_OF_EACH } from "../tools/lines.ts";
import { ASK, NOWHERE } from "../tools/results.ts";
import { after } from "../tools/state.ts";

const created: LineContent = { ...exampleOf("created"), what: "wave" };
const moves = (from: string, to: string, more: object = {}): LineContent =>
  ({ kind: "state", of: "wave", from, to, why: "x", ...more }) as LineOf<"state">;
const first = moves("not-started", "analysing", { step: 1 });
const launched = { ...exampleOf("launch-started"), activity: "findings" } as const;
const by = (activity: Activity, launch = "L1"): LineContent[] => [
  { ...launched, activity, launch },
  { ...exampleOf("launch-ended"), launch },
  { ...exampleOf("changed"), launch },
  { ...exampleOf("judged"), launches: [launch], passed: true, errors: [] },
  { ...exampleOf("accepted"), activity, launch },
];
const found = by("findings");
const step = (step: number) => moves("analysing", "analysing", { step });
const toTheEnd = [
  ...[first, ...found, step(2), ...by("cause", "L2"), step(3), ...by("objective", "L3"), step(4)],
  ...[...by("solution", "L4"), ...by("review-analysis", "L5"), step(5), ...by("roadmap", "L6")],
  ...by("review-roadmap", "L7"),
];
const closing = moves("analysing", "closing");

test("WV-10 FM-56 a wave takes no move that its table does not hold", () => {
  assert.equal(after(created, first, launched)?.launch?.started.activity, "findings");
  const closed = moves("closing", "closed", { result: "not-reached" });
  assert.equal(after(created, first, closing, closed)?.state, "closed");
  const redone = after(created, ...toTheEnd, step(5));
  assert.ok(redone?.what === "wave" && redone.readings === 1 && !redone.accepted.roadmap);
  const stuck = moves("analysing", "analysing", { step: 5, phase: "diagnosis" });
  const { fields } = ASK;
  const said = { ...ASK, fields: { ...fields, direction: "retry", goes_on_at: "objective", question: null } };
  const number = after(created, ...toTheEnd)?.launches ?? 0;
  const saying = (launch: string) =>
    by("diagnosis", launch).map((one) => (one.kind === "accepted" ? { ...one, result: said } : one));
  const direction = saying(`L${number + 1}`);
  const turned = after(created, ...toTheEnd, stuck, ...direction, step(3));
  assert.ok(turned?.what === "wave" && turned.enlarged && turned.readings === 0 && turned.step === 3);
  assert.deepEqual(Object.keys(turned.accepted), ["findings", "cause"]);
  const REFUSED: [string, LineContent[]][] = [
    ["a step before it starts", [launched]],
    ["the second step first", [moves("not-started", "analysing", { step: 2 })]],
    ["the next step without a result", [first, moves("analysing", "analysing", { step: 2 })]],
    ["the agent of another step", [first, { ...launched, activity: "cause" }]],
    ["the agent of a run", [first, { ...launched, activity: "needs" }]],
    ["closed without its closing", [first, moves("analysing", "closed", { result: "not-reached" })]],
    ["closed without its result", [first, closing, moves("closing", "closed")]],
    ["an agent during the closing", [first, closing, launched]],
    ["anything after its end", [first, closing, closed, moves("closed", "closing")]],
    ["a step after its end", [first, ...found, closing, closed, moves("closed", "analysing", { step: 2 })]],
    ["the state of a run", [{ ...first, of: "run" } as LineContent]],
    ["a step after its closing", [first, ...found, closing, moves("closing", "analysing", { step: 2 })]],
    ["created twice", [created]],
    ["back to a step without its reader", [first, ...found, step(1)]],
    ["back from the roadmap to the analysis", [...toTheEnd, step(3)]],
    ["a diagnosis of something else", [first, { ...stuck, step: 1, of: "run" } as LineContent]],
    ["a diagnosis of another step", [first, { ...stuck, step: 2 } as LineContent]],
    ["back without a direction", [...toTheEnd, stuck, step(3)]],
    [
      "further than where it stopped",
      [first, { ...stuck, step: 1 } as LineContent, ...saying("L1"), step(2)],
    ],
  ];
  for (const [what, lines] of REFUSED)
    assert.throws(() => after(created, ...lines), /is impossible while the wave is/, what);
});

test("WV-10 WV-40 WV-69 FM-08 the runs of a wave: one at a time, once each, and the numbers go on", () => {
  const roadmap = [...toTheEnd, moves("analysing", "supervising")];
  const begins = (run: string, commit = "c1") =>
    ({ ...exampleOf("state"), run, commit, why: "its-turn" }) as LineOf<"state">;
  const ends = (to: "done" | "given-up") =>
    ({ kind: "state", of: "run", from: "running", to, why: "x" }) as LineOf<"state">;
  const needs = by("needs", "L8");
  const code = { kind: "state", of: "run", from: "running", to: "running", phase: "code", why: "x" } as const;
  const writes = by("light-work", "L8").slice(0, 3);
  const left = [begins("r01"), code, ...writes, ends("given-up")];
  const put_back = { kind: "noted", what: "put-back", text: "x" } as const;
  assert.doesNotThrow(() => after(created, ...roadmap, ...left, put_back, begins("r02")));
  assert.doesNotThrow(() => after(created, ...roadmap, begins("r01"), ends("given-up"), begins("r02")));
  const state = after(created, ...roadmap, begins("r01"), ...needs, ends("done"), begins("r02", "c2"));
  assert.ok(state?.what === "wave");
  const [first_run, second_run] = state.runs;
  assert.deepEqual([state.launches, second_run?.launches, first_run?.state], [8, 8, "done"]);
  assert.equal(second_run?.created.repositories.main.commit, "c2");
  assert.match(second_run?.created.id ?? "", /-91bd-r02$/);
  assert.ok(!second_run?.accepted.needs && first_run?.accepted.needs);
  // After a partial pass, the next run is still compared with the last complete one (RN-51).
  const pass = (tests: string, scope: "complete" | "partial"): LineContent[] => [
    { ...exampleOf("tests-started"), tests, scope, names: [] },
    { ...exampleOf("tests-ended"), tests, problem: null, known: { red: [], unstable: [] } },
  ];
  const coded = [...pass("P1", "complete"), code, ...by("light-work", "L8"), ...pass("P2", "partial")];
  const third = after(created, ...roadmap, begins("r01"), ...coded, ends("done"), begins("r02"));
  assert.equal(third?.what === "wave" && third.runs[1]?.departure, "P1");
  const ending = [...roadmap, moves("supervising", "closing")];
  const again = moves("closing", "closing", { why: "rework" });
  const closed = moves("closing", "closed", { result: "partly" });
  const false_one = { ...exampleOf("checked"), check: "C1", answer: "no" } as const;
  const nothing = { kind: "noted", what: "not-observed", text: "x" } as const;
  const looked = [...by("observation", "L8"), ...by("review-observation", "L9")];
  const second = after(created, ...ending, ...looked, again);
  assert.ok(second?.what === "wave" && second.readings === 1 && !second.accepted.observation);
  const asked: LineOf<"question-opened"> = {
    ...{ ...exampleOf("question-opened"), run: "r02", phase: "roadmap", cause: "undo" },
    action: { command: "./remove", in: ".", target: "the store" },
  };
  const refuses: LineContent = {
    ...{ ...exampleOf("question-closed"), question: asked.question, option: "give-up" },
  };
  const said_no = [...toTheEnd, asked, refuses, moves("analysing", "supervising")];
  assert.doesNotThrow(() => after(created, ...said_no, begins("r01")));
  const REFUSED: [string, LineContent[]][] = [
    ["a run whose action had a no: its answer would be taken for a yes", [...said_no, begins("r02")]],
    ["before the end of the roadmap", [...toTheEnd.slice(0, -1), moves("analysing", "supervising")]],
    ["a run before the runs", [...toTheEnd, begins("r01")]],
    ["two runs at a time", [...roadmap, begins("r01"), begins("r02")]],
    ["a run done again", [...roadmap, begins("r01"), ends("done"), begins("r01")]],
    ["a run after one that left files", [...roadmap, ...left, begins("r02")]],
    ["closed while a run moves", [...roadmap, begins("r01"), moves("supervising", "closing")]],
    ["a run without its commit", [...roadmap, { ...begins("r01"), commit: undefined } as LineOf<"state">]],
    ["a number given again", [...roadmap, begins("r01"), ...by("needs", "L1")]],
    ["who looks at the end, before the end", [...roadmap, ...by("observation", "L8")]],
    ["closed during a launch", [...ending, ...by("observation", "L8").slice(0, 1), closed]],
    [
      "reached, against a criterion",
      [...ending, false_one, moves("closing", "closed", { result: "reached" })],
    ],
    ["answered during a launch", [...ending, ...by("observation", "L8").slice(0, 1), false_one]],
    ["looked at after it was given up", [...ending, nothing, ...by("observation", "L8")]],
    ["looked at again without its reader", [...ending, ...by("observation", "L8"), again]],
    ["nothing observed, before the end", [...roadmap, nothing]],
    ["back to the steps", [...roadmap, moves("supervising", "analysing", { step: 5 })]],
    ["a run after the closing", [...roadmap, moves("supervising", "closing"), begins("r01")]],
  ];
  for (const [what, lines] of REFUSED)
    assert.throws(() => after(created, ...lines), /is impossible while the (wave|run) is/, what);
});

test("CG-A3 the tests are for before the first agent, and a criterion is looked for once the objective is accepted", () => {
  const {
    "tests-started": started,
    "tests-ended": ended,
    checked,
  } = Object.fromEntries(ONE_OF_EACH.map((one) => [one.kind, one]));
  assert.ok(started && ended && checked);
  const refused = (...lines: LineContent[]) =>
    assert.throws(() => after(created, ...lines), /is impossible while the wave is/);
  assert.equal(after(created, first, started, ended)?.what, "wave");
  refused(started);
  refused(first, ended);
  refused(first, ...found, started);
  refused(first, checked);
  const objective = [first, ...found, step(2), ...by("cause", "L2"), step(3), ...by("objective", "L3")];
  const seen = after(created, ...objective, checked);
  assert.deepEqual(seen?.what === "wave" && Object.keys(seen.checks).length, 1);
  refused(...objective.slice(0, -1), checked);
  const read = [step(4), ...by("solution", "L4"), ...by("review-analysis", "L5")];
  const kept = (back: number) => {
    const state = after(created, ...objective, checked, ...read, step(back));
    return state?.what === "wave" && Object.keys(state.checks).length;
  };
  // The criteria that a rework may change are looked for again.
  assert.deepEqual([kept(5), kept(4), kept(3), kept(1)], [1, 1, 0, 0]);
  refused(...objective, ...read, checked);
  // Without a pass on these files, its test is run alone (RN-11).
  const alone = { ...exampleOf("tests-started"), scope: "check" } as const;
  assert.equal(after(created, ...objective, alone, ended)?.tests?.ended?.kind, "tests-ended");
});

test("CG-AG only a pass that proved something says how long the tests take, from the wave to its runs and back", () => {
  const pass = (tests: string, duration_ms: number, problem: string | null): LineContent[] => [
    { ...exampleOf("tests-started"), tests },
    { ...exampleOf("tests-ended"), tests, duration_ms, problem },
  ];
  const [begins, ends] = pass("P1", 9, null);
  const known = [begins, { ...ends, known: { red: [], unstable: [] } }] as LineContent[];
  const lasted = (...lines: LineContent[]) => {
    const state = after(created, first, ...known, ...toTheEnd.slice(1), ...lines);
    return state?.what === "wave" && [state, state.runs.at(-1)].map((one) => one?.whole?.pass.duration_ms);
  };
  const run: LineContent[] = [
    moves("analysing", "supervising"),
    { ...exampleOf("state"), run: "r01", commit: "c1", why: "its-turn" },
  ];
  assert.deepEqual(lasted(...run), [9, 9]);
  assert.deepEqual(lasted(...run, ...pass("P2", 1, "tests are red: a")), [9, 9]);
  // Until it is done, what it changed may be put back.
  assert.deepEqual(lasted(...run, ...pass("P2", 20, null)), [9, 20]);
  const changed = moves("analysing", "closing", { untested: true });
  assert.equal(after(created, first, ...known, changed)?.complete, null);
});

test("CG-A8 a red test that a run has repaired counts for the next runs; not if this run was given up", () => {
  const known = { red: ["old", "older"], unstable: ["moody"] };
  const pass = (tests: string, more: object): LineContent[] => [
    { ...exampleOf("tests-started"), tests },
    { ...exampleOf("tests-ended"), tests, ...more } as LineContent,
  ];
  const begins = (run: string) =>
    ({ ...exampleOf("state"), run, commit: "c1", why: "its-turn" }) as LineContent;
  const next = (to: "done" | "given-up") => {
    const ends = { kind: "state", of: "run", from: "running", to, why: "x" } as LineContent;
    const steps = [...toTheEnd.slice(1), moves("analysing", "supervising"), begins("r01")];
    const lines = [
      first,
      ...pass("P1", { known }),
      ...steps,
      ...pass("P2", { fixed: ["old"] }),
      ends,
      begins("r02"),
    ];
    const state = after(created, ...lines);
    return state?.what === "wave" ? state.runs.at(-1)?.known : null;
  };
  assert.deepEqual(next("done"), { ...known, red: ["older"] });
  assert.deepEqual(next("given-up"), known);
});

test("CG-29 a reader of a wave closes only what was found before", () => {
  const { statements, ...review } = EXAMPLES["review-roadmap"];
  const closed = {
    ...review,
    outcome: "pass",
    statements: statements.map((one) => ({ ...one, status: "closed" })),
  };
  const first = judge("review-roadmap", closed, {}, NOWHERE);
  assert.match("errors" in first ? first.errors.join() : "", /F1: status: closed, though/);
  const read = judgeStep("review-roadmap", EXAMPLES["review-roadmap"]);
  assert.ok("returned" in read);
  const earlier = { "review-roadmap": read.returned };
  assert.ok("returned" in judge("review-roadmap", closed, { earlier }, NOWHERE));
});

test("CG-42 a finding still open keeps the statement that it was on, even taken out since", () => {
  const review = EXAMPLES["review-analysis"];
  const [asked] = review.statements;
  const on = (name: string) => ({ ...review, statements: [{ ...asked, on: name }] });
  const read = judgeStep("objective", EXAMPLES.objective);
  assert.ok("returned" in read);
  assert.ok(
    "returned" in judge("review-analysis", on("C1"), { earlier: { objective: read.returned } }, NOWHERE),
  );
  assert.ok("errors" in judge("review-analysis", on("C1"), {}, NOWHERE));
});

test("CG-14 CG-24 WV-51 what stopped a run does not stop the wave, but a commit that is not what was verified", () => {
  const its_own = [
    ...["malformed", "no-result", "handed-back", "not-light", "task-failed", "not-verified"],
    ...["tests-not-green", "check-not-seen", "commit-refused", "foreign-changed", "too-many-files"],
    ...["check-not-run", "one-test-not-run", "one-test-not-seen", "change-not-seen"],
  ];
  const others = ["changed-since", "commit-changed"];
  const { statements } = EXAMPLES.roadmap;
  const free = { ...EXAMPLES.roadmap, statements: statements.map((one) => ({ ...one, after: [] })) };
  const read = judgeStep("roadmap", free);
  assert.ok("returned" in read);
  const next = (why: string, changed: object | null) => {
    const code = {
      kind: "state",
      of: "run",
      from: "running",
      to: "running",
      phase: "code",
      why: "x",
    } as const;
    const begins = { ...exampleOf("state"), run: "r01", commit: "c1", why: "its-turn" } as LineOf<"state">;
    const wrote = [
      { ...launched, activity: "light-work", launch: "L8", may_change: true },
      { ...exampleOf("launch-ended"), launch: "L8" },
      { ...exampleOf("changed"), launch: "L8", ...changed },
    ] as LineContent[];
    const ends = { kind: "state", of: "run", from: "running", to: "given-up", why, subject: "x" } as const;
    const start = [...toTheEnd, moves("analysing", "supervising"), begins];
    const state = after(created, ...start, ...(changed ? [code, ...wrote] : []), ends);
    assert.ok(state);
    const action = decide(state, () => ({ roadmap: read.returned }));
    return action?.do === "write" ? "closes" : action?.do;
  };
  const one = { yours: [], files: [{ path: "a", how: "added" }], count: 1 };
  for (const why of its_own) {
    assert.equal(next(why, null), "begin", why);
    assert.equal(next(why, one), "put-back", why);
  }
  for (const why of others) assert.equal(next(why, one), "closes", why);
});

test("CG-A0 CG-CA what a pass says of a test: at the end, a red one of the same name is enough", () => {
  const pass = (passed: string[], failed: string[]) => ({ passed, failed, words: "" });
  const said = (passed: string[], failed: string[] = []) =>
    [false, true].map((end) => saidBy(pass(passed, failed), "a", end));
  assert.deepEqual(said(["a"]), ["already-true", "yes"]);
  assert.deepEqual(said(["b"]), ["not-yet", "no"]);
  assert.deepEqual(said(["a"], ["a"]), ["already-true", "no"]);
  assert.deepEqual(said([]), ["not-yet", "cannot-tell"]);
});

test("CG-15 AG-23 the place of a yes is a file that is there, and a serious finding names what it refuses", () => {
  const { objective } = EXAMPLES;
  const read = judgeStep("objective", objective);
  assert.ok("returned" in read);
  const before = { objective: read.returned };
  const errors = (activity: Activity, value: object) => {
    const judged = judge(activity, value, before, {
      ...NOWHERE,
      textOf: (path) => (path === "a b.js" ? "1\n2" : NOWHERE.textOf(path)),
    });
    return "errors" in judged ? judged.errors.join() : "";
  };
  const at = (place: string) =>
    errors("observation", {
      ...EXAMPLES.observation,
      fields: { answers: [{ check: "C2", answer: "yes", place }], to_try: [] },
    });
  for (const place of [
    "src/total.js",
    "`src/total.js:1`: it",
    "src/total.js: it",
    "src/total.js, line 1",
    "a b.js:2-3",
  ])
    assert.equal(at(place), "", place);
  for (const place of ["nowhere.js", "src/total.js:9", "the page"])
    assert.match(at(place), /C2: place/, place);
  const review = EXAMPLES["review-observation"];
  const on = (name: string) =>
    errors("review-observation", { ...review, statements: [{ ...review.statements[0], on: name }] });
  assert.deepEqual([on("C2"), on("to_try")], ["", ""]);
  assert.match(on("C1"), /F1: on: C1; one of: C2, to_try/);
});

test("WV-90 a criterion is in vain only if some runs promise it, and none of them is done", () => {
  const run = (id: string, state: string) => ({ within: { run: id }, state });
  const promises = (...ids: string[]) => ids.map((id) => ({ id, from: ["C1"] }));
  const vain = (runs: object[], promised: object[]) =>
    isInVain({ runs } as never, { roadmap: { statements: { r: promised } } } as never, "C1");
  const [done, lost] = [run("r01", "done"), run("r02", "given-up")];
  assert.equal(vain([done, lost], promises("r01", "r02")), false);
  assert.equal(vain([done, lost], promises("r02", "r03")), true);
  assert.equal(vain([done, lost], []), false);
});

test("CG-91 the stops at one place are counted, those of a wait for the harness left out", () => {
  const paused = exampleOf("paused");
  const resumed = exampleOf("resumed");
  const busy = { ...paused, reason: "harness-unavailable" };
  const count = (...all: object[]) => stopsHere(all.map((one, n) => ({ n, at: "", ...one }) as Line));
  assert.equal(count(paused, resumed, resumed), 2);
  assert.equal(count(paused, resumed, busy, resumed), 1);
  assert.equal(count(paused, resumed, exampleOf("accepted"), resumed), 1);
});
