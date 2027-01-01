// What cannot be undone: the human says yes before the code, the script does it once all the rest is verified, then looks (RN-45, RN-46). In memory: a
// command gives what it announced once the file that it names is there.
import assert from "node:assert/strict";
import { test } from "node:test";
import { actionsText, runText } from "../../src/agents/index.ts";
import { actionsOfPlan, answersIn, isDirection, type Run } from "../../src/domain/index.ts";
import { saidOf, statusOf } from "../../src/report/index.ts";
import { stateOf } from "../../src/report/page.ts";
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
import { END, endsWith, inFull, PASS, roadmap, roadmapWith, run, STOP, steps } from "../tools/wave.ts";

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
  assert.match(run.said, /If you want a copy of what it touches, make it before you type yes/);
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

test('CG-64 RN-46 a yes without words directs nobody, and "again" is one', () => {
  const { lines } = played(
    { takes: ["yes", "again"], exits: [1], gives: ["", "out/gone"] },
    ...plan(),
    ...CODE,
  );
  const answers = answersIn(lines);
  assert.deepEqual(
    answers.map((one) => one.closed?.option),
    ["yes", "again"],
  );
  assert.ok(!answers.some(isDirection));
  const heard = answers.map((one) => ({ ...one, closed: one.closed && { ...one.closed, words: "slowly" } }));
  assert.ok(heard.every(isDirection));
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
  const seen = (run: Played) => after(run).filter((one) => /undo|K3|K4|remove/.test(one));
  // Another check, that the code alone makes true: seen before the question once files changed, after the action otherwise.
  const K4 = { ...K3, id: "K4", see: { ...K3.see, command: "cat src/total.js" } };
  const both = Object.values(planWithAction(K3, I1, K4)).map((result) => ({ result }));
  const given = { gives: ["out/gone"], hooks: ["refuses"] } as const;
  for (const said of ["done", "again"]) {
    const run = played({ ...given, takes: ["yes", said] }, ...both, ...CODE, ...REPAIRED);
    assert.match(run.said, /Done\./, run.errors.join("\n"));
    const done = ["./remove old", "K3?", "K4?"];
    const last = said === "again" ? done : done.slice(1);
    assert.deepEqual(seen(run), ["K4?", ...done, "K4?", "undo: verification", ...last]);
    // Who repairs is told that it is done; who wrote the code before was told that it was not.
    const told = run.launches
      .filter(({ activity }) => activity === "task")
      .map(({ now, results }) => actionsText(now.what === "run" ? actionsOfPlan(now, results) : []));
    assert.match(told[0] ?? "", /^The script does this, with the yes of the human, once/);
    assert.match(told[2] ?? "", /^This is done already/);
  }
  // The human put right what refuses: the same files are verified again.
  const back = [{ result: askAt("verification") }, { result: verdict() }];
  const same = played({ ...given, takes: ["yes", "a"] }, ...both, ...CODE, ...back);
  assert.match(same.said, /Done\./, same.errors.join("\n"));
  assert.deepEqual(seen(same), ["K4?", "./remove old", "K3?", "K4?", "K3?", "K4?"]);
  // Its reader is told that the commands gave what was announced: they did, before it.
  assert.deepEqual(after(same).slice(-3), ["K3?", "K4?", "verification"]);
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
  // The own check of a task is written by the planning: the needs stay.
  const planning = (command: string): Told => {
    const { statements, ...given } = PLAN.planning;
    const own = { ...K3.see, command };
    return {
      result: {
        ...given,
        statements: statements.map((one) => ("id" in one && one.id === "T2" ? { ...one, check: own } : one)),
      },
    };
  };
  const reader = { result: { ...PLAN["review-plan"], fields: { harmless: ["K3", "T2"] } } };
  const wrong = played(
    { there: "out/kept", takes: ["yes", "check"], gives: ["out/gone -out/kept"] },
    ...[...plan().slice(0, 2), planning("cat out/kept"), reader, ...CODE],
    ...[planning("cat out/gone"), reader, ...CODE],
  );
  assert.match(wrong.said, /T2 is not true though I1 is done[\s\S]*Done\./, wrong.errors.join("\n"));
  const plans = wrong.launched.filter((one) => /^(needs|planning)/.test(one));
  assert.deepEqual(plans, ["needs 1", "planning 1", "planning 1"]);
  assert.equal(executions(wrong), 1);
});

