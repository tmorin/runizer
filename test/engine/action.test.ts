// What cannot be undone: the human does it once all the rest is verified, then the script looks (RN-45, RN-46). In memory: a
// command gives what it announced once the file that it names is there.
import assert from "node:assert/strict";
import { test } from "node:test";
import { byHandText } from "../../src/agents/index.ts";
import { actionsOfPlan } from "../../src/domain/index.ts";
import { type Played, played, type Told } from "../tools/player.ts";
import { askAt, FILES, NEED, PLAN_OF_RUN, retry, task, verdict } from "../tools/results.ts";
import { inFull, PASS, steps } from "../tools/wave.ts";

const K3 = {
  ...{ type: "K", id: "K3", text: "Is the old column gone?", from: ["N1"] },
  see: { command: "cat out/gone", expects: { exit: 0 }, harmless: true },
};
const I1 = {
  ...{ type: "I", id: "I1", text: "The old column is removed", from: ["K3"], command: "./remove old" },
  ...{ in: ".", target: "the store of the shop", other_way: "the law says to remove it" },
};
const plan = (tasks: readonly object[] = PLAN_OF_RUN.planning.statements, others: object = {}): Told[] => [
  { result: { ...PLAN_OF_RUN.needs, statements: [...PLAN_OF_RUN.needs.statements, K3] } },
  {
    result: {
      ...PLAN_OF_RUN.design,
      fields: {
        ...PLAN_OF_RUN.design.fields,
        answers: ["K1", "K2", "K3"].map((check) => ({ check, how: "so" })),
      },
    },
  },
  { result: { ...PLAN_OF_RUN.planning, statements: [...tasks, I1], ...others } },
  { result: { ...PLAN_OF_RUN["review-plan"], fields: { harmless: ["K3"] } } },
];
const CODE: readonly Told[] = [{ result: task(), files: FILES }, { result: task() }, { result: verdict() }];

/** What was seen and asked, in order, from the first code on. */
const after = ({ lines }: Played): string[] =>
  lines
    .slice(lines.findIndex((one) => one.kind === "state" && one.to === "running" && one.phase === "code"))
    .flatMap((one) => {
      if (one.kind === "tests-started") return [one.scope === "command" ? `${one.names[0]}?` : one.scope];
      if (one.kind === "launch-started") return [one.activity];
      return one.kind === "question-opened" ? [`${one.cause}: ${one.phase}`] : [];
    });

test("RN-45 RN-46 CG-A3 what cannot be undone is asked last, after all the tests and the reader, and only then looked at", () => {
  // The clock alone would say a partial pass.
  const clock = { launch: 100, tests: 9000 };
  const run = played({ takes: ["done"], by_hand: ["out/gone"], clock, remembers: true }, ...plan(), ...CODE);
  assert.deepEqual(after(run), [
    ...["task", "check", "task", "check"],
    ...["complete", "verification", "undo: verification", "K3?", "retrospective"],
  ]);
  const asked = run.lines.find((one) => one.kind === "question-opened");
  assert.match(
    asked?.asks ?? "",
    /The old column is removed\. On the store of the shop, in the top of the project, type: \.\/remove old$/,
  );
  assert.match(asked?.why ?? "", /No other way: the law says to remove it/);
  assert.match(
    run.pages.get("result.md") ?? "",
    /^\*\*Done\.\*\*.*\n\n- \*\*Done by the human, and not to be undone/m,
  );
});

test("RN-46 what was done by hand and did not give what was announced is asked again: no diagnosis, no repair", () => {
  const run = played({ takes: ["done", "done"], by_hand: ["out/half", "out/gone"] }, ...plan(), ...CODE);
  assert.deepEqual(after(run).slice(-5), [
    ...["undo: verification", "K3?", "undo: verification", "K3?", "retrospective"],
  ]);
  assert.match(run.said, /K3 is not true though you said that I1 is done/);
  const again = run.lines.flatMap((one) => (one.kind === "question-opened" ? [one.asks] : []))[1] ?? "";
  assert.doesNotMatch(again, /type:/);
  // Given up there: what was done stays said.
  const left = played({ takes: ["done"] }, ...plan(), ...CODE);
  assert.match(
    left.pages.get("result.md") ?? "",
    /^\*\*Given up:\*\*.*\n\n- \*\*Done by the human, and not to be undone/m,
  );
  assert.ok(!left.launched.some((one) => one.startsWith("diagnosis")));
});

