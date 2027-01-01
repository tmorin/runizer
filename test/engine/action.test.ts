// What cannot be undone: the human says yes before the code, the script does it once all the rest is verified, then looks (RN-45, RN-46). In memory: a
// command gives what it announced once the file that it names is there.
import assert from "node:assert/strict";
import { test } from "node:test";
import { actionsText } from "../../src/agents/index.ts";
import { actionsOfPlan } from "../../src/domain/index.ts";
import { statusOf } from "../../src/report/index.ts";
import { type Played, played, type Told } from "../tools/player.ts";
import {
  askAt,
  FILES,
  I1,
  K3,
  NEED,
  PLAN_OF_RUN,
  planWithAction,
  retry,
  task,
  verdict,
} from "../tools/results.ts";
import { inFull, PASS, steps } from "../tools/wave.ts";

const PLAN = planWithAction();
const plan = (action: object = I1): Told[] =>
  Object.values(planWithAction(K3, action)).map((result) => ({ result }));
const CODE: readonly Told[] = [{ result: task(), files: FILES }, { result: task() }, { result: verdict() }];

/** What was seen and asked, in order, from the first code on. */
const after = ({ lines }: Played): string[] =>
  lines
    .slice(lines.findIndex((one) => one.kind === "state" && one.to === "running" && one.phase === "code"))
    .flatMap((one) => {
      if (one.kind === "tests-started") return [one.scope === "command" ? `${one.names[0]}?` : one.scope];
      if (one.kind === "launch-started") return [one.activity];
      if (one.kind === "action-started") return [one.action.command];
      return one.kind === "question-opened" ? [`${one.cause}: ${one.phase}`] : [];
    });

const OTHER = { ...FILES, "src/total.js": `${FILES["src/total.js"]}// again\n` };
const REPAIRED = [{ result: retry("code") }, { result: task(), files: OTHER }, { result: verdict() }];
const asked = ({ lines }: Played): string[] =>
  lines.flatMap((one) => (one.kind === "question-opened" ? [one.asks] : []));
const executions = ({ lines }: Played) => lines.filter((one) => one.kind === "action-started").length;

test("RN-35 RN-45 RN-46 CG-A3 the yes is asked before any code; the action is done last, once, and only then looked at", () => {
  // The clock alone would say a partial pass.
  const clock = { launch: 100, tests: 9000 };
  const run = played({ takes: ["yes"], gives: ["out/gone"], clock, remembers: true }, ...plan(), ...CODE);
  const question = run.lines.findIndex((one) => one.kind === "question-opened");
  const code = run.lines.findIndex((one) => one.kind === "launch-started" && one.activity === "task");
  assert.ok(question > 0 && question < code, run.errors.join("\n"));
  assert.deepEqual(after(run), [
    ...["task", "check", "task", "check"],
    ...["complete", "verification", "./remove old", "K3?", "retrospective"],
  ]);
  assert.match(
    run.said,
    /: This cannot be undone\. May the script run it\?\n {2}Command: \.\/remove old\n {2}Folder: {2}the top of the project\n {2}Target: {2}the store of the shop\nWhy: I1 of the plan: The old column is removed\. No other way: the law says to remove it/,
  );
  assert.match(
    run.pages.get("result.md") ?? "",
    /^\*\*Done\.\*\*.*\n\n- \*\*Allowed by the human[\s\S]*- \*\*Run by the script at 2026-12-27 10:00 UTC, and not to be undone: done/m,
  );
  // Refused: no code is paid for.
  const never = played({ takes: ["give-up"] }, ...plan(), ...CODE);
  assert.ok(!never.launched.some((one) => one.startsWith("task")));
  assert.match(never.pages.get("result.md") ?? "", /Not done, as far as is known/);
});

