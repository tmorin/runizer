import assert from "node:assert/strict";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { hideLocal, look } from "../../src/workspace/index.ts";
import { Project } from "../tools/project.ts";

test("CG-83 files changed and new files are told apart, whatever their names", async (t) => {
  const project = new Project(t);
  project.write("a b.txt", "1");
  project.write("old name.txt", "a text long enough to be recognised\n".repeat(5));
  project.commit();
  project.write("a b.txt", "2");
  project.write("new folder/é «x».txt", "1");
  project.write("junit.xml", "1");
  project.git("mv", "old name.txt", "new name.txt");
  const seen = await look(join(project.top, "src"));
  assert.equal(seen.top, project.top);
  assert.deepEqual([...seen.changed].sort(), ["a b.txt", "new name.txt"]);
  assert.deepEqual(seen.unknown, ["new folder/é «x».txt"]);
  assert.equal(seen.branch, "main");
  assert.equal(seen.commit, project.git("rev-parse", "HEAD"));
});

test("CG-B6 no branch, no commit, no project: each is seen, none is an error", async (t) => {
  const project = new Project(t);
  project.git("switch", "-q", "--detach");
  assert.equal((await look(project.top)).branch, null);
  project.git("switch", "-q", "--orphan", "empty");
  const empty = await look(project.top);
  assert.deepEqual([empty.branch, empty.commit], ["empty", null]);
  const nowhere = mkdtempSync(join(tmpdir(), "runizer-"));
  t.after(() => rmSync(nowhere, { recursive: true }));
  assert.equal((await look(nowhere)).top, null);
});

test("CG-05 our folder come with the project, or a link, is seen", async (t) => {
  const project = new Project(t);
  assert.equal((await look(project.top)).local_not_ours, false);
  project.write(".runizer/local/waves/x/journal.jsonl", "{}");
  project.commit();
  assert.equal((await look(project.top)).local_not_ours, true);
  const other = new Project(t);
  symlinkSync(project.top, join(other.top, ".runizer/local"));
  assert.equal((await look(other.top)).local_not_ours, true);
});

test("CG-05 our folder is hidden once, and no file of the project changes", async (t) => {
  const project = new Project(t);
  project.write(".git/info/exclude", "mine");
  await hideLocal(project.top);
  await hideLocal(project.top);
  assert.equal(project.read(".git/info/exclude"), "mine\n/.runizer/local/\n");
  project.write(".runizer/local/lock", "");
  assert.equal(project.git("status", "--porcelain"), "");
});

test("CG-87 what no restore point can hold is named: another repository inside, a name that is not UTF-8", async (t) => {
  const project = new Project(t);
  assert.deepEqual((await look(project.top)).out_of_reach, []);
  project.git("init", "-q", "nested");
  project.write("nested/a.txt", "");
  writeFileSync(Buffer.concat([Buffer.from(`${project.top}/caf`), Buffer.from([0xe9])]), "");
  assert.deepEqual([...(await look(project.top)).out_of_reach].sort(), ["caf\ufffd", "nested/"]);
});

test("CG-87 a change that git was asked not to show is named, and a file left as it is is not", async (t) => {
  const project = new Project(t);
  project.git("update-index", "--skip-worktree", "src/total.js");
  project.git("update-index", "--assume-unchanged", "package.json", "test/total.test.js");
  assert.deepEqual((await look(project.top)).out_of_reach, []);
  project.write("src/total.js", "// mine");
  project.write("package.json", "{}");
  assert.deepEqual((await look(project.top)).changed, []);
  assert.deepEqual((await look(project.top)).out_of_reach, ["package.json", "src/total.js"]);
});

test("git is told nothing by the variables of the one who launched us", async (t) => {
  const project = new Project(t);
  process.env["GIT_DIR"] = "/nowhere";
  t.after(() => delete process.env["GIT_DIR"]);
  assert.equal((await look(project.top)).branch, "main");
});