test("RN-45 what was done by hand is asked about again once files changed after it, and only then", () => {
  const undone = (run: Played) => after(run).filter((one) => /undo|K3/.test(one));
  const given = { by_hand: ["out/gone"], hooks: ["refuses"] } as const;
  const other = { ...FILES, "src/total.js": `${FILES["src/total.js"]}// again\n` };
  const repaired = [{ result: retry("code") }, { result: task(), files: other }, { result: verdict() }];
  for (const said of ["done", "again"]) {
    const run = played({ ...given, takes: ["done", said] }, ...plan(), ...CODE, ...repaired);
    assert.match(run.said, /Done\./, run.errors.join("\n"));
    assert.deepEqual(undone(run), ["undo: verification", "K3?", "undo: verification", "K3?"]);
    assert.match(run.said, /Is it to be done again\? .* type: \.\/remove old/);
    // Who repairs is told that it is done; who wrote the code before was told that it was not.
    const told = run.launches
      .filter(({ activity }) => activity === "task")
      .map(({ now, results }) => byHandText(now.what === "run" ? actionsOfPlan(now, results) : []));
    assert.match(told[0] ?? "", /^The human does this by hand, once/);
    assert.match(told[2] ?? "", /^The human has done this by hand already/);
  }
  // The human put right what refuses: the same files are verified again.
  const back = [{ result: askAt("verification") }, { result: verdict() }];
  const same = played({ ...given, takes: ["done", "a"] }, ...plan(), ...CODE, ...back);
  assert.match(same.said, /Done\./, same.errors.join("\n"));
  assert.deepEqual(undone(same), ["undo: verification", "K3?", "K3?"]);
});

test("RN-45 what was done by hand is known in another plan by its command, folder and target, not by its words", () => {
  const reworded = plan().map((one, index) =>
    index === 2
      ? {
          result: {
            ...PLAN_OF_RUN.planning,
            statements: [...PLAN_OF_RUN.planning.statements, { ...I1, text: "No old column is left" }],
          },
        }
      : one,
  );
  const other = { ...FILES, "src/total.js": `${FILES["src/total.js"]}// again\n` };
  const run = played(
    { takes: ["done", "done"], by_hand: ["out/gone"], hooks: ["refuses"] },
    ...[...plan(), ...CODE, { result: retry("planning") }, ...reworded.slice(2)],
    ...[{ result: task(), files: other }, ...CODE.slice(1)],
  );
  assert.match(run.said, /Done\./, run.errors.join("\n"));
  const asked = run.lines.flatMap((one) => (one.kind === "question-opened" ? [one.asks] : []));
  assert.equal(asked.length, 2);
  assert.match(asked[1] ?? "", /^Is it to be done again\? .*No old column is left/);
});

test("RN-46 a check that is wrong is corrected at the needs once the human says so, and the action stays done", () => {
  const see = { ...K3.see, command: "cat out/half" };
  const [, ...others] = plan();
  const right = {
    result: { ...PLAN_OF_RUN.needs, statements: [...PLAN_OF_RUN.needs.statements, { ...K3, see }] },
  };
  const run = played(
    { takes: ["done", "check"], by_hand: ["out/half"] },
    ...[...plan(), ...CODE, right, ...others, ...CODE],
  );
  assert.match(run.said, /Done\./, run.errors.join("\n"));
  assert.equal(after(run).filter((one) => one.startsWith("undo")).length, 2);
});

test("RN-45 a run that is only what the human does has no task; nothing is asked when all was already true", () => {
  const K_TRUE = { ...PLAN_OF_RUN.needs.statements[3] };
  const only = plan([]);
  const needs = {
    result: { ...PLAN_OF_RUN.needs, statements: [...PLAN_OF_RUN.needs.statements.slice(0, 2), K_TRUE, K3] },
  };
  const answers = ["K2", "K3"].map((check) => ({ check, how: "so" }));
  const design = {
    result: { ...PLAN_OF_RUN.design, statements: [], fields: { ...PLAN_OF_RUN.design.fields, answers } },
  };
  const told = [needs, design, ...only.slice(2)];
  const run = played({ takes: ["done"], by_hand: ["out/gone"] }, ...told, { result: verdict() });
  assert.deepEqual(after(run), ["verification", "undo: verification", "K3?", "retrospective"]);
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
  const run = played({ what: "wave", need: NEED, takes: ["done"], by_hand: ["out/gone"] }, ...told);
  const seen = after(run);
  const asked = seen.indexOf("undo: verification");
  assert.deepEqual(
    seen.slice(asked - 1, asked + 3),
    ["verification", "undo: verification", "K2?", "C4?"],
    run.errors.join("\n"),
  );
  assert.ok(!seen.slice(0, asked).includes("C4?"));
});