test("CG-65 what failed, or has no line of its end, is never run again by itself: a yes for each execution", () => {
  for (const [exit, why] of [
    [3, /ended with 3/],
    [null, /could not start, or was killed/],
    ["cut", /nothing says how it ended/],
  ] as const) {
    const game = { gives: ["out/half", "out/gone"], exits: [exit] };
    const again = played({ ...game, takes: ["yes", "again"] }, ...plan(), ...CODE);
    assert.match(again.said, why);
    assert.match(again.said, /Is it to be done again\?[\s\S]*Done\./, again.errors.join("\n"));
    assert.equal(executions(again), 2);
    const by_hand = played({ ...game, takes: ["yes", "done"] }, ...plan(), ...CODE);
    assert.match(by_hand.said, /Done\./);
    const left = played({ ...game, takes: ["yes"] }, ...plan(), ...CODE);
    // Given up: the first line says what was done of it.
    assert.match(
      left.pages.get("result.md") ?? "",
      /^\*\*Given up:\*\*.*\n\n- \*\*Allowed[\s\S]*- \*\*Run by the script at /m,
    );
    assert.deepEqual([executions(by_hand), executions(left)], [1, 1]);
  }
});

test("CG-B3 FM-09 status says that the action moves, and under its question what it printed, or that it is not on this machine", () => {
  const { lines } = played({ takes: ["yes"], exits: [3] }, ...plan(), ...CODE);
  const upTo = (kind: string) => lines.slice(0, lines.findLastIndex((one) => one.kind === kind) + 1);
  const seen = { id: "x", defect: null, words: "" };
  assert.match(
    statusOf({ ...seen, lines: upTo("action-started"), works: true }),
    /Moving: what cannot be undone, since 10:00:00, .*\.\/remove old\. A pause waits/,
  );
  assert.match(
    statusOf({ ...seen, lines: upTo("action-started"), works: true, left: ["12", "13"] }),
    /To end it: kill 12 13\./,
  );
  const asks = { ...seen, lines: upTo("question-opened"), works: false };
  assert.match(statusOf({ ...asks, printed: "a\nno right" }), /printed:\n {2}a\n {2}no right\n/);
  assert.match(statusOf({ ...asks, printed: null }), /What it printed is not there/);
});

test("RN-46 what was done and did not give what was announced is asked: no diagnosis, no repair, no other execution", () => {
  const run = played({ takes: ["yes", "done"], gives: ["out/half", "out/gone"] }, ...plan(), ...CODE);
  assert.deepEqual(after(run).slice(-5), [
    ...["./remove old", "K3?", "undo: verification", "K3?", "retrospective"],
  ]);
  assert.match(run.said, /K3 is not true though I1 is done/);
  assert.doesNotMatch(asked(run)[1] ?? "", /the script runs/);
  assert.ok(!run.launched.some((one) => one.startsWith("diagnosis")));
});

test("RN-45 what was done is asked about again once files changed after it, and only then", () => {
  const seen = (run: Played) => after(run).filter((one) => /undo|K3|remove/.test(one));
  const given = { gives: ["out/gone"], hooks: ["refuses"] } as const;
  for (const said of ["done", "again"]) {
    const run = played({ ...given, takes: ["yes", said] }, ...plan(), ...CODE, ...REPAIRED);
    assert.match(run.said, /Done\./, run.errors.join("\n"));
    const last = said === "again" ? ["./remove old", "K3?"] : ["K3?"];
    assert.deepEqual(seen(run), ["./remove old", "K3?", "undo: verification", ...last]);
    // Who repairs is told that it is done; who wrote the code before was told that it was not.
    const told = run.launches
      .filter(({ activity }) => activity === "task")
      .map(({ now, results }) => actionsText(now.what === "run" ? actionsOfPlan(now, results) : []));
    assert.match(told[0] ?? "", /^The script does this, with the yes of the human, once/);
    assert.match(told[2] ?? "", /^This is done already/);
  }
  // The human put right what refuses: the same files are verified again.
  const back = [{ result: askAt("verification") }, { result: verdict() }];
  const same = played({ ...given, takes: ["yes", "a"] }, ...plan(), ...CODE, ...back);
  assert.match(same.said, /Done\./, same.errors.join("\n"));
  assert.deepEqual(seen(same), ["./remove old", "K3?", "K3?"]);
});

