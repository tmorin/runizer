import assert from "node:assert/strict";
import {
  chmodSync,
  existsSync,
  lstatSync,
  readFileSync,
  readlinkSync,
  rmSync,
  statSync,
  symlinkSync,
} from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  changedSince,
  putBack,
  saveAsBefore,
  saveAsNow,
  saveStaged,
  setAside,
  takePoint,
} from "../../src/workspace/index.ts";
import { Project } from "../tools/project.ts";

const HOW = { a: "added", c: "changed", r: "removed" } as const;
const changes = (list: Record<string, keyof typeof HOW>) =>
  Object.entries(list).map(([path, how]) => ({ path, how: HOW[how] }));

test("CG-85 all is found then put back byte for byte, and git sees nothing of it", async (t) => {
  const project = new Project(t);
  const at = (path: string) => join(project.top, path);
  // Filters of git that would change the bytes, both ways.
  project.write(".gitattributes", "*.txt text eol=crlf\n");
  project.write("crlf.txt", "one\r\ntwo\nthree\r\n");
  project.write("bin/tool", "#!/bin/sh\n");
  chmodSync(at("bin/tool"), 0o755);
  project.write("folder/in.txt", "in");
  symlinkSync("src/total.js", at("link"));
  project.commit();
  project.write("line\nend «é».txt", "strange");
  project.write("notes.txt", "mine");
  const before = [
    project.git("status", "--porcelain"),
    project.git("count-objects", "-v"),
    project.git("for-each-ref"),
  ];
  const point = await takePoint(project.top);
  assert.deepEqual(await changedSince(project.top, point), []);

  project.write("crlf.txt", "changed");
  rmSync(at("bin/tool"));
  rmSync(at("link"));
  project.write("link", "a file now");
  rmSync(at("folder"), { recursive: true });
  symlinkSync("/usr/share", at("folder"));
  project.write("line\nend «é».txt", "other");
  rmSync(at("notes.txt"));
  project.write("notes.txt/inside", "a folder now");
  project.write("junit.xml", "ignored");
  const found = await changedSince(project.top, point);
  const all = { "bin/tool": "r", "crlf.txt": "c", folder: "a", "folder/in.txt": "r" } as const;
  const rest = { "line\nend «é».txt": "c", link: "c", "notes.txt": "r", "notes.txt/inside": "a" } as const;
  assert.deepEqual(found, changes({ ...all, ...rest }));

  await putBack(project.top, point, found, at(".runizer/local/kept"));
  assert.deepEqual(await changedSince(project.top, point), []);
  assert.equal(readFileSync(at("crlf.txt"), "utf8"), "one\r\ntwo\nthree\r\n");
  assert.equal(statSync(at("bin/tool")).mode & 0o111, 0o111);
  assert.equal(readlinkSync(at("link")), "src/total.js");
  assert.equal(readFileSync(at(".runizer/local/kept/link"), "utf8"), "a file now");
  assert.ok(lstatSync(at(".runizer/local/kept/folder")).isSymbolicLink());
  assert.ok(existsSync("/usr/share"));
  rmSync(at(".runizer/local"), { recursive: true });
  assert.deepEqual(
    [project.git("status", "--porcelain"), project.git("count-objects", "-v"), project.git("for-each-ref")],
    before,
  );
});

test("CG-85 names that git writes in its own way, and a folder in the place of a file that still holds something", async (t) => {
  const project = new Project(t);
  const at = (path: string) => join(project.top, path);
  for (const [path, text] of [
    ['"a"', "quoted"],
    ["a", "plain"],
    ["end\r", "return"],
    ["notes.txt", "mine"],
  ] as const)
    project.write(path, text);
  const point = await takePoint(project.top);
  project.write("a", "changed");
  rmSync(at("notes.txt"));
  project.write("notes.txt/sub/inside", "new");
  project.write("notes.txt/junit.xml", "ignored by git");
  const found = await changedSince(project.top, point);
  await putBack(project.top, point, found, at(".runizer/local/saved"));
  assert.deepEqual(
    ['"a"', "a", "end\r", "notes.txt"].map((path) => project.read(path)),
    ["quoted", "plain", "return", "mine"],
  );
  assert.equal(project.read(".runizer/local/saved/notes.txt/sub/inside"), "new");
  assert.equal(project.read(".runizer/local/saved/notes.txt/junit.xml"), "ignored by git");
});

test("a link in the place of a folder leads out of the project: nothing is read, written nor removed there", async (t) => {
  const project = new Project(t);
  const outside = new Project(t);
  const at = (path: string) => join(project.top, path);
  project.write("build/x.txt", "ours");
  project.commit();
  project.write(".gitignore", "junit.xml\n/build\n");
  outside.write("x.txt", "of somebody else");
  const point = await takePoint(project.top);
  rmSync(at("build"), { recursive: true });
  symlinkSync(outside.top, at("build"));
  const found = await changedSince(project.top, point);
  assert.deepEqual(found, changes({ "build/x.txt": "r" }));
  await assert.rejects(
    putBack(project.top, point, found, at(".runizer/local/saved")),
    /one of its folders is a link/,
  );
  assert.equal(outside.read("x.txt"), "of somebody else");
});

