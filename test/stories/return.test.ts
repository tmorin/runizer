// The verification of the whole, and the way back from it (spec-03, section 6).
import assert from "node:assert/strict";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { Project } from "../tools/project.ts";
import { ALL_WELL, AROUND, E, FILES, K, N, needs, task, verdict, work } from "../tools/results.ts";

const page = (project: Project) => project.read(`${project.runs().at(-1)}/result.md`);
const F = {
  ...{ type: "F", id: "F1", text: "A negative price is wrong", from: [], place: "src/total.js:1" },
  ...{ severity: "serious", status: "open" },
};

test("RN-52 RN-55 CG-44 refused three times by the reader of the whole: no commit, and the finding is said", (t) => {
  const project = new Project(t);
  const rework = verdict({ outcome: "rework", statements: [F] });
  const refuses = { result: rework, files: { "src/total.js": "repaired by the reader" } };
  const repair = { result: task() };
  project.agentsAnswer(...ALL_WELL.slice(0, 2), refuses, repair, refuses, repair, refuses);
  const run = project.toTheEnd("--run", "x");
  assert.match(
    run.stdout,
    /Why: verified 3 times, .*; and no direction was given: [\s\S]*Given up: verified 3 times, and still refused: .* refuses it: F1: A negative price is wrong \(src\/total\.js:1\)\. Given up by the human.*\nNothing is committed/,
  );
  assert.equal(project.git("rev-list", "--count", "main..HEAD"), "0");
  // What the reader wrote is put back: it may repair nothing (AG-20).
  assert.equal(project.read("src/total.js"), FILES["src/total.js"]);
  const brief = project.launches()[2]?.brief ?? "";
  assert.match(brief, /"src\/total\.js", changed\n/);
});

test("RN-51 a file outside the plan is given to the reader as such; one that nobody names is put back", (t) => {
  const project = new Project(t);
  const added = [{ file: join(project.top, "said.js"), reason: "used twice" }];
  const files = { ...FILES, "said.js": "", "left.log": "x", "package.json": "{}" };
  project.agentsAnswer(
    { result: needs() },
    { result: work({ files_added: added }), files, unnamed: ["said.js", "left.log", "package.json"] },
    { result: verdict() },
  );
  const { stdout } = project.runizer("start", "--run", "x");
  const brief = project.launches()[2]?.brief ?? "";
  assert.match(brief, /"said\.js", added; \*\*outside the plan\*\*, the author says: "used twice"/);
  assert.match(brief, /Put back by the script,\*\* .*: "left\.log", "package\.json"\. If/);
  assert.match(
    stdout,
    /L2: named by nobody, and put back: left\.log, package\.json; a copy is in[\s\S]*Done\./,
  );
  assert.match(page(project), /named by nobody, and put back: `left\.log`, `package\.json`; a copy is in/);
  assert.equal(project.read("package.json"), '{"type":"module"}\n');
  assert.equal(project.read(`${project.local()}/saved/L2/left.log`), "x");
  assert.doesNotMatch(project.git("show", "--name-only", "--format=", "HEAD"), /left|package/);
  assert.equal(project.status(), "");
});

test("RN-51 CG-15 what a wrong form left stays, for the reader", (t) => {
  const project = new Project(t);
  project.agentsAnswer(
    { result: needs() },
    { result: { nonsense: true }, files: { ...FILES, "kept.js": "" } },
    { result: work() },
    { result: verdict() },
  );
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /Done\./);
  assert.match(
    project.launches()[3]?.brief ?? "",
    /"kept\.js", added; \*\*outside the plan\*\*, and the author/,
  );
  const commit = project.git("show", "--name-only", "--format=", "HEAD");
  assert.match(commit, /^kept\.js$/m);
});

