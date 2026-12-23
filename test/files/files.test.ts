import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { append, hashOf, names, read, write } from "../../src/files/index.ts";

function folder(t: TestContext): string {
  const made = mkdtempSync(join(tmpdir(), "runizer-"));
  t.after(() => rmSync(made, { recursive: true }));
  return made;
}

test("DR-07 a file is written whole, in folders made on the way, and nothing else is left", (t) => {
  const top = folder(t);
  write(join(top, "a/b/c.txt"), "é\n");
  write(join(top, "a/b/c.txt"), "second");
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

test("a hash is the one that `sha256sum` gives", () =>
  assert.equal(hashOf("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"));
