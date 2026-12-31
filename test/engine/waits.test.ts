// A test that a finished run broke, seen by a later one: that one waits while a run added repairs it (CG-A9, WV-66).
import assert from "node:assert/strict";
import { test } from "node:test";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import { type Played, played, type Told } from "../tools/player.ts";
import { ask, NEED, retry, task, verdict } from "../tools/results.ts";
import { blames, END, NO, PASS, ROADMAP, repairs, run } from "../tools/wave.ts";

const ONE = "the file of one";
const BROKEN = { earlier: [ONE] };
type Late = NonNullable<Parameters<typeof played>[0]["late"]>;
const wave = (late: Late, takes: readonly string[], ...told: readonly Told[]) =>
  played(
    { what: "wave", need: NEED, late, takes },
    ...ROADMAP,
    ...run("one"),
    ...run("two").slice(0, 2),
    ...told,
  );
const page = ({ pages }: Played, name = "wave") => pages.get(`${name}.md`) ?? "";
const YES: Told = { result: PASS };
const [F1] = EXAMPLES["review-request"].statements;
const REFUSED: Told = { result: { ...EXAMPLES["review-request"], statements: [F1] } };
const DONE: Told = { result: verdict() };
const fix = repairs({ "src/one.js": "repaired" });
const last = [...run("three"), ...END];
const kinds = ({ lines }: Played, kind: string) => lines.filter((one) => one.kind === kind).length;

