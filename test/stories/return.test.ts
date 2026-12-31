// The verification of the whole, and the way back from it (spec-03, section 6).
import assert from "node:assert/strict";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { Project } from "../tools/project.ts";
import { F, FILES, needs, task, verdict, work } from "../tools/results.ts";

const page = (project: Project) => project.read(`${project.runs().at(-1)}/result.md`);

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
  assert.match(brief, /"src\/total\.js", changed\n/);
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
  // Under the name of the page of the dashboard: that file is ours, not what is in a folder of its name.
  const hidden = ".runizer/local/dashboard.html/hidden.test.js";
  project.agentsAnswer(
    { result: needs() },
    { result: work(), files: { ...FILES, [hidden]: "" }, unnamed: [hidden] },
    { result: verdict() },
  );
  project.runizer("start", "--run", "x");
  assert.match(
    project.launches()[2]?.brief ?? "",
    /ignored by git, so never in the commit.*dashboard\.html\/hidden\.test\.js/,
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
  // As a launch that was cut leaves it.
  project.write(".runizer/local/try/old.txt", "old");
  project.agentsAnswer(
    // It fails, and gives nothing, if the old file is still there.
    { result: needs(), files, runs: ["sh", "-c", "test ! -e .runizer/local/try/old.txt"] },
    { result: work(), files: FILES, runs: ["cp", ".runizer/local/try/first.txt", "found.txt"] },
  );
  project.runizer("start", "--run", "x");
  const briefs = project.launches().map((one) => one.brief);
  assert.match(briefs[0] ?? "", /Before anything else,\*\* write a file/);
  assert.doesNotMatch(briefs[1] ?? "", /Before anything else/);
  assert.equal(existsSync(join(project.top, "found.txt")), false);
  assert.equal(existsSync(join(project.top, ".runizer/local/try")), false);
});

test("RN-55 CG-42 what the reader of a light run refuses makes one task, a repair that breaks something else too; all is tested and read again, and committed", (t) => {
  const project = new Project(t);
  const other = { ...F, id: "F2", text: "The repair breaks the page" };
  const small = { ...F, id: "F3", text: "A small thing", severity: "noted" };
  const closed = (one: object) => ({ ...one, status: "closed" });
  const reads = (outcome: string, ...statements: object[]) => ({ result: verdict({ outcome, statements }) });
  const repaired = { result: task({ did: "a negative price is refused" }), files: { "src/other.js": "1" } };
  // A name that no agent could write in a plan is no trouble to the script.
  project.write("_", "");
  project.git("add", "_");
  project.git("commit", "-qm", "a name");
  project.agentsAnswer(
    { result: needs() },
    { result: work(), files: { ...FILES, _: "1" } },
    ...[reads("rework", F, small), repaired, reads("rework", closed(F), closed(small), other)],
    ...[{ result: task() }, reads("pass", closed(other))],
  );
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(
    stdout,
    /T1, made for what was refused: .*F1: A negative price[\s\S]*T2, made for what was refused: .*F2: The repair breaks[\s\S]*Done\.\nOne commit/,
  );
  const [, , , author = "", reader = "", second = ""] = project.launches().map((one) => one.brief);
  assert.match(author, /### The task\n\n.*F1: A negative price is wrong/);
  assert.match(author, /Done before, in the words of its author:\*\* "The total is rounded"/);
  assert.match(reader, /T1: a negative price is refused/);
  assert.match(reader, /First answer each finding below that is open[\s\S]*Found before:.*\n\n- .*"id":"F1"/);
  assert.match(reader, /that is yours\n\n[\s\S]*F1: A negative price is wrong/);
  // What is noted goes to the first repair, once; settled, it does not go to the second.
  assert.match(author, /Noted by the readers.*\n\n- \{"text":"A small thing"[^\n]*\n\n/);
  assert.match(second, /F2: The repair breaks/);
  assert.match(second, /- T1: "a negative price is refused"/);
  assert.doesNotMatch(second, /A small thing/);
  // All the tests at the start, on the change, and on what was repaired, twice.
  const complete = project
    .journal()
    .filter((one) => one.kind === "tests-started" && one["scope"] === "complete");
  assert.equal(complete.length, 4);
  assert.match(
    project.git("show", "--name-only", "--format=%s", "HEAD"),
    /^fix: round the total\n[\s\S]*src\/other\.js/,
  );
  assert.match(project.read(`${project.runs().at(-1)}/plan.md`), /T1, done\./);
});

test("RN-51 CG-AD a test that passed before, and that no pass shows any more, is given to the reader", (t) => {
  const project = new Project(t);
  const test = FILES["test/total.test.js"].replace(/^test\("total of nothing.*\n/m, "");
  const less = { result: work(), files: { ...FILES, "test/total.test.js": test } };
  project.agentsAnswer({ result: needs() }, less, { result: verdict() });
  project.runizer("start", "--run", "x");
  assert.match(project.launches()[2]?.brief ?? "", /no pass shows now\*\* \(1\): "total of nothing"\./);
});