test("RN-51 CG-24 a test hidden in the folder of Runizer is said, as what git ignores is", (t) => {
  const project = new Project(t);
  const hidden = ".runizer/local/hidden.test.js";
  project.agentsAnswer(
    { result: needs() },
    { result: work(), files: { ...FILES, [hidden]: "" }, unnamed: [hidden] },
    { result: verdict() },
  );
  project.runizer("start", "--run", "x");
  assert.match(
    project.launches()[2]?.brief ?? "",
    /ignored by git, so never in the commit.*hidden\.test\.js/,
  );
});

test("AG-14 CG-B9 tries have a folder, emptied each time; the first agent writes there before the plan is paid", (t) => {
  const project = new Project(t);
  const files = { ".runizer/local/try/first.txt": "x" };
  const refused = [
    { tool_name: "Write", tool_input: { file_path: join(project.top, ".runizer/local/try/first.txt") } },
  ];
  const no = { ...needs(), outcome: "handed-back", reason: "I may not write" };
  project.agentsAnswer({ result: no, refused });
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(
    stdout,
    /To put right: the harness does not let an agent write \(Write \.\/\.runizer\/local\/try\/first\.txt\)/,
  );
  rmSync(join(project.top, ".runizer/local/lock"));
  project.agentsAnswer(
    { result: needs(), files },
    { result: work(), files: FILES, runs: ["cp", ".runizer/local/try/first.txt", "found.txt"] },
  );
  project.runizer("start", "--run", "x");
  const briefs = project.launches().map((one) => one.brief);
  assert.match(briefs[0] ?? "", /Before anything else,\*\* write a file/);
  assert.doesNotMatch(briefs[1] ?? "", /Before anything else/);
  assert.equal(existsSync(join(project.top, "found.txt")), false);
  assert.equal(existsSync(join(project.top, ".runizer/local/try")), false);
});

test("RN-55 what the reader of a light run refuses makes one task; all is tested and read again, and committed", (t) => {
  const project = new Project(t);
  const refuses = { result: verdict({ outcome: "rework", statements: [F] }) };
  const repaired = { result: task({ did: "a negative price is refused" }), files: { "src/other.js": "1" } };
  // A name that no agent could write in a plan is no trouble to the script.
  project.write("_", "");
  project.git("add", "_");
  project.git("commit", "-qm", "a name");
  project.agentsAnswer(
    { result: needs() },
    { result: work(), files: { ...FILES, _: "1" } },
    refuses,
    repaired,
    { result: verdict({ statements: [{ ...F, status: "closed" }] }) },
  );
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /T1, made for what was refused: .*F1: A negative price[\s\S]*Done\.\nOne commit/);
  const [, , , author = "", reader = ""] = project.launches().map((one) => one.brief);
  assert.match(author, /### The task\n\n.*F1: A negative price is wrong/);
  assert.match(author, /Done before, in the words of its author:\*\* "The total is rounded"/);
  assert.match(reader, /T1: a negative price is refused/);
  assert.match(reader, /First answer each finding below that is open[\s\S]*Found before:.*\n\n- .*"id":"F1"/);
  assert.match(reader, /that is yours\n\n[\s\S]*F1: A negative price is wrong/);
  // All the tests at the start, on the change, and on what was repaired.
  const complete = project
    .journal()
    .filter((one) => one.kind === "tests-started" && one["scope"] === "complete");
  assert.equal(complete.length, 3);
  assert.match(
    project.git("show", "--name-only", "--format=%s", "HEAD"),
    /^fix: round the total\n[\s\S]*src\/other\.js/,
  );
  assert.match(project.read(`${project.runs().at(-1)}/plan.md`), /T1, done\./);
});