test("CG-8A what a file held before a launch is copied, the file left as it is now", async (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  const point = await takePoint(project.top);
  project.write("notes.txt", "of the agent");
  await saveAsBefore(
    project.top,
    point,
    changes({ "notes.txt": "c" }),
    join(project.top, ".runizer/local/kept"),
  );
  assert.equal(project.read(".runizer/local/kept/notes.txt"), "mine");
  assert.equal(project.read("notes.txt"), "of the agent");
});

test("CG-85 a change of `.gitignore` makes no file come nor go, from one point to the next", async (t) => {
  const project = new Project(t);
  project.write(".gitignore", "junit.xml\n.env\n/build/\n");
  project.write("sub/.gitignore", "*\n");
  project.commit();
  project.write(".env", "secret");
  project.write("build/x.js", "built");
  project.write("sub/hidden.txt", "mine");
  project.write("dist.js", "mine");
  project.write(":(top)a.txt", "a strange name");
  const point = await takePoint(project.top);

  project.write(".gitignore", "junit.xml\n/dist.js\n/new/\n");
  rmSync(join(project.top, "sub/.gitignore"));
  project.write("new/hidden.txt", "of the agent");
  const found = await changedSince(project.top, point);
  const rules = { ".gitignore": "c", "new/hidden.txt": "a" } as const;
  assert.deepEqual(found, changes(rules));
  // And a point taken with those rules keeps them for the next one.
  const next = await takePoint(project.top, point);
  assert.deepEqual(await changedSince(project.top, next), []);
  const later = await takePoint(project.top);
  project.write("dist.js", "changed");
  assert.deepEqual(await changedSince(project.top, later), []);

  await putBack(project.top, point, found, join(project.top, ".runizer/local/saved"));
  assert.equal(project.read(".env"), "secret");
  assert.equal(existsSync(join(project.top, "new/hidden.txt")), false);
});

test("CG-85 a private file stays private, put back or copied", async (t) => {
  const project = new Project(t);
  const at = (path: string) => join(project.top, path);
  const rights = (path: string) => (statSync(at(path)).mode & 0o777).toString(8);
  project.write("secrets.env", "mine");
  chmodSync(at("secrets.env"), 0o600);
  project.write("tool", "#!/bin/sh\n");
  chmodSync(at("tool"), 0o700);
  const point = await takePoint(project.top);
  for (const path of ["secrets.env", "tool"]) {
    rmSync(at(path));
    project.write(path, "of the agent");
  }
  const found = await changedSince(project.top, point);
  await saveAsBefore(project.top, point, found, at(".runizer/local/saved"));
  await putBack(project.top, point, found, at(".runizer/local/other"));
  for (const path of ["secrets.env", ".runizer/local/saved/secrets.env"]) assert.equal(rights(path), "600");
  assert.equal(rights("tool"), "700");
  assert.equal(rights("src/total.js"), "644");
});

test("WV-51 what a run made goes in git: the files, the index and the branch of the human do not move", async (t) => {
  const project = new Project(t);
  project.write("staged.txt", "of the human");
  project.git("add", "staged.txt");
  project.write("src/total.js", "changed");
  rmSync(join(project.top, "test/total.test.js"));
  await takePoint(project.top);
  const now = () => [project.git("status", "--porcelain=v2"), project.git("symbolic-ref", "HEAD")];
  const before = now();
  const paths = ["src/total.js", "test/total.test.js"];
  assert.equal(await setAside(project.top, "refs/runizer/w/r02", paths, "why"), "refs/runizer/w/r02");
  assert.deepEqual(now(), before);
  assert.equal(
    project.git("show", "--name-status", "--format=%s", "refs/runizer/w/r02"),
    "why\n\nM\tsrc/total.js\nD\ttest/total.test.js",
  );
  // Done again after a stop: it is there already (EN-37).
  assert.equal(await setAside(project.top, "refs/runizer/w/r02", paths, "why"), "refs/runizer/w/r02");
  // The name is taken by something else: nothing is lost, the caller keeps its copy.
  project.write("src/total.js", "changed again");
  assert.equal(await setAside(project.top, "refs/runizer/w/r02", paths, "why"), null);
});

test("CG-8A a link planted where the copies go, or above a file, leads no copy out of the project", async (t) => {
  const project = new Project(t);
  const outside = new Project(t);
  const saved = join(project.top, ".runizer/local/saved");
  project.write("README.md", "staged");
  project.git("add", "README.md");
  project.write("README.md", "on disk");
  outside.write("x.txt", "of somebody else");
  symlinkSync(outside.top, join(project.top, "away"));
  assert.equal(saveAsNow(project.top, ["away/x.txt"], saved), 0);
  project.write(".runizer/local/keep", "");
  symlinkSync(join(outside.top, "new"), saved);
  await assert.rejects(saveStaged(project.top, saved), /none can be kept/);
  assert.throws(() => saveAsNow(project.top, ["README.md"], saved), /none can be kept/);
  assert.ok(!existsSync(join(outside.top, "new")));
});