/** The plan of a run that is only an action. */
const onlyAction = (action: object = I1, ...checks: readonly { id: string }[]): Told[] => {
  const looks = [K3, ...checks];
  const K_TRUE = { ...PLAN_OF_RUN.needs.statements[3] };
  const statements = [...PLAN_OF_RUN.needs.statements.slice(0, 2), K_TRUE, ...looks];
  const answers = ["K2", ...looks.map((one) => one.id)].map((check) => ({ check, how: "so" }));
  return [
    { ...PLAN_OF_RUN.needs, statements },
    { ...PLAN_OF_RUN.design, statements: [], fields: { ...PLAN_OF_RUN.design.fields, answers } },
    { ...PLAN.planning, statements: [action] },
    { ...PLAN["review-plan"], fields: { harmless: looks.map((one) => one.id) } },
  ].map((result) => ({ result }));
};

test("RN-45 CG-6G an action whose effect was there at the start is not run, even allowed by the settings, once another is said done", () => {
  const see = { ...K3.see, command: "cat out/half" };
  const { command, in: folder, target } = { ...I1, command: "./remove other" };
  const I2 = { ...I1, id: "I2", command, from: ["K4"] };
  const [needs, design, planning, reader] = onlyAction(I1, { ...K3, id: "K4", see } as typeof K3);
  const [, , , ...checks] = (needs as { result: typeof PLAN.needs }).result.statements;
  const corrected = {
    result: {
      ...PLAN.needs,
      statements: [
        ...PLAN.needs.statements.slice(0, 2),
        PLAN_OF_RUN.needs.statements[3],
        { ...K3, see },
        ...checks.slice(1),
      ],
    },
  };
  const two = { result: { ...(planning as { result: typeof PLAN.planning }).result, statements: [I1, I2] } };
  const run = played(
    {
      actions: { allow: [{ command, in: folder, target }], never: [] },
      ...{ takes: ["yes", "check", "done"], gives: ["out/half"] },
    },
    ...[...plan(), ...CODE, corrected, design, two, reader, { result: verdict() }].filter((one) => !!one),
  );
  assert.match(run.said, /Done\./, run.errors.join("\n"));
  assert.deepEqual(
    run.lines.flatMap((one) => (one.kind === "action-started" ? [one.action.command] : [])),
    ["./remove old"],
  );
});

test("RN-46 what was true before the action, and is not any more, is seen: named by it or not, with code or without", () => {
  const K4 = {
    ...{ ...K3, id: "K4", text: "Are the others there?" },
    see: { ...K3.see, command: "cat out/kept" },
  };
  const game = { there: "out/kept", gives: ["out/gone -out/kept", "out/kept"], takes: ["yes", "done"] };
  for (const from of [["K3"], ["K3", "K4"]]) {
    const run = played(game, ...onlyAction({ ...I1, from }, K4), { result: verdict() });
    assert.deepEqual(
      after(run),
      ["verification", "./remove old", "K3?", "K4?", "undo: verification", "K3?", "K4?", "retrospective"],
      run.errors.join("\n"),
    );
    assert.match(run.said, /K4 is not true though I1 is done[\s\S]*the check is wrong/);
  }
  const both = Object.values(planWithAction(K3, I1, K4)).map((result) => ({ result }));
  const run = played(game, ...both, ...CODE);
  assert.deepEqual(
    after(run).slice(-9),
    [
      "K4?",
      "verification",
      "./remove old",
      "K3?",
      "K4?",
      "undo: verification",
      "K3?",
      "K4?",
      "retrospective",
    ],
    run.errors.join("\n"),
  );
  assert.ok(!run.launched.some((one) => one.startsWith("diagnosis")));
});

