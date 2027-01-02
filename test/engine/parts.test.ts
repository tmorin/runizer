// A run that holds several results is cut in parts, before its code, and nobody is asked (RN-80 to RN-83, WV-65). In memory.
import assert from "node:assert/strict";
import { test } from "node:test";
import { runText } from "../../src/agents/index.ts";
import { mayBeCut } from "../../src/domain/index.ts";
import { type Played, played, type Told } from "../tools/player.ts";
import { ASK, K, NEED, needs, PLAN_OF_RUN, retry, verdict } from "../tools/results.ts";
import {
  blames,
  END,
  endsWith,
  inFull,
  PASS,
  ROADMAP,
  roadmap,
  roadmapWith,
  run,
  STOP,
} from "../tools/wave.ts";

const PARTS = [
  { text: "A total is written", checks: ["K1"], why: "It is read alone" },
  { text: "The total is shown", checks: ["K2"], why: "It is the last" },
];
/** r02 promises two criteria, and r03, which needs it, none. */
const TWO = ROADMAP.map((one) => {
  if (one.result !== roadmap) return one;
  const [r01, r02, r03] = roadmap.statements;
  return { result: { ...roadmap, statements: [r01, { ...r02, from: ["C1", "C2"] }, { ...r03, from: [] }] } };
});
/** Its needs: two results, one for each. */
const K1 = { ...K, from: ["C1"], see: { test: "test/two.test.js › the file of two" } };
const K2 = { ...K, id: "K2", from: ["C2"], see: { test: "test/three.test.js › the file of three" } };
const several = (parts: readonly object[] = PARTS) => ({
  result: needs({
    statements: [K1, K2],
    fields: { run_form: "full", not_light: "a contract changes", files: [], parts },
  }),
});
const cut = several();
const REFUSED = {
  result: {
    ...PASS,
    outcome: "rework",
    statements: [
      {
        ...{ type: "F", id: "F1", text: "The second shows the first wrong", severity: "serious" },
        ...{ on: "roadmap", place: "K2", status: "open" },
      },
    ],
  },
};
/** A run in the full form, from its design: its needs are there already. */
const fromDesign = (name: "two" | "three", check = "K1"): Told[] =>
  JSON.parse(JSON.stringify(inFull(name, []).slice(1)).replaceAll('"K1"', `"${check}"`));
const wave = (...told: readonly Told[]) => played({ what: "wave", need: NEED }, ...told);
/** How each run ended, in order. */
const ends = ({ lines }: Played) => {
  let now = "";
  return lines.flatMap((one) => {
    if (one.kind !== "state" || one.of !== "run") return [];
    now = one.run ?? now;
    return ["done", "split", "given-up"].includes(one.to) ? [`${now} ${one.to}`] : [];
  });
};
const pageOf = ({ pages }: Played, name = "wave") => pages.get(`${name}.md`) ?? "";

test("RN-80 RN-82 RN-83 WV-65 SC-05 a run that holds two results becomes two runs, without a question; what needed it waits for the last", () => {
  const game = wave(
    ...[...TWO, ...run("one"), cut, { result: PASS }],
    ...[...fromDesign("two"), ...fromDesign("three", "K2"), STOP, { result: ASK }, ...END],
  );
  assert.deepEqual(
    ends(game),
    ["r01 done", "r02 split", "r02a done", "r02b done", "r03 given-up"],
    game.errors.join("\n"),
  );
  const about = game.lines.flatMap((one) => (one.kind === "question-opened" ? [one.run] : []));
  assert.ok(about.every((run) => run === "r03"));
  // No launch makes the needs of a part again.
  assert.deepEqual(game.launched.slice(10, 14), ["needs 1", "review-request 1", "design 1", "planning 1"]);
  const [first, second] = [12, 17].map((at) => game.launches[at]?.results);
  const ids = (results: typeof first) => results?.needs?.statements.K.map((one) => one.id);
  assert.deepEqual([ids(first), ids(second)], [["K1"], ["K2"]]);
  assert.ok(first?.within && second?.within);
  assert.match(runText(first.within), /"id":"r02a"[\s\S]*"id":"C1"[\s\S]*a part of r02[\s\S]*"id":"r02b"/);
  // The criterion is promised by the part whose check serves it, and by no other.
  assert.doesNotMatch(runText(second.within), /"id":"C1"/);
  assert.match(pageOf(game), /cut in r02a, r02b,\*\* before any code[\s\S]*It is read alone/);
  assert.match(pageOf(game, "runs/r02/result"), /Cut in parts/);
});

