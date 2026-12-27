// What moves in the project beside the work of the agents.
import assert from "node:assert/strict";
import { existsSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { Project, SETTINGS } from "../tools/project.ts";
import { ALL_WELL, FILES, needs, work } from "../tools/results.ts";

/** A project whose tests do something more at each complete pass. */
function withTests(t: TestContext, command: string): Project {
  const project = new Project(t);
  project.write("snapshot.txt", "as committed");
  project.write("run.sh", `${command}\n`);
  project.write(".runizer/settings.yaml", SETTINGS.replace("run: node", "run: sh run.sh; node"));
  project.commit();
  return project;
}
const page = (project: Project) => project.read(`${project.runs()[0]}/result.md`);

test("EN-39 CG-8A what the tests change before the code: put back if git follows it, otherwise copied and said", (t) => {
  const project = withTests(t, "echo of the tests | tee snapshot.txt > notes.txt");
  project.write("notes.txt", "mine");
  project.agentsAnswer(...ALL_WELL);
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /changed by the tests, and put back: snapshot\.txt[\s\S]*Done\./);
  assert.equal(project.read("snapshot.txt"), "as committed");
  assert.equal(project.status(), "?? notes.txt");
  const folder = project.local();
  assert.equal(project.read(`${folder}/saved/P1/notes.txt`), "mine");
  assert.equal(project.read(`${folder}/saved/P1-written/snapshot.txt`), "of the tests\n");
  assert.match(
    page(project),
    /Changed by the tests, and put back: `snapshot\.txt`\. What the tests wrote: `/,
  );
  assert.match(page(project), /left alone: `notes\.txt`\. What they held before: `/);
});

test("EN-39 RN-51 what the tests made and an agent makes again by running them is of nobody: the run goes on", (t) => {
  const project = withTests(t, "date +%N > coverage.out");
  const [asked, , read] = ALL_WELL;
  const files = { ...FILES, "coverage.out": "of the agent" };
  project.agentsAnswer({ ...asked }, { result: work(), files, unnamed: ["coverage.out"] }, { ...read });
  assert.match(project.runizer("start", "--run", "x").stdout, /Done\./);
  assert.doesNotMatch(project.git("show", "--name-only", "--format=", "HEAD"), /coverage/);
});

test("EN-39 tests that leave a server running do not hold the run", (t) => {
  const project = withTests(t, "sleep 300 &");
  project.agentsAnswer(...ALL_WELL);
  assert.match(project.runizer("start", "--run", "x").stdout, /Done\./);
});

test("CG-14 the human goes to another branch during the needs: none of its files is touched", (t) => {
  const project = new Project(t);
  project.git("switch", "-qc", "feature");
  project.write("src/total.js", "// of the feature\n");
  project.write("only-there.txt", "x");
  project.commit();
  project.git("switch", "-q", "main");
  project.agentsAnswer({
    result: needs(),
    runs: ["sh", "-c", "git switch -q feature; echo > staged; git add staged"],
  });
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /To put right: the project is now on feature/);
  assert.equal(project.status(), "A  staged");
  assert.equal(project.read("only-there.txt"), "x");
});

test("EN-39 the human goes to another branch while the tests run: none of its files is touched", (t) => {
  const project = withTests(t, "git switch -q feature");
  project.git("switch", "-qc", "feature");
  project.write("snapshot.txt", "of the feature");
  project.commit();
  project.git("switch", "-q", "main");
  project.agentsAnswer({ result: needs() });
  assert.match(project.runizer("start", "--run", "x").stdout, /To put right: the project is now on feature/);
  assert.equal(project.status(), "");
  assert.equal(project.read("snapshot.txt"), "of the feature");
});

const FORCED = ["git", "add", "-f", ".env"];
const withSecret = (project: Project) => {
  project.write(".gitignore", "junit.xml\n.env\n");
  project.commit();
  project.write(".env", "secret");
};

