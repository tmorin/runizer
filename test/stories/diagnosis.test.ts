// When a run does not pass: a fresh agent says where it goes on (spec-01, section 7).
import assert from "node:assert/strict";
import { test } from "node:test";
import { page } from "../tools/ends.ts";
import { Project } from "../tools/project.ts";
import { ASK, F, FILES, K, PLAN_OF_RUN, retry, task, verdict } from "../tools/results.ts";

const [asked, design, planning, pass] = Object.values(PLAN_OF_RUN).map((result) => ({ result }));
const start = (t: ConstructorParameters<typeof Project>[0], ...answers: (object | undefined)[]) => {
  const project = new Project(t);
  project.agentsAnswer(...answers.map((one) => one ?? {}));
  return { project, said: project.toTheEnd("--run", "The total is wrong").stdout };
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
const refuses = { result: verdict({ outcome: "rework", statements: [F] }) };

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
    ...["task 1 medium", "task 1 small", "verification 1 medium", "retrospective 1 medium"],
  ]);
  assert.ok(project.launches()[7]?.args.includes("opus"));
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

test("CG-53 RN-34 CG-42 CG-54 the second way back: its work is kept beside the first, what is of the human stays, and what was found in the code put back is told to the last reader", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  const settled = [{ finding: "F1", how: "closed", why: "too rare" }];
  const back = { result: { ...task(), outcome: "handed-back", reason: "it cannot be repaired" } };
  const plan = [design, planning, pass];
  const code = [{ result: task(), files: FILES }, { result: task() }];
  const answers = [
    ...[asked, ...plan, ...code, refuses, back, { result: retry("design", { settled }) }],
    ...[...plan, { ...back, files: WRONG }, { result: retry("design") }],
    ...[...plan, ...code, { result: verdict({ statements: [{ ...F, status: "closed" }] }) }],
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
  const briefs = project.launches().map((one) => one.brief);
  assert.match(briefs[8] ?? "", /upheld or closed:\*\*\n\n- [^\n]*"id":"F1"/);
  // Its code is not there any more: the second diagnosis has nothing to say of it.
  assert.match(briefs[13] ?? "", /upheld or closed:\*\*\n\nnone/);
  assert.match(
    briefs[13] ?? "",
    /### The direction of the diagnosis[\s\S]*the work is stuck again: say something else/,
  );
  assert.match(
    briefs.at(-1) ?? "",
    /### The round before[\s\S]*"id":"F1"[\s\S]*the whole code, put back since/,
  );
});

/** A check that nothing can pass, then the same one made weaker, and what its reader says of it. */
const replan = {
  result: {
    ...ASK,
    fields: {
      ...{ ...ASK.fields, direction: "replan", question: null },
      check_wrong: { check: "K1", what: "no code gives 0.3 there", right: "three prices of 0.1 give 0.3" },
    },
  },
};
const asks = (one: object) => ({
  result: {
    ...PLAN_OF_RUN.needs,
    statements: PLAN_OF_RUN.needs.statements.map((old) => ("id" in old && old.id === "K1" ? one : old)),
  },
});
const nothing = { ...K, see: { test: "test/total.test.js › total has no error" } };
const weaker = {
  ...K,
  text: "Does it give a number?",
  see: { test: "test/total.test.js › total is a number" },
};
const finds = {
  result: {
    ...{ ...PLAN_OF_RUN["review-plan"], outcome: "rework" },
    statements: [{ ...F, text: "K1 asks less than N1", place: "needs, K1", on: "K1" }],
  },
};

test("CG-52 CG-55 CG-53 still refused: no other check is corrected, and the next reader still sees what was asked first", (t) => {
  const settled = [{ finding: "F1", how: "closed", why: "a number is enough" }];
  const { project, said } = start(
    t,
    ...[asks(nothing), design, planning, pass, { result: task(), files: FILES }, { result: task() }, replan],
    ...[asks(weaker), design, planning, finds, asks(weaker), design, planning, finds],
    ...[asks(weaker), design, planning, finds],
    ...[
      { result: { ...replan.result, fields: { ...replan.result.fields, settled } } },
      { result: retry("design", { settled }) },
    ],
    ...[design, planning],
  );
  assert.match(page(project), /check\\_wrong: not allowed: once for a run/);
  const briefs = project.launches().map((one) => one.brief);
  assert.match(
    briefs[7] ?? "",
    /The check K1 is said to be wrong:[\s\S]*Right: three prices of 0\.1 give 0\.3/,
  );
  // At each round, its reader sees what was asked before, and nothing that is the same.
  const [before = ""] =
    briefs[10]?.split("before, that are not the same now:**")[1]?.split("Compare each one") ?? [];
  assert.match(before, /total has no error/);
  assert.doesNotMatch(before, /"id":"K2"/);
  // No answer was prepared for the last one: it is asked twice, then all stops there.
  const reader = briefs.at(-1) ?? "";
  assert.match(reader, /"how":"closed"/);
  assert.match(reader, /before, that are not the same now:\*\*\n\n[^\n]*total has no error/);
  assert.match(said, /Given up: review-plan, asked twice/);
});