test("RN-82 RN-81 a cut that its reader refuses: the run goes on whole, asked once, and the page says why", () => {
  const game = wave(
    ...[...TWO, ...run("one"), cut, REFUSED],
    ...[{ result: { ...PASS, outcome: "handed-back", reason: "two results" } }, { result: retry("needs") }],
    ...[cut, { result: { ...PASS, outcome: "handed-back", reason: "still two" } }],
  );
  assert.deepEqual(
    game.launched.slice(10, 16),
    ["needs 1", "review-request 1", "design 1", "diagnosis 1", "needs 1", "design 1"],
    game.errors.join("\n"),
  );
  assert.ok(!ends(game).includes("r02 split"));
  // It is not the answer to another request, that a run be added.
  assert.equal(game.launches[12]?.results["review-request"], undefined);
  assert.match(pageOf(game), /r02\S* goes on whole[^\n]*The second shows the first wrong/);
});

test("RN-81 never cut: a run alone, a part, a run whose code has begun, a run added", () => {
  const result = PLAN_OF_RUN.needs;
  const alone = played(
    {},
    { result: { ...result, fields: { ...result.fields, parts: PARTS } } },
    { result: PASS },
  );
  assert.equal(alone.launched[1], "design 1", alone.errors.join("\n"));
  const again = { result: { ...PASS, outcome: "handed-back", reason: "two results" } };
  // Both of its checks come from what the part promises.
  const both = JSON.parse(JSON.stringify(cut).replace("C2", "C1"));
  const part = wave(
    ...[...TWO, ...run("one"), cut, { result: PASS }, again, { result: retry("needs") }, both],
  );
  assert.deepEqual(part.launched.slice(12, 16), ["design 1", "diagnosis 1", "needs 1", "design 1"]);
  const [asked, ...others] = inFull("two", []);
  const red = { ...others[3], red: ["the file of two"] };
  const coded = [asked as Told, ...others.slice(0, 3), red, red];
  const late = wave(...[...ROADMAP, ...run("one"), ...coded, { result: retry("needs") }, both]);
  assert.deepEqual(
    late.launched.slice(16, 19),
    ["diagnosis 1", "needs 1", "design 1"],
    late.errors.join("\n"),
  );
  // Who says where it goes on is told so: the stop is after the code.
  const now = late.launches[16]?.now;
  assert.ok(now?.what === "run" && now.phase === "diagnosis" && !mayBeCut(now));
  const repair = JSON.parse(
    JSON.stringify(cut)
      .replace(/"C[12]"/g, '"r01/K1"')
      .replace("of two", "of one"),
  );
  const game = { what: "wave", need: NEED, late: [{ earlier: ["the file of one"] }] } as const;
  const added = played(
    game,
    ...[...ROADMAP, ...run("one"), ...run("two").slice(0, 2), blames("r01", "the file of one")],
    ...[{ result: PASS }, repair],
  );
  assert.deepEqual(added.launched.slice(14, 16), ["needs 1", "design 1"], added.errors.join("\n"));
});