test("CG-85 an agent forces git to follow an ignored file: it stays where it is, and goes in no commit", (t) => {
  const project = new Project(t);
  withSecret(project);
  const [first, second, third] = ALL_WELL;
  project.agentsAnswer({ ...first, runs: FORCED }, { ...second, runs: FORCED }, { ...third, runs: FORCED });
  assert.match(project.runizer("start", "--run", "x").stdout, /Done\./);
  assert.equal(project.read(".env"), "secret");
  assert.equal(project.git("log", "--all", "--format=%h", "--", ".env"), "");
  assert.equal(project.status(), "");
});

test("CG-85 the tests force git to follow an ignored file: it stays where it is, and goes in no commit", (t) => {
  const project = withTests(t, FORCED.join(" "));
  withSecret(project);
  project.agentsAnswer(...ALL_WELL);
  assert.match(project.runizer("start", "--run", "x").stdout, /Done\./);
  assert.equal(project.read(".env"), "secret");
  assert.equal(project.git("log", "--all", "--format=%h", "--", ".env"), "");
});

test("CG-85 the work stops ignoring a folder and writes there: the run waits until the human has said whose it is", (t) => {
  const project = new Project(t);
  project.write(".gitignore", "junit.xml\nlib/\n");
  project.commit();
  const files = { ...FILES, ".gitignore": "junit.xml\n", "lib/round.js": "// needed" };
  project.agentsAnswer({ result: needs() }, { result: work(), files }, ...ALL_WELL.slice(1));
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /To put right: .*does not any more, and they were written: lib\/round\.js/);
  assert.equal(project.git("rev-parse", "HEAD"), project.git("rev-parse", "main"));
  rmSync(join(project.top, "lib"), { recursive: true });
  assert.match(project.runizer("start").stdout, /Done\.\nOne commit/);
});

test("CG-85 the work changes what git ignores: a file of the human is neither its own nor lost", (t) => {
  const project = new Project(t);
  project.write(".gitignore", "junit.xml\n.env\n");
  project.commit();
  project.write(".env", "secret");
  project.write("dist.js", "mine");
  const files = {
    ...FILES,
    ".gitignore": "junit.xml\ndist.js\ncoverage/\n",
    "coverage/new.txt": "of the agent",
  };
  project.agentsAnswer({ result: needs() }, { result: work(), files }, ...ALL_WELL.slice(2));
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /Done\./);
  assert.match(project.launches()[2]?.brief ?? "", /ignored by git[^\n]*"coverage\/new\.txt"/);
  assert.deepEqual(
    project
      .git("diff", "--name-only", "main", "HEAD")
      .split("\n")
      .filter((path) => !path.startsWith(".runizer")),
    [".gitignore", "src/total.js", "test/total.test.js"],
  );
  assert.deepEqual([project.read(".env"), project.read("dist.js")], ["secret", "mine"]);
});

test("nobody else on the machine looks in our folder", (t) => {
  const project = new Project(t);
  project.runizer("start", "--run", "x");
  assert.ok(existsSync(join(project.top, ".runizer/local")));
  assert.equal(statSync(join(project.top, ".runizer/local")).mode & 0o777, 0o700);
});

test("AG-06 the reader receives the facts on which the choices rest", (t) => {
  const project = new Project(t);
  const E = { type: "E", id: "E9", text: "The page shows a number", from: [], sources: [{ resource: "x" }] };
  const D = {
    ...{ type: "D", id: "D9", text: "One rounding", from: ["E9"], principle: 5 },
    ...{ set_aside: [], confirmed: false },
  };
  const made = { result: { ...work(), statements: [E, D] }, files: FILES };
  project.agentsAnswer({ result: needs() }, made, ...ALL_WELL.slice(2));
  assert.match(project.runizer("start", "--run", "x").stdout, /Done\./);
  assert.match(project.launches()[2]?.brief ?? "", /"E9"[\s\S]*"D9"/);
});
