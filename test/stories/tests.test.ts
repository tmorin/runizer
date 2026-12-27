import assert from "node:assert/strict";
import { existsSync, readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { result } from "../../src/agents/example.ts";
import { Project, SETTINGS } from "../tools/project.ts";
import { ALL_WELL, ask, E, FILES, K, N, needs, PLAN_OF_RUN, verdict, work } from "../tools/results.ts";

const answers = (project: Project) =>
  project
    .journal()
    .filter((line) => line.kind === "checked")
    .map((line) => `${line["check"]} ${line["answer"]}`);

test("RN-11 each check is looked for in the tests that passed at the start, and none is run for it: not yet, or already true", (t) => {
  const project = new Project(t);
  const already = { ...K, id: "K2", see: { test: "test/total.test.js › total of nothing" } };
  project.agentsAnswer({ result: needs({ statements: [N, E, K, already] }) });
  const run = project.runizer("start", "--run", "x");
  assert.deepEqual(answers(project), ["K1 not-yet", "K2 already-true"]);
  assert.match(run.stdout, /P1: 2 passed, 0 failed/);
  assert.equal(project.journal().filter((line) => line.kind === "tests-started").length, 2);
  assert.equal(project.status(), "");
});

const ENDS: [string, (project: Project) => void, RegExp][] = [
  [
    "every test red before the work",
    (project) => project.write("src/total.js", "export const total = () => 1;\n"),
    /before any change, too many tests are red: none passes, total of nothing, total of one price/,
  ],
  [
    "a command that writes no report",
    (project) =>
      project.write(".runizer/settings.yaml", SETTINGS.replace(/run: .*?, one/, 'run: "true", one')),
    /wrote no report/,
  ],
  [
    "a command that does not exist",
    (project) =>
      project.write(".runizer/settings.yaml", SETTINGS.replace(/run: .*?, one/, "run: nowhere, one")),
    /cannot run\n[\s\S]*said:\n {2}.*nowhere/,
  ],
  [
    "a way to run one test that runs another thing",
    (project) =>
      project.write(".runizer/settings.yaml", SETTINGS.replace("pattern={test}", "pattern=nothing{test}")),
    /test\.one does not show the test/,
  ],
];
for (const [what, prepare, said] of ENDS)
  test(`CG-A0 CG-A3 ${what}: a run, or a wave, ends before any agent, and the next one may start`, (t) => {
    const project = new Project(t);
    prepare(project);
    project.commit();
    assert.match(project.runizer("start", "--run", "x").stdout, said);
    assert.match(project.wave().stdout, said);
    assert.deepEqual(project.launches(), []);
    assert.match(project.runizer("start", "--run", "x").stdout, said);
  });

test("a report that git follows is refused at the start", (t) => {
  const project = new Project(t);
  project.write("junit.xml", "<testsuites/>");
  project.git("add", "-f", "junit.xml");
  project.commit();
  const run = project.runizer("start", "--run", "x");
  assert.equal(run.status, 2);
  assert.match(run.stdout, /git follows junit\.xml/);
});

const SUITE = "node --test --test-reporter=junit";
const twoSuites = (one = "{test}") => `repos:
  main:
    path: .
    test:
      - {run: ${SUITE} --test-reporter-destination=junit.xml test/total.test.js, one: "${SUITE} --test-reporter-destination=junit.xml --test-name-pattern={test} test/total.test.js", report: junit.xml}
      - {run: ${SUITE} --test-reporter-destination=out/a.xml more/page.test.js, in: web, one: "${SUITE} --test-reporter-destination=out/a.xml --test-name-pattern=${one} more/page.test.js", report: out/*.xml}
`;
const web = (project: Project, ...one: [string?]) => {
  project.write(".runizer/settings.yaml", twoSuites(...one));
  project.write(
    "web/more/page.test.js",
    'import { test } from "node:test";\ntest("the page opens", () => {});\n',
  );
  project.write("web/out/kept", "");
};

test("CG-A0 two suites: all are run, each tries its own way to run one test, and a name is looked for in each", (t) => {
  const project = new Project(t);
  web(project);
  project.write(".gitignore", "junit.xml\nout/\n");
  project.commit();
  const seen = { ...K, id: "K2", see: { test: "web/more/page.test.js › the page opens" } };
  project.agentsAnswer({ result: needs({ statements: [N, E, K, seen] }) });
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /P1: 3 passed, 0 failed/);
  assert.deepEqual(answers(project), ["K1 not-yet", "K2 already-true"]);
  const tried = project.journal().find((line) => line.kind === "tests-ended" && line["tests"] === "P2");
  assert.deepEqual(tried?.["seen"], ["total of nothing", "the page opens"]);
  assert.match(project.launches()[0]?.brief ?? "", /Another suite\. All: [^\n]*in the folder `web`/);
});

