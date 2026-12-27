// When a run does not pass: a fresh agent says where it goes on (spec-01, section 7).
import assert from "node:assert/strict";
import { test } from "node:test";
import { page } from "../tools/ends.ts";
import { Project } from "../tools/project.ts";
import { ASK, FILES, K, needs, PLAN_OF_RUN, retry, task, verdict, work } from "../tools/results.ts";

const [asked, design, planning, pass] = Object.values(PLAN_OF_RUN).map((result) => ({ result }));
const start = (t: ConstructorParameters<typeof Project>[0], ...answers: (object | undefined)[]) => {
  const project = new Project(t);
  project.agentsAnswer(...answers.map((one) => one ?? {}));
  return { project, said: project.runizer("start", "--run", "The total is wrong").stdout };
};
const launched = (project: Project) =>
  project
    .journal()
    .flatMap((one) =>
      one.kind === "launch-started" ? [`${one["activity"]} ${one["attempt"]} ${one["size"]}`] : [],
    );
/** A rounding that the test does not accept, and a file that nobody needs any more after it. */
const WRONG = {
  "src/total.js": "export const total = () => 0;\n",
  "src/export.js": "export const first = 1;\n",
  "test/total.test.js": FILES["test/total.test.js"],
};
const F = { type: "F", id: "F1", text: "It is wrong", from: [], severity: "serious", on: "K1" };
const refuses = {
  result: verdict({
    outcome: "rework",
    statements: [{ ...F, place: "src/total.js:1", status: "open" }],
  }),
};