test("RN-55 CG-42 a repair that breaks something else is repaired too: a run that goes on is not dropped", (t) => {
  const project = new Project(t);
  const other = { ...F, id: "F2", text: "The repair breaks the page" };
  const small = { ...F, id: "F3", text: "A small thing", severity: "noted" };
  const closed = (one: object) => ({ ...one, status: "closed" });
  const reads = (outcome: string, ...statements: object[]) => ({ result: verdict({ outcome, statements }) });
  const silent = { result: verdict() };
  const repair = { result: task() };
  project.agentsAnswer(
    ...[...ALL_WELL.slice(0, 2), reads("rework", F, small), repair],
    // It says nothing of what was found before: asked once more.
    ...[silent, reads("rework", closed(F), closed(small), other), repair, reads("pass", closed(other))],
  );
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /T2, made for what was refused: .*F2: The repair breaks[\s\S]*Done\.\nOne commit/);
  const briefs = project.launches().map((one) => one.brief);
  // What is noted goes to the first repair, once; settled, it does not go to the second.
  assert.match(briefs[3] ?? "", /Noted by the readers.*\n\n- \{"text":"A small thing"[^\n]*\n\n/);
  assert.doesNotMatch(briefs[6] ?? "", /A small thing/);
  assert.match(briefs[5] ?? "", /F1: a finding of the reading before; say if it is open/);
});

test("RN-55 CG-44 a test that is red after the change is repaired too", (t) => {
  const project = new Project(t);
  const broken = {
    ...FILES,
    "test/total.test.js": FILES["test/total.test.js"].replace("total([2]), 2", "total([2]), 3"),
  };
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files: broken }],
    ...[{ result: task(), files: FILES }, { result: verdict() }],
  );
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /T1, made .*tests are red: total of one price[\s\S]*Done\.\nOne commit/);
});

test("RN-51 CG-AD a test that passed before, and that no pass shows any more, is given to the reader", (t) => {
  const project = new Project(t);
  const test = FILES["test/total.test.js"].replace(/^test\("total of nothing.*\n/m, "");
  const less = { result: work(), files: { ...FILES, "test/total.test.js": test } };
  project.agentsAnswer({ result: needs() }, less, { result: verdict() });
  project.runizer("start", "--run", "x");
  assert.match(project.launches()[2]?.brief ?? "", /no pass shows now\*\* \(1\): "total of nothing"\./);
});

test("RN-56 nothing had to change, and the reader says that it is not what was asked: the run stops", (t) => {
  const project = new Project(t);
  const already = { ...K, see: { test: "test/total.test.js › total of nothing" } };
  const refuses = { result: verdict({ outcome: "rework", statements: [F] }) };
  project.agentsAnswer({ result: needs({ statements: [N, E, already] }) }, refuses);
  assert.match(project.toTheEnd("--run", "x").stdout, /Given up: .*F1: A negative price/);
});

test("RN-55 RN-94 a repair keeps a light run light, and one with no file at all stops", (t) => {
  const project = new Project(t);
  const refuses = { result: verdict({ outcome: "rework", statements: [F] }) };
  const many = Object.fromEntries([1, 2, 3, 4].map((one) => [`src/${one}.js`, "1"]));
  project.agentsAnswer(...ALL_WELL.slice(0, 2), refuses, { result: task(), files: many });
  const { stdout } = project.toTheEnd("--run", "x");
  assert.match(stdout, /Given up: the work is not light after all: 6 files/);
  const other = new Project(t);
  const none = needs({ fields: { run_form: "light", files: [], around: AROUND } });
  other.agentsAnswer({ result: none }, { result: work() });
  assert.match(other.runizer("start", "--run", "x").stdout, /Why: no test that passes has the name/);
});

test("CG-40 RN-55 in HIGH, two returns; the second one knows what the first one did", (t) => {
  const project = new Project(t);
  project.write(".runizer/settings.yaml", `${project.read(".runizer/settings.yaml")}profile: HIGH\n`);
  project.git("commit", "-qam", "settings");
  const refuses = { result: verdict({ outcome: "rework", statements: [F] }) };
  const twice = [{ result: task({ did: "a first try" }) }, refuses, { result: task() }, refuses];
  project.agentsAnswer(...ALL_WELL.slice(0, 2), refuses, ...twice);
  assert.match(project.toTheEnd("--run", "x").stdout, /Given up: verified 3 times/);
  assert.match(project.launches()[5]?.brief ?? "", /- T1: "a first try"/);
});