test("CG-A0 one suite of two whose way to run one test is wrong ends the work, with its test", (t) => {
  const project = new Project(t);
  web(project, "nothing{test}");
  project.write(".gitignore", "junit.xml\nout/\n");
  project.commit();
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /test\.one does not show [^\n]*tried with: the page opens/);
  assert.deepEqual(project.launches(), []);
});

test("result files named by a `*` that git does not ignore are refused: they are removed at each pass", (t) => {
  const project = new Project(t);
  web(project);
  project.commit();
  const run = project.runizer("start", "--run", "x");
  assert.equal(run.status, 2);
  assert.match(run.stdout, /git does not ignore out\/\*\.xml[\s\S]*Add web\/out\/\*\.xml to \.gitignore/);
});

const SEARCHED = {
  run: `${SUITE} --test-reporter-destination=junit.xml`,
  in: ".",
  one: `${SUITE} --test-reporter-destination=junit.xml --test-name-pattern={test}`,
  report: "junit.xml",
};
const command = (fields: object = {}) =>
  result([], { suites: [SEARCHED], from: "package.json", left_out: [], tried: ["2 passed"], ...fields });
const page = (project: Project) => project.read(`${project.runs()[0]}/result.md`);
const pass = result([], {}, "pass");
const refusal = result(
  [
    {
      ...{ type: "F", id: "F1", text: "web is left out, and nobody says it", from: [], place: "suites" },
      ...{ severity: "serious", status: "open", on: "test-command" },
    },
  ],
  {},
  "rework",
);
const activities = (project: Project) =>
  project
    .journal()
    .filter((line) => line.kind === "launch-started")
    .map((line) => `${line["activity"]} ${line["why"]}`);
const untold = (t: TestContext) => {
  const project = new Project(t);
  project.write(".runizer/settings.yaml", "profile: LOW\n");
  project.commit();
  return project;
};