test("CG-A9 WV-41 WV-52 WV-66 a test that r01 broke is found by r02: it waits, r01 is repaired, then it goes on at its verification", () => {
  const made = wave([BROKEN], [], blames("r01", ONE), YES, ...fix, DONE, ...last);
  assert.deepEqual(made.errors, []);
  assert.match(
    made.said,
    /broken by a run done before \(1\): the file of one\n[\s\S]*r02 waits for a run added[\s\S]*fix1 is added: Repair[\s\S]*fix1 begins[\s\S]*r02 goes on[\s\S]*r03 begins[\s\S]*^Closed, objective reached\.$/m,
  );
  assert.deepEqual(made.launched.slice(12, 22), [
    ...["diagnosis 1", "review-request 1", "needs 1", "design 1", "planning 1", "review-plan 1"],
    ...["task 1", "verification 1", "verification 1", "needs 1"],
  ]);
  // Its check is the test that is red, though the last pass of r01 has seen it green: it has something to change.
  assert.match(made.said, /fix1 begins[\s\S]*K1: not yet[\s\S]*K1: yes/);
  // Done again after the wait, it is given the run added among those done before it (WV-42), and starts from its commit.
  const { now, results } = made.launches[20] ?? {};
  assert.deepEqual(
    results?.within?.before.map((one) => one.run),
    ["r01", "fix1"],
  );
  assert.equal(now?.what === "run" && now.changed?.count, 2);
  assert.match(page(made), /## Changes of the plan[^#]*\*\*fix1 added,\*\*/);
  assert.match(page(made, "runs/r02/result"), /a finished run at fault: r01: the name is lost by r01/);
  assert.match(page(made, "runs/r02/result"), /^\*\*Done\.\*\*/m);
  // Its reference stays named once its work is there again (WV-51).
  for (const name of ["wave", "runs/r02/result"])
    assert.match(
      page(made, name),
      /r02 waits for a run added; what it made is kept in .*refs\/runizer\/x\/r02/,
    );
  assert.doesNotMatch(page(made), /Tests? .*that no run repaired|Defect of/);
});

test("CG-51 CG-A9 only a finished run is given what is red before this one, and nothing red is left out; what no copy saw may be too", () => {
  const wrong = (late: Late, told: Told) =>
    wave(late, [], told, { result: retry("code") }, YES).errors.filter((one) => one.startsWith("fields"));
  assert.match(wrong([BROKEN], blames("r03", ONE)).join(), /r03: one of the finished runs \(r01\)/);
  assert.match(
    wrong([BROKEN], blames("r01", "other")).join(),
    /other is not one of the tests[^,]*,.*the file of one is red before this run/,
  );
  // Nothing says that it is of a run done before: it is for this one.
  const own = wave([], [], { result: verdict() });
  assert.doesNotMatch(own.said, /broken by a run done before/);
  // No copy was ready: the test counts against this run, as any other; its diagnosis may still name another one.
  const again: Told = { result: task(), files: { "src/two.js": "tried" } };
  const unseen = { unsure: [ONE] };
  const made = wave(
    [unseen, unseen, unseen],
    [],
    again,
    again,
    blames("r01", ONE),
    YES,
    ...fix,
    DONE,
    ...last,
  );
  assert.match(made.said, /r02 waits for a run added[\s\S]*r02 goes on[\s\S]*^Closed, objective reached\.$/m);
});

test("WV-52 a run stopped in the middle of a repair resumes at its verification, and not at that repair", () => {
  const lost: Told = {};
  const told = [lost, lost, lost, blames("r01", ONE), YES, ...fix, DONE, ...last];
  const made = wave([{ unsure: [ONE] }], [], ...told);
  assert.match(made.said, /T1, made for what was refused[\s\S]*r02 waits for a run added/);
  const at = made.launched.indexOf("review-request 1");
  assert.deepEqual(made.launched.slice(at + 6, at + 8), ["verification 1", "verification 1"]);
  assert.match(made.said, /^Closed, objective reached\.$/m);
});

test("CG-55 CG-53 a run added that its reader refuses counts as a direction, and is not asked for again", () => {
  const made = wave([BROKEN], ["give-up"], blames("r01", ONE), REFUSED, blames("r01", ONE), {
    result: ask(),
  });
  assert.match(made.said, /no run is added: .*refused[\s\S]*r02 was given up/);
  assert.match(made.errors.join(), /run_at_fault: not allowed here/);
  assert.equal(kinds(made, "set-aside"), 0);
  assert.match(page(made, "runs/r02/result"), /refused by its reader, a finished run at fault: r01/);
});

test("WV-66 the run added is given up: the one that waits goes on all the same, and the defect is filed", () => {
  const lost = [...fix.slice(0, 4), NO, { result: ask() }];
  const made = wave([BROKEN], ["give-up"], blames("r01", ONE), YES, ...lost, DONE, ...last);
  assert.match(made.said, /fix1[\s\S]*r02 goes on[\s\S]*r03 begins/);
  assert.match(page(made), /`the file of one`, broken by a finished run: no run could be added/);
  assert.match(
    page(made),
    /Tests that a finished run broke, and that no run repaired\n\n- `the file of one`/,
  );
  assert.match(page(made), /Tests broken: the file of one: A finished run of this wave broke/);
  assert.equal(kinds(made, "set-aside"), 1);
});

test("WV-51 WV-66 CG-53 set aside twice, by two defects found one after the other, then given up: each time its work is there again", () => {
  const TWO = "total of nothing";
  const late = [BROKEN, { earlier: [TWO] }, { earlier: ["total of one price"] }];
  const more = repairs({ "src/old.js": "repaired" }, `test/total.test.js › ${TWO}`);
  const made = wave(
    late,
    ["give-up"],
    ...[blames("r01", ONE), YES, ...fix],
    ...[blames("r01", TWO), YES, ...more],
    {
      result: ask(),
    },
  );
  assert.equal(kinds(made, "set-aside"), 2);
  assert.equal(kinds(made, "taken-again"), 2);
  const then = made.launches.filter(({ activity }) => activity === "diagnosis");
  assert.deepEqual(
    then.map(({ now }) => now?.what === "run" && now.changed?.files.map((one) => one.path)),
    then.map(() => ["src/two.js", "test/two.test.js"]),
  );
  // Two directions: the third time is for the human.
  assert.equal(then.length, 2);
  assert.match(made.said, /fix2 begins[\s\S]*r02 was given up/);
});

test("WV-53 CG-54 what no longer fits goes to the diagnosis, and only where the plan of the run is made", () => {
  const over = repairs({ "src/two.js": "the same place" });
  const made = wave(
    [BROKEN],
    [],
    blames("r01", ONE),
    YES,
    ...over,
    { result: retry("code") },
    {
      result: retry("needs"),
    },
  );
  assert.match(made.said, /r02 goes on: [^\n]*both changed src\/two\.js/);
  assert.match(made.errors.join(), /goes_on_at: code: one of needs/);
  assert.match(made.said, /needs, again: the diagnosis says so/);
});