test("RN-46 what failed or was cut may have made any check false: looked at before the human is asked, who is told, and nothing else is claimed", () => {
  const see = { ...K3.see, command: "cat out/kept" };
  const K4 = { ...K3, id: "K4", text: "Are the others there?", see };
  const question = "undo: verification";
  for (const exit of [3, "cut"] as const) {
    const game = { there: "out/kept", exits: [exit], gives: ["out/half -out/kept", "out/gone", "out/kept"] };
    const told = [...onlyAction(I1, K4), { result: verdict() }];
    const run = played({ ...game, takes: ["yes", "again", "done"] }, ...told);
    assert.deepEqual(
      after(run),
      [
        ...["verification", "./remove old", "K4?", question],
        ...["./remove old", "K3?", "K4?", question, "K3?", "K4?", "retrospective"],
      ],
      run.errors.join("\n"),
    );
    assert.match(run.said, /Why: I1 was .*\. Not true after it: K4 \(cat out\/kept\)\./);
    // With code too, no agent repairs it.
    const both = Object.values(planWithAction(K3, I1, K4)).map((result) => ({ result }));
    const coded = played({ ...game, takes: ["yes"] }, ...both, ...CODE);
    assert.deepEqual(after(coded).slice(-4), ["verification", "./remove old", "K4?", question]);
    // One that waits for the action is not looked at, and the page does not say what it was.
    const named = played({ ...game, takes: ["yes"] }, ...onlyAction({ ...I1, from: ["K3", "K4"] }, K4), {
      result: verdict(),
    });
    assert.deepEqual(after(named), ["verification", "./remove old", question]);
    assert.match(named.pages.get("result.md") ?? "", /K4\. Are the others there\? \*\*Not answered/);
  }
});

test("RN-46 after each action, all but what waits for the next ones is looked at before they are done, and the one just done is named", () => {
  const look = (id: string, file: string) => ({ ...K3, id, see: { ...K3.see, command: `cat out/${file}` } });
  const I2 = { ...I1, id: "I2", command: "./remove other", from: ["K4"] };
  const [needs, design, planning, reader] = onlyAction(
    I1,
    look("K4", "other") as typeof K3,
    look("K5", "kept") as typeof K3,
  );
  assert.ok(needs && design && planning && reader);
  const two = { result: { ...(planning as { result: typeof PLAN.planning }).result, statements: [I1, I2] } };
  const told = [needs, design, two, reader, { result: verdict() }];
  const start = { there: "out/kept", takes: ["yes", "yes", "done", "done"] };
  const first = played({ ...start, gives: ["out/gone -out/kept", "out/kept", "out/other"] }, ...told);
  const question = "undo: verification";
  assert.deepEqual(
    after(first),
    [
      ...["verification", "./remove old", "K3?", "K5?", question, "K3?", "K5?"],
      ...["./remove other", "K4?", "K3?", "K5?", "retrospective"],
    ],
    first.errors.join("\n"),
  );
  assert.match(first.said, /K5 is not true though I1 is done/);
  // The second one breaks what the first one gave: it is the one to look at.
  const second = played({ ...start, gives: ["out/gone", "out/other -out/gone", "out/gone"] }, ...told);
  assert.match(second.said, /K3 is not true though I2 is done[\s\S]*Done\./, second.errors.join("\n"));
  assert.deepEqual(after(second).slice(-6), ["K3?", question, "K4?", "K3?", "K5?", "retrospective"]);
  // Failed, the second one is the one asked about, not the first one, done before it.
  const gives = ["out/gone", "out/half -out/gone", "out/other"];
  const failed = played({ ...start, exits: [0, 3], gives }, ...told);
  assert.match(failed.said, /I2 was run, and ended with 3.*Not true after it: K3 \(cat out\/gone\)\./);
});