test("CG-A0 S-181 nobody gave the test command: it is found, read, corrected, read again, and the work begins as if it was given", (t) => {
  const project = untold(t);
  const [first, second] = [{ ...SEARCHED, one: "npm test {test}" }, SEARCHED];
  const closed = result([{ ...refusal.statements[0], status: "closed" }], {}, "pass");
  project.agentsAnswer(
    ...[command({ suites: [first] }), refusal, command({ suites: [second] }), closed, needs()].map((one) => ({
      result: one,
    })),
  );
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /tests {7}not known: looked for first/);
  assert.deepEqual(activities(project).slice(0, 5), [
    ...["test-command first", "review-test-command first", "test-command rework"],
    ...["review-test-command rework", "needs first"],
  ]);
  assert.match(run.stdout, /P1: 2 passed, 0 failed/);
  assert.deepEqual(answers(project), ["K1 not-yet"]);
  const [asked, read, again, , plan] = project.launches().map((one) => one.brief);
  assert.match(asked ?? "", /Before any work/);
  assert.doesNotMatch(asked ?? "", /as the human wrote it/);
  assert.match(read ?? "", /Accepted: test-command[\s\S]*npm test \{test\}/);
  assert.match(again ?? "", /The round before[\s\S]*web is left out/);
  assert.match(plan ?? "", /All: `node --test[\s\S]*known to work/);
});

test("CG-1A a command that does not do what was said of it goes back to its author, with what the try said", (t) => {
  const project = untold(t);
  const wrong = { ...SEARCHED, one: SEARCHED.one.replace("{test}", "nothing{test}") };
  project.agentsAnswer(
    ...[command({ suites: [wrong] }), pass, command(), pass, needs()].map((one) => ({ result: one })),
  );
  const run = project.runizer("start", "--run", "x");
  assert.equal(activities(project)[4], "needs first");
  assert.deepEqual(answers(project), ["K1 not-yet"]);
  const [, , again, read] = project.launches().map((one) => one.brief);
  for (const brief of [again, read])
    assert.match(brief ?? "", /its try by the script said[\s\S]*does not show/);
  assert.match(run.stdout, /P3/);
});

test("CG-B7 what was found is shown before it is run, and its lines, once in the settings, spare the next work the search", (t) => {
  const project = untold(t);
  const left_out = [{ suite: "the browser", why: "none here" }];
  project.agentsAnswer({ result: command({ left_out }) }, { result: pass }, { result: needs() });
  const { stdout } = project.runizer("start", "--run", "x");
  assert.ok(stdout.indexOf("tests found: node --test") > 0);
  assert.ok(stdout.indexOf("tests found: node --test") < stdout.indexOf("tests: all"));
  const lines = /in `\.runizer\/settings\.yaml`;.*\n+((?: {4}.*\n)+)/.exec(stdout)?.[1] ?? "";
  const said = page(project);
  assert.ok(said.includes(lines.trimEnd()));
  assert.match(said, /\*\*Left out:\*\* the browser\. none here/);
  project.write(".runizer/settings.yaml", `profile: LOW\n${lines.replace(/^ {4}/gm, "")}`);
  project.commit();
  project.agentsAnswer({ result: needs() });
  const next = project.runizer("start", "--run", "x");
  assert.doesNotMatch(project.launches()[0]?.brief ?? "", /Before any work/);
  assert.doesNotMatch(next.stdout, /look for the test command again/);
});

test("EN-39 CG-1A a command found by an agent that rewrites a file of the project goes back to its author", (t) => {
  const project = untold(t);
  const run = `echo 'export const total = () => 0;' > src/other.js; ${SEARCHED.run}`;
  project.write("src/other.js", "");
  project.commit();
  project.agentsAnswer(
    ...[command({ suites: [{ ...SEARCHED, run }] }), pass, command(), pass, needs()].map((one) => ({
      result: one,
    })),
  );
  project.runizer("start", "--run", "x");
  assert.match(project.launches()[2]?.brief ?? "", /changes files that git follows: src\/other\.js/);
  assert.equal(activities(project)[4], "needs first");
  assert.equal(project.read("src/other.js"), "");
});

test("EN-39 a command that rewrites a file of the project, given again once this was said, is kept", (t) => {
  const project = untold(t);
  project.write("coverage.txt", "");
  project.commit();
  const run = `date > coverage.txt; ${SEARCHED.run}`;
  const given = command({ suites: [{ ...SEARCHED, run }] });
  project.agentsAnswer(...[given, pass, given, pass, needs()].map((one) => ({ result: one })));
  project.runizer("start", "--run", "x");
  assert.equal(activities(project)[4], "needs first");
  assert.match(page(project), /Changed by the tests, and put back: `coverage\.txt`/);
});

test("EN-39 sent back for another reason, a command that rewrites a file is still told so", (t) => {
  const project = untold(t);
  project.write("coverage.txt", "");
  project.commit();
  const given = command({ suites: [{ ...SEARCHED, run: `date > coverage.txt; ${SEARCHED.run}` }] });
  const other = command({ suites: [{ ...SEARCHED, run: "true" }] });
  project.agentsAnswer(
    ...[other, pass, given, pass, command(), pass, needs()].map((one) => ({ result: one })),
  );
  project.runizer("start", "--run", "x");
  assert.match(project.launches()[4]?.brief ?? "", /files that git follows: coverage\.txt/);
  assert.equal(activities(project)[6], "needs first");
});

test("CG-A0 red tests are not a fault of the command: the work ends, and nobody is asked again", (t) => {
  const project = untold(t);
  project.write("src/total.js", "export const total = () => 1;\n");
  project.commit();
  project.agentsAnswer({ result: command() }, { result: pass });
  assert.match(project.runizer("start", "--run", "x").stdout, /tests are red[\s\S]*one test was not tried/);
  assert.equal(project.launches().length, 2);
});

test("CG-A0 a way to run one test that says of any name that it passed is refused, whoever wrote it", (t) => {
  const project = new Project(t);
  const lies = `node -e "require('fs').writeFileSync('junit.xml', '<testsuites><testcase name=\\x22' + process.argv[1] + '\\x22/></testsuites>')" {test}`;
  project.write(
    ".runizer/settings.yaml",
    SETTINGS.replace(/one: ".*?", report/, () => `one: ${JSON.stringify(lies)}, report`),
  );
  project.commit();
  assert.match(project.runizer("start", "--run", "x").stdout, /a test that does not exist has passed/);
  assert.deepEqual(project.launches(), []);
});

test("CG-40 CG-42 once the command is found, a plan has its own three readings, and its reader what it said before", (t) => {
  const project = untold(t);
  const { needs: asked, design, planning } = PLAN_OF_RUN;
  const against = result([{ ...refusal.statements[0], on: "planning" }], {}, "rework");
  const again = [planning, against];
  project.agentsAnswer(
    ...[command(), pass, asked, design, ...again, ...again, ...again, ask("F1")].map((one) => ({
      result: one,
    })),
  );
  assert.match(project.runizer("start", "--run", "x").stdout, /the plan was read 3 times/);
  assert.equal(project.launches().length, 11);
  assert.match(project.launches().at(-2)?.brief ?? "", /Found before/);
});

test("CG-A0 a wave looks for the test command before its first step, and only once", (t) => {
  const project = untold(t);
  project.agentsAnswer({ result: command() }, { result: pass }, {}, {});
  const wave = project.wave();
  assert.deepEqual(activities(project), [
    ...[
      "test-command first",
      "review-test-command first",
      "findings first",
      "findings malformed",
      "diagnosis first",
      "diagnosis malformed",
    ],
  ]);
  assert.match(wave.stdout, /P2: 1 passed/);
});

test("a result file that git does not know nor ignore could be of the human: refused, and still there", (t) => {
  const project = untold(t);
  project.write("notes.xml", "of the human");
  project.agentsAnswer(
    ...[1, 2].map(() => ({ result: command({ suites: [{ ...SEARCHED, report: "notes.xml" }] }) })),
  );
  assert.match(project.runizer("start", "--run", "x").stdout, /git does not ignore notes\.xml/);
  assert.equal(project.read("notes.xml"), "of the human");
});

const NOT_FOUND: [string, object[], RegExp][] = [
  [
    "a project without tests",
    [{ ...command(), outcome: "handed-back", reason: "No test here: add one, with node --test" }],
    /No test here: add one/,
  ],
  [
    "a report that git follows, twice",
    [1, 2].map(() => command({ suites: [{ ...SEARCHED, report: "given.xml" }] })),
    /git follows given\.xml/,
  ],
  [
    "a command refused three times by its reader",
    [command(), refusal, command(), refusal, command(), refusal],
    /read 3 times, and still refused: F1/,
  ],
  [
    "a command that fails its try three times",
    [1, 2, 3].flatMap(() => [command({ suites: [{ ...SEARCHED, run: "false" }] }), pass]),
    /before any change, the test command wrote no report/,
  ],
];
for (const [what, results, said] of NOT_FOUND)
  test(`CG-A0 ${what}: the work ends there, and says it`, (t) => {
    const project = untold(t);
    project.write("given.xml", "<testsuites/>");
    project.commit();
    project.agentsAnswer(...results.map((one) => ({ result: one })));
    assert.match(project.runizer("start", "--run", "x").stdout, said);
    assert.match(page(project), /To give it yourself[\s\S]*repos:/);
    assert.equal(project.launches().length, results.length);
    assert.equal(project.status(), "");
  });

test("CG-1A a result file that a link leads out of the project is neither written, read nor removed", (t) => {
  const project = new Project(t);
  const other = new Project(t);
  const settings = SETTINGS.replaceAll("junit.xml", "out/junit.xml");
  symlinkSync(other.top, join(project.top, "out"));
  project.write(".gitignore", "out\n");
  project.write(".runizer/settings.yaml", settings);
  project.commit();
  const leaves = () =>
    assert.match(project.runizer("start", "--run", "x").stdout, /leads out of the project/);
  leaves();
  assert.equal(existsSync(join(other.top, "junit.xml")), false);
  other.write("junit.xml", "of somebody else");
  leaves();
  assert.equal(readFileSync(join(other.top, "junit.xml"), "utf8"), "of somebody else");
});

/** One test always red, and one that is red every other time. */
const OLD = `import assert from "node:assert";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { test } from "node:test";

test("an old one", () => assert.equal(1, 2));
test("a moody one", () => {
  const mark = process.env.HOME + "/mood";
  if (existsSync(mark)) return rmSync(mark);
  writeFileSync(mark, "");
  assert.fail("not today");
});
`;
const withOld = (t: TestContext) => {
  const project = new Project(t);
  project.write("test/old.test.js", OLD);
  project.commit();
  return project;
};

test("CG-A7 CG-A8 a project with a red test and an unstable one gets its change, and both are told to all", (t) => {
  const project = withOld(t);
  project.agentsAnswer(...ALL_WELL);
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(
    stdout,
    /P1: 2 passed, 2 failed[^\n]*\n\s+already red \(1\): an old one\n\s+unstable \(1\): a moody one/,
  );
  assert.match(stdout, /Done\.\nOne commit/);
  for (const { brief } of project.launches()) {
    assert.match(brief, /Already red before this work[^\n]*"an old one"/);
    assert.match(brief, /Unstable[^\n]*"a moody one"/);
  }
  assert.match(
    page(project),
    /already red before the work[^#]*- `an old one`[\s\S]*Unstable tests[^#]*- `a moody one`/,
  );
});

test("CG-A8 RN-50 a test that the run breaks is caught beside those already red", (t) => {
  const project = withOld(t);
  const wrong = { ...FILES, "src/total.js": "export const total = () => 0.3;\n" };
  project.agentsAnswer({ result: needs() }, { result: work(), files: wrong });
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /tests are red: total of nothing, total of one price\n/);
  assert.doesNotMatch(stdout, /tests are red:[^\n]*old/);
});

test("CG-A7 a check cannot name an unstable test; it may name one already red, and the page says that it is repaired", (t) => {
  const project = withOld(t);
  const naming = (name: string) =>
    needs({ statements: [N, E, { ...K, see: { test: `test/old.test.js › ${name}` } }] });
  const repaired = { "test/old.test.js": OLD.replace("equal(1, 2)", "equal(2, 2)") };
  project.agentsAnswer(
    { result: naming("a moody one") },
    { result: naming("an old one") },
    { result: work(), files: repaired },
    { result: verdict() },
  );
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(project.launches()[1]?.brief ?? "", /a moody one[^\n]* is red, then green/);
  assert.deepEqual(answers(project), ["K1 not-yet", "K1 yes"]);
  assert.match(stdout, /red before, green now \(1\): an old one/);
  assert.match(page(project), /Red before, and green now: `an old one`/);
});

test("CG-A7 CG-A9 of two suites, only the one with red tests is run twice, and a name red there hides none elsewhere", (t) => {
  const project = new Project(t);
  web(project);
  const counted = (file: string, more = "") =>
    project.write(
      file,
      `import { appendFileSync } from "node:fs";\nappendFileSync(process.env.HOME + "/${file.replaceAll("/", "-")}", "x");\n${project.read(file)}${more}`,
    );
  counted("web/more/page.test.js", 'test("total of nothing", () => { throw new Error("old"); });\n');
  counted("test/total.test.js");
  project.write(".gitignore", "junit.xml\nout/\n");
  project.commit();
  const files = { "src/total.js": "export const total = () => 2;\n" };
  project.agentsAnswer({ result: needs() }, { result: work(), files });
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /P1: 2 passed, 1 failed[^\n]*\n\s+already red \(1\): total of nothing\n/);
  assert.match(stdout, /tests are red: total of nothing\b/);
  // A complete pass before and after, one test to try and one that does not exist; and the second look.
  const ran = (name: string) => readFileSync(join(project.env["HOME"] ?? "", name), "utf8").length;
  assert.deepEqual([ran("test-total.test.js"), ran("web-more-page.test.js")], [4, 5]);
});
