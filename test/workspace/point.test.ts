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
import { changedSince, putBack, saveAsBefore, takePoint } from "../../src/workspace/index.ts";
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