test("SC-05 RN-34 CG-32 CG-54 a task that never passes: back to the design, its files put back and kept aside", (t) => {
  const { project, said } = start(
    t,
    ...[asked, design, planning, pass],
    ...[{ result: task(), files: WRONG }, { result: task() }, { result: retry("design") }],
    ...[design, planning, pass, { result: task(), files: FILES }, { result: task() }],
    { result: verdict() },
  );
  assert.match(said, /Done\.\nOne commit, on the branch /);
  assert.deepEqual(launched(project).slice(4), [
    ...["task 1 medium", "task 2 medium", "diagnosis 1 medium"],
    // The large model until the plan has passed, but for its reader.
    ...["design 1 large", "planning 1 large", "review-plan 1 medium"],
    ...["task 1 medium", "task 1 small", "verification 1 medium"],
  ]);
  const briefs = project.launches().map((one) => one.brief);
  const [diagnosis = "", again = "", , reader = ""] = briefs.slice(6);
  assert.match(diagnosis, /You did neither this work nor its readings/);
  assert.match(
    diagnosis,
    /It stopped at:\*\* code\. \*\*Why,\*\* [^\n]*\n\n> T1, done 2 times, is still refused: K1/,
  );
  assert.match(diagnosis, /may go on at:\*\* `needs`, `design`, `planning`, `code`$/m);
  assert.match(diagnosis, /T1: \*\*refused\*\* by the script/);
  assert.match(diagnosis, /### Accepted: planning/);
  assert.match(
    again,
    /### The direction of the diagnosis[\s\S]*round once, at the end[\s\S]*refs\/runizer\//,
  );
  assert.match(reader, /It is an opinion, not a proof/);
  // Nobody refused the design: only the direction says what must change.
  assert.match(again, /No reader refused it/);
  assert.doesNotMatch(diagnosis, /All the tests were run on these files/);
  assert.doesNotMatch(page(project), /T1, (design|planning|review-plan|verification)/);
  // The files are those of the start: its tests are not run once more (all, then those of the end).
  const passes = project
    .journal()
    .filter((one) => one["scope"] === "complete" && one.kind === "tests-started");
  assert.equal(passes.length, 2);
  // What was wrong is out of the project, and not lost.
  assert.equal(project.git("show", "--format=", "--name-only", "HEAD", "--", "src"), "src/total.js");
  const [ref = ""] = project.git("for-each-ref", "--format=%(refname)", "refs/runizer/").split("\n");
  assert.equal(project.git("show", `${ref}:src/export.js`), "export const first = 1;");
  assert.equal(project.git("branch", "--format=%(refname:short)").split("\n").length, 2);
  assert.equal(project.status(), "");
  assert.match(
    page(project),
    /## Where it did not pass, and the direction taken\n\n- \*\*code, L7: retry, at design\.\*\* T1, done 2 times/,
  );
});

test("RN-91 RN-94 a light run that is not light after all goes on in the full form", (t) => {
  const { project, said } = start(
    t,
    { result: needs() },
    { result: work({ not_light: "a contract changes" }), files: WRONG },
    // The same code would be as big: it is not allowed, and is asked once more.
    ...[{ result: retry("code") }, { result: retry("needs") }, asked, design, planning, pass],
    ...[{ result: task(), files: FILES }, { result: task() }, { result: verdict() }],
  );
  assert.match(said, /Done\./);
  assert.match(page(project), /^Full form, /m);
  assert.match(page(project), /code: one of needs, design/);
  assert.deepEqual(
    launched(project).map((one) => one.replace(/ \d.*/, "")),
    [
      ...["needs", "light-work", "diagnosis", "diagnosis", "needs", "design", "planning", "review-plan"],
      ...["task", "task", "verification"],
    ],
  );
});

test("CG-42 CG-54 a finding that the diagnosis closes goes to the next reader, who may open it again", (t) => {
  const settled = (how: string) => ({ settled: [{ finding: "F1", how, why: "the example is too rare" }] });
  const closed = verdict({ statements: [{ ...F, place: "src/total.js:1", status: "closed" }] });
  const play = (...after: object[]) =>
    start(
      t,
      ...[{ result: needs() }, { result: work(), files: FILES }, refuses],
      ...[{ result: task() }, refuses, { result: task() }, refuses, ...after],
    );
  const seen = play({ result: retry("verification", settled("closed")) }, { result: closed });
  assert.match(seen.said, /Done\./);
  assert.match(page(seen.project), /F1, \*\*closed\*\* by it: the example is too rare/);
  const reader = seen.project.launches().at(-1)?.brief ?? "";
  assert.match(
    reader,
    /"how":"closed"[\s\S]*A finding that it closed and that you see true is a finding again/,
  );
  assert.match(reader, /### The round before/);
  // Upheld, the work is done again: one task more, then the same reader's questions.
  const repaired = play(
    ...[{ result: retry("verification", settled("upheld")) }, { result: retry("code", settled("upheld")) }],
    ...[{ result: task() }, { result: closed }],
  );
  assert.match(repaired.said, /Done\./);
  const author = repaired.project.launches().at(-2)?.brief ?? "";
  assert.match(author, /Do what the diagnosis says, and nothing else:\\nround once, at the end/);
  assert.match(launched(repaired.project).at(-2) ?? "", /^task 1 large$/);
  assert.match(page(repaired.project), /verification: a finding upheld asks for other work/);
});

test("CG-53 CG-56 two directions in all, and a question is on the page, for the human", (t) => {
  const no = { result: { ...needs(), outcome: "handed-back", reason: "nothing says how", statements: [] } };
  const asks = start(t, no, { result: ASK });
  assert.match(asks.said, /given up.*nothing says how\. The diagnosis: How many decimals\?/i);
  assert.match(page(asks.project), /to be answered: How many decimals\?\*\*\n {4}- two: as today\n/);
  assert.match(page(asks.project), /advised: two: it is money/);
  const again = { result: retry("needs") };
  const twice = start(t, ...[no, again, no, again, no]);
  assert.match(twice.said, /given up.*nothing says how$/im);
  assert.equal(twice.project.launches().length, 5);
  // Asked twice for nothing: what stopped the work is said first.
  const none = start(t, no);
  assert.match(none.said, /given up.*nothing says how; and no direction was given: diagnosis, asked twice/i);
});

test("CG-53 RN-34 the second way back keeps what it puts back beside the first, and what is of the human stays", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  const fails = [{ result: task(), files: WRONG }, { result: task() }];
  const plan = [design, planning, pass];
  const answers = [
    ...[asked, ...plan, ...fails, { result: retry("design") }],
    ...[...plan, ...fails, { result: retry("needs") }],
    ...[asked, ...plan, { result: task(), files: FILES }, { result: task() }, { result: verdict() }],
  ];
  project.agentsAnswer(...answers.map((one) => one ?? {}));
  assert.match(project.runizer("start", "--run", "The total is wrong").stdout, /Done\./);
  const refs = project.git("for-each-ref", "--format=%(refname:lstrip=3)", "refs/runizer/").split("\n");
  assert.deepEqual(
    refs.map((one) => one.split("/").at(-1)),
    ["work", "work-2"],
  );
  assert.equal(project.read("notes.txt"), "mine");
  assert.equal(project.git("show", "--format=", "--name-only", "HEAD", "--", "notes.txt"), "");
  const second = project.launches()[12]?.brief ?? "";
  assert.match(
    second,
    /### The direction of the diagnosis[\s\S]*the work is stuck again: say something else/,
  );
});

test("CG-54 RN-34 a task that is stuck goes on in its code: its files stay, and it is counted again", (t) => {
  const wrong = { result: task(), files: WRONG };
  const { project, said } = start(
    t,
    ...[asked, design, planning, pass, wrong, { result: task() }, { result: retry("code") }],
    // Its first try fails again, and the second one passes.
    ...[{ result: task() }, { result: task(), files: FILES }, { result: task() }, { result: verdict() }],
  );
  assert.match(said, /Done\./);
  assert.deepEqual(launched(project).slice(6, 9), ["diagnosis 1 medium", "task 1 large", "task 2 large"]);
  assert.equal(project.git("for-each-ref", "refs/runizer/"), "");
  assert.match(project.git("show", "--format=", "--name-only", "HEAD", "--", "src"), /src\/export\.js/);
  assert.doesNotMatch(project.launches()[7]?.brief ?? "", /The work made before is put back/);
});

test("RN-56 nothing to change, refused by its reader, and the finding closed: what was seen at the start holds", (t) => {
  const true_already = needs({
    statements: [
      ...needs().statements.slice(0, 2),
      { ...K, see: { test: "test/total.test.js › total of nothing" } },
    ],
  });
  const settled = [{ finding: "F1", how: "closed", why: "the example is too rare" }];
  const closed = verdict({ statements: [{ ...F, place: "src/total.js:1", status: "closed" }] });
  const { project, said } = start(
    t,
    ...[
      { result: true_already },
      refuses,
      { result: retry("verification", { settled }) },
      { result: closed },
    ],
  );
  assert.match(said, /Done/);
  assert.equal(project.launches().length, 4);
  assert.doesNotMatch(page(project), /no test that passes/);
});