test("RN-45 a run that is only an action has no task; nothing is asked when all was already true", () => {
  const told = onlyAction();
  const [needs] = told as [{ result: typeof PLAN.needs }];
  const run = played({ takes: ["yes"], gives: ["out/gone"] }, ...told, { result: verdict() });
  assert.deepEqual(after(run), ["verification", "./remove old", "K3?", "retrospective"]);
  // A pass left by another work, even on these files, is not one of this work (CG-A3).
  const game = { takes: ["yes"], gives: ["out/gone"], remembers: "same" } as const;
  const left = played(game, ...told, { result: verdict() });
  assert.deepEqual(after(left), ["complete", "verification", "./remove old", "K3?", "retrospective"]);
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
  // True before the action, which makes it false: looked at again, and corrected by no run (RN-46).
  const C1 = { ...see, command: "cat out/kept" };
  const [r01, r02, r03] = roadmap.statements;
  const both = { ...roadmap, statements: [{ ...r01, from: ["C1", "C4"] }, { ...r02, from: [] }, r03] };
  const told: Told[] = [
    ...steps({ C4: see, C1 }, both).map((one, step) =>
      step === 4 ? { result: { ...PASS, fields: { harmless: ["C1", "C4"] } } } : one,
    ),
    ...endsWith("one", "C4", {}, "out/gone"),
  ];
  const game = { what: "wave", need: NEED, there: "out/kept", gives: ["out/gone -out/kept"] } as const;
  const run = played({ ...game, takes: ["yes"] }, ...told);
  const seen = after(run);
  const asked = seen.indexOf("./remove old");
  assert.deepEqual(
    seen.slice(asked - 1, asked + 5),
    ["verification", "./remove old", "K2?", "C4?", "C1?", "undo: verification"],
    run.errors.join("\n"),
  );
  assert.doesNotMatch(run.said, /the check is wrong/);
  assert.ok(!seen.slice(0, asked).includes("C4?"));
});

test("CG-6G RN-35 what the settings allow is run without a question, and told; one word, the folder or the target changed, it is asked; after a failure too", () => {
  const { command, in: folder, target } = I1;
  const mine = { command, in: folder, target };
  const allowed = { allow: [mine], never: [] };
  const run = played({ actions: allowed, gives: ["out/gone"] }, ...plan(), ...CODE);
  assert.match(run.said, /Done\./, run.errors.join("\n"));
  assert.deepEqual([asked(run).length, executions(run)], [0, 1]);
  assert.match(
    run.pages.get("result.md") ?? "",
    /^\*\*Done\.\*\*.*\n\n- \*\*Run by the script at .*, without a question, allowed by the settings, and not to be undone: done/m,
  );
  const live = (one: Played) =>
    one.lines.flatMap((line) => (line.kind === "action-started" ? [saidOf(line)] : []));
  assert.match(live(run)[0] ?? "", /run, once, without a question, allowed by the settings: \.\/remove old/);
  for (const other of [{ command: "./remove olD" }, { in: "src" }, { target: "the store" }]) {
    const no = played({ actions: { allow: [{ ...mine, ...other }], never: [] } }, ...plan(), ...CODE);
    assert.deepEqual([asked(no).length, executions(no)], [1, 0], JSON.stringify(other));
  }
  // The yes that follows is for one time, and is not said to be of the settings.
  const game = { actions: allowed, exits: [3], gives: ["out/half", "out/gone"] };
  const failed = played({ ...game, takes: ["again"] }, ...plan(), ...CODE);
  assert.deepEqual([asked(failed).length, executions(failed)], [1, 2], failed.errors.join("\n"));
  assert.equal(failed.pages.get("result.md")?.match(/allowed by the settings/g)?.length, 1);
  assert.doesNotMatch(live(failed)[1] ?? "", /allowed by the settings/);
});

test("CG-6G RN-35 what the settings forbid is neither asked nor run, even if they allow it too: the design is made again", () => {
  const { command, in: folder, target } = I1;
  for (const one of [{ command }, { target }]) {
    const actions = { allow: [{ command, in: folder, target }], never: [one] };
    const other = plan({ ...I1, command: "./archive old", target: "the archive" });
    const run = played(
      { actions, takes: ["yes", "yes"], gives: ["out/gone"] },
      ...[...plan(), ...other.slice(1), ...CODE],
    );
    assert.match(run.said, /Done\./, run.errors.join("\n"));
    assert.deepEqual(run.launched.slice(3, 7), ["review-plan 1", "design 2", "planning 2", "review-plan 2"]);
    const done = run.lines.flatMap((one) => (one.kind === "action-started" ? [one.action.command] : []));
    assert.deepEqual([asked(run).length, done], [1, ["./archive old"]]);
    const again = run.launches[4]?.now;
    assert.match(again?.unmet ?? "", /^I1: the human forbids this .*\.\/remove old/);
  }
});

