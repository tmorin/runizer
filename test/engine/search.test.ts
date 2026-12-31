// What the script decides on a test command, given or found: played in memory.
import assert from "node:assert/strict";
import { test } from "node:test";
import { roundBefore } from "../../src/domain/index.ts";
import { willDo } from "../../src/report/index.ts";
import { exampleOf } from "../tools/lines.ts";
import { played } from "../tools/player.ts";
import { PLAN_OF_RUN } from "../tools/results.ts";
import { command, PASSED, REFUSAL, SEARCHED } from "../tools/search.ts";

const told = (...results: object[]) => results.map((result) => ({ result }));
const RED = { passed: [], failed: ["total of nothing", "total of one price"] };

const ENDS = [
  [
    "every test red before the work",
    RED,
    /before any change, too many tests are red: none passes, total of nothing, total of one price/,
  ],
  ["a command that writes no report", { reported: false }, /the test command wrote no report/],
] as const;
for (const [what, broken, said] of ENDS)
  test(`CG-A0 CG-A3 ${what}: a run, or a wave, ends before any agent`, () => {
    for (const kind of ["run", "wave"] as const) {
      const one = played({ what: kind, broken });
      assert.match(one.said, said);
      assert.deepEqual(one.launches, []);
    }
  });

test("CG-A0 red tests are not a fault of the command: the work ends, and nobody is asked again", () => {
  const one = played({ untold: true, broken: RED }, ...told(command(), PASSED));
  assert.match(one.said, /tests are red/);
  assert.equal(one.launches.length, 2);
});

test("CG-40 CG-42 once the command is found, a plan has its own three readings, and its reader what it said before", () => {
  const { needs, design, planning } = PLAN_OF_RUN;
  const against = { ...REFUSAL, statements: [{ ...REFUSAL.statements[0], on: "planning" }] };
  const again = [planning, against];
  const plan = [needs, design, ...again, ...again, ...again];
  const one = played({ untold: true }, ...told(command(), PASSED, ...plan));
  assert.match(one.said, /the plan was read 3 times/);
  assert.deepEqual(one.launched.slice(8, 11), ["planning 3", "review-plan 3", "diagnosis 1"]);
  const reader = one.launches[9]?.results ?? {};
  assert.match(JSON.stringify(roundBefore("review-plan", reader)?.findings), /web is left out/);
});

test("CG-A0 a wave looks for the test command before its first step, and only once", () => {
  const one = played({ what: "wave", untold: true }, ...told(command(), PASSED));
  assert.deepEqual(one.launched, [
    ...["test-command 1", "review-test-command 1", "findings 1", "findings 1"],
    ...["diagnosis 1", "diagnosis 1"],
  ]);
  assert.match(one.said, /tests: one, to try \(P2\)/);
});

test("CG-A0 CG-B7 what makes a copy ready is a command too: said before it is run, whoever gave it", () => {
  const prepare = { run: "npm ci --offline", in: "web" };
  const one = played({ untold: true }, ...told(command({ prepare }), PASSED));
  assert.match(
    one.said,
    /tests found: [\s\S]*a copy: made ready by npm ci --offline, in web\n[\s\S]*tests: all/,
  );
  const { settings, ...created } = exampleOf("created");
  assert.match(
    willDo({ ...created, settings: { ...settings, prepare } }),
    /a copy {6}made ready by npm ci --offline, in web/,
  );
});

const broken_command = command({ suites: [{ ...SEARCHED, run: "false" }] });
const NOT_FOUND: [string, object[], RegExp][] = [
  [
    "a project without tests",
    [{ ...command(), outcome: "handed-back", reason: "No test here: add one, with node --test" }],
    /No test here: add one/,
  ],
  [
    "a command refused three times by its reader",
    [command(), REFUSAL, command(), REFUSAL, command(), REFUSAL],
    /read 3 times, and still refused: F1/,
  ],
  [
    "a command that fails its try three times",
    [1, 2, 3].flatMap(() => [broken_command, PASSED]),
    /before any change, the test command wrote no report/,
  ],
];
for (const [what, results, said] of NOT_FOUND)
  test(`CG-A0 ${what}: the work ends there, and says it`, () => {
    const one = played({ untold: true, broken: { reported: false } }, ...told(...results));
    assert.match(one.said, said);
    assert.match(one.pages.get("result.md") ?? "", /To give it yourself[\s\S]*repos:/);
    assert.equal(one.launches.length, results.length);
  });