test("CG-65 a yes not used yet is for one command, folder and target: in another plan, one letter changed is asked again, other words are not", () => {
  for (const [action, questions] of [
    [{ ...I1, text: "No old column is left" }, 1],
    [{ ...I1, command: "./remove olD" }, 2],
    [{ ...I1, in: "src" }, 2],
    [{ ...I1, target: "the store of the shops" }, 2],
  ] as const) {
    const run = played(
      { takes: ["yes", "yes"], gives: ["out/gone"] },
      ...[...plan(), {}, {}, { result: retry("planning") }, ...plan(action).slice(2), ...CODE],
    );
    assert.match(run.said, /Done\./, run.errors.join("\n"));
    assert.deepEqual([asked(run).length, executions(run)], [questions, 1], JSON.stringify(action));
    const done = run.lines.find((one) => one.kind === "action-started");
    assert.deepEqual(done?.action, { command: action.command, in: action.in, target: action.target });
  }
});

test("RN-46 a check that is wrong is corrected at the needs once the human says so, and the action stays done", () => {
  const see = { ...K3.see, command: "cat out/half" };
  const [, ...others] = plan();
  const right = {
    result: planWithAction({ ...K3, see }).needs,
  };
  const run = played(
    { takes: ["yes", "check"], gives: ["out/half"] },
    ...[...plan(), ...CODE, right, ...others, ...CODE],
  );
  assert.match(run.said, /Done\./, run.errors.join("\n"));
  assert.equal(after(run).filter((one) => one.startsWith("undo")).length, 1);
});

test("RN-45 a run that is only an action has no task; nothing is asked when all was already true", () => {
  const K_TRUE = { ...PLAN_OF_RUN.needs.statements[3] };
  const only = [PLAN.needs, PLAN.design, { ...PLAN.planning, statements: [I1] }, PLAN["review-plan"]].map(
    (result) => ({ result }),
  );
  const needs = {
    result: { ...PLAN_OF_RUN.needs, statements: [...PLAN_OF_RUN.needs.statements.slice(0, 2), K_TRUE, K3] },
  };
  const answers = ["K2", "K3"].map((check) => ({ check, how: "so" }));
  const design = {
    result: { ...PLAN_OF_RUN.design, statements: [], fields: { ...PLAN_OF_RUN.design.fields, answers } },
  };
  const told = [needs, design, ...only.slice(2)];
  const run = played({ takes: ["yes"], gives: ["out/gone"] }, ...told, { result: verdict() });
  assert.deepEqual(after(run), ["verification", "./remove old", "K3?", "retrospective"]);
  assert.match(run.pages.get("result.md") ?? "", /^\*\*Done\.\*\*/m);
  const there = { ...K3, see: { ...K3.see, command: "cat src/total.js" } };
  const already = {
    result: { ...needs.result, statements: [...needs.result.statements.slice(0, 3), there] },
  };
  const nothing = played({}, already, ...told.slice(1), { result: verdict() });
  assert.ok(!nothing.lines.some((one) => one.kind === "question-opened"));
});

test("CG-A2 RN-45 a criterion of the wave that only the action makes true waits for it too", () => {
  const see = { command: "cat out/gone", expects: { exit: 0 }, harmless: true };
  const [needs, design, planning, review, ...code] = inFull("one", []).map(({ result, files }) => ({
    result: result as { statements: object[]; fields: object },
    ...(files ? { files } : {}),
  }));
  assert.ok(needs && design && planning && review);
  const K2 = { ...K3, id: "K2", from: ["C4"] };
  const answers = ["K1", "K2"].map((check) => ({ check, how: "so" }));
  const told: Told[] = [
    ...steps({ C4: see }).map((one, step) =>
      step === 4 ? { result: { ...PASS, fields: { harmless: ["C4"] } } } : one,
    ),
    { result: { ...needs.result, statements: [...needs.result.statements, K2] } },
    { result: { ...design.result, fields: { ...design.result.fields, answers } } },
    {
      result: { ...planning.result, statements: [...planning.result.statements, { ...I1, from: ["K2"] }] },
    },
    { result: { ...review.result, fields: { harmless: ["K2"] } } },
    ...code,
  ];
  const run = played({ what: "wave", need: NEED, takes: ["yes"], gives: ["out/gone"] }, ...told);
  const seen = after(run);
  const asked = seen.indexOf("./remove old");
  assert.deepEqual(
    seen.slice(asked - 1, asked + 3),
    ["verification", "./remove old", "K2?", "C4?"],
    run.errors.join("\n"),
  );
  assert.ok(!seen.slice(0, asked).includes("C4?"));
});