test("CG-6G RN-11 a command that the settings forbid is not run as a check either, nor one that lasts found after the yes: it is made again", () => {
  const look = { ...K3.see, command: "./look" };
  const actions = { allow: [], never: [{ command: look.command }] };
  const notRun = ({ lines }: Played, check: string, until: number) =>
    assert.ok(
      !lines
        .slice(0, until)
        .some(
          (one) =>
            one.kind === "question-opened" || (one.kind === "tests-started" && one.names.includes(check)),
        ),
    );
  for (const see of [look, { ...look, lasts: true }]) {
    const mine = Object.values(planWithAction({ ...K3, see })).map((result) => ({ result }));
    const run = played({ actions, takes: ["yes"], gives: ["out/gone"] }, ...mine, ...plan(), ...CODE);
    assert.match(run.said, /Done\./, run.errors.join("\n"));
    const at = run.launched.indexOf("needs 2");
    assert.equal(at, 4);
    assert.match(run.launches[at]?.now.unmet ?? "", /^K3: .*forbidden by the settings\): \.\/look/);
    const again = run.lines.findIndex((one) => one.kind === "launch-started" && one.attempt === 2);
    notRun(run, "K3", again);
  }
  // A criterion of a wave too, before its roadmap.
  for (const see of [look, { ...look, lasts: true }]) {
    const told = steps({ C4: see }).map((one, step) =>
      step === 4 ? { result: { ...PASS, fields: { harmless: ["C4"] } } } : one,
    );
    const wave = played({ ...inWave, actions }, ...told);
    const back = wave.lines.findIndex((one) => one.kind === "state" && one.why === "rework");
    const line = wave.lines[back];
    assert.match(
      line?.kind === "state" ? (line.subject ?? "") : "",
      /^C4: .*the settings forbid it: \.\/look/,
    );
    notRun(wave, "C4", back);
  }
});

const DROP = { command: "./drop b" };
const inWave = { what: "wave", need: NEED } as const;
/** The runs that began, what was asked and where, and what was done, in order. */
const course = ({ lines }: Played): string[] =>
  lines.flatMap((one) => {
    if (one.kind === "state" && one.why === "its-turn") return [`${one.run}`];
    if (one.kind === "action-started") return [one.action.command];
    return one.kind === "question-opened" && one.action
      ? [`${one.run} ${one.phase}: ${one.action.command}`]
      : [];
  });

test("WV-44 the actions of a roadmap are asked one after the other before the first run, and not again by a plan that gives the same", () => {
  const roadmap = roadmapWith(["r01", {}], ["r02", DROP]);
  const no = {
    type: "F",
    id: "F1",
    on: "roadmap",
    text: "It is wrong",
    severity: "serious",
    place: "a.js:1",
  };
  const read = (outcome: string, status: string) => ({
    result: { ...PASS, outcome, statements: [{ ...no, status }] },
  });
  const wave = played(
    { ...inWave, takes: ["yes", "yes"], gives: ["out/a", "out/b"] },
    // Made again, it has used the name `I1`: the plan of a run has its own.
    ...[...roadmap.slice(0, 6), read("rework", "open"), ...roadmap.slice(5, 6), read("pass", "closed")],
    ...endsWith("one", "C4", {}, "out/a"),
    ...endsWith("two", "C1", DROP, "out/b"),
  );
  assert.deepEqual(
    course(wave).slice(0, 6),
    ["r01 roadmap: ./remove old", "r02 roadmap: ./drop b", "r01", "./remove old", "r02", "./drop b"],
    wave.errors.join("\n"),
  );
  assert.match(wave.said, /Why: I1 of the roadmap, which ends r01: The old column is removed/);
  assert.match(
    wave.pages.get("wave.md") ?? "",
    /- r01\..*(\n {2}- .*)*\n {2}- ends with what cannot be undone, \*\*allowed once by the human \(q-1\)\*\*/,
  );
});

