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
