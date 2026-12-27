import assert from "node:assert/strict";
import { test } from "node:test";
import { Project, SETTINGS } from "../tools/project.ts";
import { E, K, N, needs } from "../tools/results.ts";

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
    "tests red before the work",
    (project) => project.write("src/total.js", "export const total = () => 1;\n"),
    /before any change, tests are red: total of nothing, total of one price/,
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