test("WV-44 RN-35 RN-70 a plan that gives another action asks, and has dropped the yes of the roadmap for good; what was done is told though its run is given up", () => {
  const first = endsWith("one", "C4", DROP, "out/a");
  const then = endsWith("one", "C4", {}, "out/a");
  const wave = played(
    { ...inWave, takes: ["yes", "yes", "yes"], gives: ["out/a"], hooks: ["refuses"] },
    ...[...roadmapWith(["r01", {}]), ...first.slice(0, 4), {}, {}, { result: retry("planning") }],
    // The project refuses the commit, and the human gives up.
    ...[...then.slice(2), { result: askAt("code") }],
  );
  assert.deepEqual(
    course(wave).slice(0, 5),
    [
      ...["r01 roadmap: ./remove old", "r01", "r01 planning: ./drop b", "r01 planning: ./remove old"],
      "./remove old",
    ],
    wave.errors.join("\n"),
  );
  assert.match(wave.said, /not run, in r01: the plan of its run does not hold it\. \.\/drop b/);
  assert.doesNotMatch(wave.said, /not run, in r01.*remove old/);
  // The roadmap does not hold what was run, and nothing of its run is in the project.
  assert.match(wave.said, /Runizer committed nothing/);
  const done = "Run by the script at [^\\n]* UTC, and not to be undone: done";
  assert.match(wave.said, new RegExp(`^r01: ${done}\\. \\./remove old, on the store of the shop$`, "m"));
  assert.match(
    wave.pages.get("wave.md") ?? "",
    new RegExp(
      `- r01\\..*(\\n {2}- .*)*\\n {2}- \\*\\*${done}\\.\\*\\* on the store of the shop: .*remove old`,
    ),
  );
  // Planned again with another action and done: the next run is told the first one, which its last plan does not hold.
  const goes_on = played(
    { ...inWave, takes: ["yes"], gives: ["out/a"], hooks: ["refuses"] },
    ...[...roadmapWith(["r01", {}]), ...then, { result: retry("planning") }],
    ...[...first.slice(2), ...run("two")],
  );
  assert.equal(executions(goes_on), 1);
  const { within: next } = goes_on.launches.findLast(({ results }) => results.within)?.results ?? {};
  assert.ok(next, goes_on.errors.join("\n"));
  assert.match(
    runText(next),
    /Done before, by r01[^~]*cannot be undone stays: [^\n]*remove old[^\n]*, done\.\n/,
  );
  assert.doesNotMatch(runText(next), /drop b/);
});

test("WV-44 RN-70 an action allowed at the roadmap that its run did not do is told on both pages and at the end", () => {
  for (const [told, why] of [
    [inFull("one", []), "the plan of its run does not hold it"],
    [[STOP], "its run was given up before"],
  ] as const) {
    const wave = played({ ...inWave, takes: ["yes"] }, ...roadmapWith(["r01", {}]), ...told);
    assert.equal(executions(wave), 0);
    const not = `and not run: ${why}`;
    assert.match(
      wave.pages.get("runs/r01/result.md") ?? "",
      new RegExp(`- \\*\\*Allowed by the human, ${not}\\.\\*\\* .*remove old`),
      wave.errors.join("\n"),
    );
    assert.match(
      wave.pages.get("wave.md") ?? "",
      new RegExp(`allowed once by the human \\(q-1\\), ${not}\\*\\*`),
    );
    assert.match(
      wave.said,
      new RegExp(`Allowed by the human, and not run, in r01: ${why}\\. \\./remove old`),
    );
  }
});

test("WV-44 RN-45 a yes of the roadmap runs nothing if what it gives is there before the code", () => {
  const wave = played(
    { ...inWave, takes: ["yes"] },
    ...roadmapWith(["r01", {}]),
    ...endsWith("one", "C4", {}, "src/total.js"),
  );
  assert.deepEqual(course(wave).slice(0, 2), ["r01 roadmap: ./remove old", "r01"]);
  assert.equal(executions(wave), 0);
  const page = wave.pages.get("runs/r01/result.md") ?? "";
  assert.match(
    page,
    /^\*\*Done\.\*\*[\s\S]*and not run: what it was to give was there already/m,
    wave.errors.join("\n"),
  );
  // Nor does a yes alone say that something was done.
  const runs = wave.launches.flatMap(({ now }) => (now.what === "run" ? [now] : []));
  const { deeds = [] } = runs.find((one) => one.deeds.length > 0) ?? {};
  assert.equal(deeds.length, 1);
  assert.match(
    stateOf({ state: "done", committed: false, deeds } as unknown as Run),
    /nothing had to change/,
  );
});