test("RN-83 RN-10 two parts serve one criterion: its test is asked of the one that has it, and a check never names one of another part", () => {
  const other = { ...K2, from: ["K1"] };
  const parts = (from: readonly object[]) => {
    const { result } = several();
    const game = wave(
      ...[
        ...ROADMAP,
        ...run("one"),
        { result: { ...result, statements: [K1, other], fields: { ...result.fields, parts: from } } },
      ],
      ...[{ result: PASS }, ...fromDesign("two"), ...fromDesign("three", "K2")],
    );
    return [12, 17].map((at) => game.launches[at]?.results);
  };
  const [first, second] = parts(PARTS);
  assert.deepEqual([first?.within?.later, second?.within?.later], [[], ["C1"]]);
  assert.deepEqual(
    second?.needs?.statements.K.map((one) => one.from),
    [["C1"]],
  );
});

test("RN-81 each check is in one part: in none, in two, or unknown, the needs are refused, and why", () => {
  const [one, two] = PARTS;
  for (const [parts, why] of [
    [[one, { ...two, checks: ["K1"] }], /K1 is in 2 parts[\s\S]*K2 is in 0 parts/],
    [[one, { ...two, checks: ["K2", "K9"] }], /K9 is not a check/],
  ] as [object[], RegExp][]) {
    const game = wave(...TWO, ...run("one"), several(parts));
    const judged = game.lines.flatMap((line) => (line.kind === "judged" ? line.errors : []));
    assert.match(judged.join("\n"), why);
  }
});

test("WV-65 RN-45 what cannot be undone, and the yes to it, go with the last part: done once, asked once, and again if a plan had left it out", () => {
  const [asked, design, planning, review] = endsWith("two", "C1", {}, "out/gone").map(
    (one) => one.result as { statements: object[]; fields: object },
  );
  assert.ok(asked && design && planning && review);
  const last: Told[] = [
    { ...design, statements: [], fields: { ...design.fields, answers: [{ check: "K2", how: "so" }] } },
    { ...planning, statements: planning.statements.slice(1) },
    review,
    verdict(),
  ].map((result) => ({ result }));
  const cut = { ...asked, fields: { ...asked.fields, parts: PARTS } };
  const play = (takes: readonly string[], ...first: readonly object[]) =>
    played(
      { what: "wave", need: NEED, takes, gives: ["out/gone"] },
      ...[...roadmapWith(["r02", {}]), ...run("one"), ...first.map((result) => ({ result }))],
      ...[{ result: cut }, { result: PASS }, ...fromDesign("two"), ...last],
    );
  const game = play(["yes"]);
  assert.deepEqual(ends(game).slice(0, 4), ["r01 done", "r02 split", "r02a done", "r02b done"]);
  const done = game.lines.findIndex((one) => one.kind === "action-started");
  const begins = game.lines.findIndex((one) => one.kind === "state" && one.run === "r02b");
  assert.ok(done > begins && begins > 0);
  const told = game.launches.flatMap(({ results: { within } }) =>
    within?.part ? [`${within.line.id} ${within.actions.length}`] : [],
  );
  assert.deepEqual([...new Set(told)], ["r02a 0", "r02b 1"]);
  const yes = ({ lines }: Played) => lines.filter((one) => one.kind === "question-opened" && one.action);
  assert.equal(yes(game).length, 1);
  // A plan without the action is accepted, then its check cannot be run: back to the needs, which cut it.
  const [K1, K2] = asked.statements as [object, { see: object }];
  const see = { ...K2.see, command: "nothing here" };
  const [T1] = planning.statements;
  const without = [
    { ...asked, statements: [K1, { ...K2, see }] },
    design,
    { ...planning, statements: [{ ...T1, from: ["K1", "K2"] }] },
    review,
  ];
  const again = play(["yes", "yes"], ...without);
  assert.deepEqual(
    ends(again).slice(0, 4),
    ["r01 done", "r02 split", "r02a done", "r02b done"],
    again.errors.join("\n"),
  );
  assert.equal(yes(again).length, 2);
  assert.match(pageOf(again), /cannot be undone, \*\*allowed once by the human \(q-1\)/);
  assert.doesNotMatch(game.said, /Allowed by the human, and not run/);
});
