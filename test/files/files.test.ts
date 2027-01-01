import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { append, imprint, names, read, readInside, write } from "../../src/files/index.ts";

function folder(t: TestContext): string {
  const made = mkdtempSync(join(tmpdir(), "runizer-"));
  t.after(() => rmSync(made, { recursive: true }));
  return made;
}

test("DR-07 a file is written whole, in folders made on the way, and nothing else is left", (t) => {
  const top = folder(t);
  write(join(top, "a/b/c.txt"), "é\n");
  // The rights of a program, and those of a private file, are kept: the usual ones would open it.
  for (const rights of [0o755, 0o600]) {
    chmodSync(join(top, "a/b/c.txt"), rights);
    write(join(top, "a/b/c.txt"), "second");
    assert.equal(statSync(join(top, "a/b/c.txt")).mode & 0o777, rights);
  }
  assert.equal(read(join(top, "a/b/c.txt")), "second");
  assert.deepEqual(readdirSync(join(top, "a/b")), ["c.txt"]);
});

test("DR-07 a write that fails leaves the folder as it was", (t) => {
  const top = folder(t);
  mkdirSync(join(top, "taken/inside"), { recursive: true });
  assert.throws(() => write(join(top, "taken"), "text"));
  assert.deepEqual(readdirSync(top), ["taken"]);
});

test("CG-04 what is added goes at the end", (t) => {
  const path = join(folder(t), "new/lines");
  append(path, "one\n");
  append(path, "two\n");
  assert.equal(readFileSync(path, "utf8"), "one\ntwo\n");
});

test("what does not exist is nothing, not an error", (t) => {
  const top = folder(t);
  assert.equal(read(join(top, "none")), undefined);
  assert.deepEqual(names(join(top, "none")), []);
  writeFileSync(join(top, "b"), "");
  writeFileSync(join(top, "a"), "");
  assert.deepEqual(names(top), ["a", "b"]);
});

test("CG-24 the imprint of files ends, whatever the links, and says what changed", (t) => {
  const top = folder(t);
  const link = (to: string, path: string) => symlinkSync(to, join(top, path));
  execFileSync("mkfifo", [join(top, "pipe")]);
  for (let level = 0; level < 25; level += 1) {
    mkdirSync(join(top, `set/${level}`), { recursive: true });
    for (const name of ["a", "b"]) link(`../${level + 1}`, `set/${level}/${name}`);
  }
  link("../pipe", "set/pipe");
  link("..", "set/up");
  link("/etc", "set/outside");
  writeFileSync(join(top, "set/0/file"), "one");
  const seen = () => imprint(top, ["set", "nothing"], ["set/3"]);
  const before = seen();
  assert.equal(before.get("set/outside"), "link to /etc");
  assert.ok(before.size < 200 && !before.has("set/3"));
  assert.deepEqual(seen(), before);
  writeFileSync(join(top, "set/0/file"), "two");
  assert.notEqual(seen().get("set/0/file"), before.get("set/0/file"));
});

test("CG-24 a link put aside a folder does not hide the name of what changes in it", (t) => {
  const top = folder(t);
  write(join(top, "set/waves/old"), "old");
  const before = imprint(top, ["set"], []);
  symlinkSync("waves", join(top, "set/a"));
  write(join(top, "set/waves/new"), "new");
  const now = imprint(top, ["set"], []);
  assert.deepEqual([...now.keys()].filter((path) => !before.has(path)).sort(), ["set/a", "set/waves/new"]);
});

test("CG-13 only a text of the folder is read inside it: nothing outside, no folder, no pipe, nothing huge", (t) => {
  const top = folder(t);
  const outside = join(folder(t), "secret.txt");
  writeFileSync(outside, "secret");
  write(join(top, "a/b.txt"), "b");
  writeFileSync(join(top, "huge"), "x".repeat(2_000_001));
  execFileSync("mkfifo", [join(top, "pipe")]);
  symlinkSync(outside, join(top, "out"));
  symlinkSync("a/b.txt", join(top, "in"));
  write(join(top, "own/x"), "x");
  symlinkSync("own", join(top, "way"));
  assert.equal(readInside(top, "a/b.txt", ["own"]), "b");
  assert.equal(readInside(top, "in", ["own"]), "b");
  const nothing = [
    "out",
    `../${outside.split("/").slice(-2).join("/")}`,
    "a",
    ".",
    "",
    "pipe",
    "huge",
    "no",
    "a/b.txt/c",
    "own/x",
    "/own/x",
    "./a/../own/x",
    `../${top.split("/").at(-1)}/own/x`,
    "way/x",
  ];
  for (const path of nothing) assert.equal(readInside(top, path, ["own"]), undefined, path);
});