test("WV-44 WV-61 a no gives up its run and those that need it, whose actions are not asked; the others go on", () => {
  const wave = played(
    { ...inWave, takes: ["give-up"] },
    ...roadmapWith(["r02", DROP], ["r04", {}]),
    ...[...run("one"), ...run("three"), ...END],
  );
  assert.deepEqual(course(wave), ["r02 roadmap: ./drop b", "r01", "r03"], wave.errors.join("\n"));
  const page = wave.pages.get("wave.md") ?? "";
  assert.match(page, /- r02\..*\n {2}- Given up before it began: the human said no/);
  assert.match(page, /r04 was not started: it needs r02/);
});

test("WV-44 CG-6G a roadmap asks nothing for what the settings allow, as often as its runs plan it, and is made again for what they forbid", () => {
  const { command, in: folder, target } = I1;
  const mine = { command, in: folder, target };
  const ends = [...endsWith("one", "C4", {}, "out/a"), ...endsWith("two", "C1", {}, "out/b")];
  const twice = roadmapWith(["r01", {}], ["r02", {}]);
  const gives = ["out/a", "out/b"];
  const wave = played({ ...inWave, actions: { allow: [mine], never: [] }, gives }, ...twice, ...ends);
  assert.deepEqual(
    course(wave).slice(0, 4),
    ["r01", "./remove old", "r02", "./remove old"],
    wave.errors.join("\n"),
  );
  assert.match(
    wave.pages.get("wave.md") ?? "",
    /ends with what cannot be undone, \*\*allowed by the settings\*\*/,
  );
  const again = roadmapWith(["r01", DROP]);
  const actions = { allow: [], never: [{ command }] };
  const no = played({ ...inWave, actions }, ...twice, ...again.slice(5));
  assert.deepEqual(no.launched.slice(5, 9), [
    ...["roadmap 1", "review-roadmap 1", "roadmap 2", "review-roadmap 2"],
  ]);
  assert.deepEqual(course(no)[0], "r01 roadmap: ./drop b", no.errors.join("\n"));
});

test("CG-6G what the settings allow, once it failed in a run, is asked about in another run of the wave", () => {
  const { command, in: folder, target } = I1;
  const actions = { allow: [{ command, in: folder, target }], never: [] };
  const roadmap = roadmapWith(["r01", {}], ["r02", {}]).map(({ result }, step) => {
    if (step !== 5) return { result };
    // r02 needs no other run: it begins though r01 is given up.
    const { statements, ...others } = result as { statements: { id: string }[] };
    return {
      result: {
        ...others,
        statements: statements.map((one) => (one.id === "r02" ? { ...one, after: [] } : one)),
      },
    };
  });
  const wave = played(
    { ...inWave, actions, exits: [3], takes: ["give-up", "yes"], gives: ["out/half", "out/b"] },
    ...roadmap,
    ...[...endsWith("one", "C4", {}, "out/a"), ...endsWith("two", "C1", {}, "out/b")],
  );
  assert.deepEqual(
    course(wave).slice(0, 6),
    [
      ...["r01", "./remove old", "r01 verification: ./remove old"],
      ...["r02", "r02 planning: ./remove old", "./remove old"],
    ],
    wave.errors.join("\n"),
  );
  assert.match(wave.said, /another run of this wave ran it, and it failed or was cut/);
  assert.match(wave.said, /^r01: Run by the script.*ended with 3, perhaps done in part\. \.\/remove old/m);
  // The next run is told that it is not gone with the files.
  const { within } = wave.launches.findLast(({ results }) => results.within)?.results ?? {};
  assert.ok(within);
  assert.match(
    runText(within),
    /given up: r01[\s\S]*cannot be undone stays: [^\n]*remove old[^\n]*ended with 3/,
  );
});
