import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { learntPaths } from "../../src/engine/learn.ts";
import { hashOf } from "../../src/files/index.ts";
import { itemFile, merged, readKnowledge, relinked, settleItem } from "../../src/knowledge/index.ts";

test("KN-04 KN-53 what the human wrote is read; no valid header, not given; a link to nothing is said", (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-items-"));
  t.after(() => rmSync(top, { recursive: true }));
  const head = "---\ntype: Rule\ntitle: T\ndescription: D\nx-mine: 1\nverified: [human:operator]\n---\n";
  for (const [name, text] of [
    [
      "domain/good-one.md",
      `${head}See [it](../operational/bad.md), [gone](/domain/gone.md), [web](https://x.y).\n`,
    ],
    ["operational/bad.md", "no header\n"],
    ["operational/confirmed.md", `${head}Changed, then confirmed.\n`],
    ["operational/planted.md", head],
    ["domain/index.md", head],
    ["index.md", "the index"],
  ] as const) {
    const path = join(top, "docs/knowledge", name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
  const before = "As Runizer wrote it.\n";
  const written = new Map([
    ["docs/knowledge/domain/good-one.md", head + before],
    ["docs/knowledge/operational/confirmed.md", head.replace("human:operator", "process:1") + before],
  ]);
  const followed = ["domain/good-one", "operational/bad", "operational/confirmed"];
  const { items, problems } = readKnowledge(
    top,
    { written, marked: new Map() },
    followed.map((one) => `docs/knowledge/${one}.md`),
  );
  assert.deepEqual(
    items.map(({ id, edited, verified }) => [id, edited, verified[0]?.by]),
    [
      ["domain/good-one", true, "human:operator"],
      ["operational/confirmed", false, "human:operator"],
    ],
  );
  assert.deepEqual(
    problems.map((one) => one.replace("docs/knowledge/", "").split(" ").slice(0, 3).join(" ")),
    [
      "domain/good-one.md: the link",
      "domain/index.md is not",
      "operational/bad.md has no",
      "operational/planted.md is not",
    ],
  );
});

test("KN-04 the links to an item that changes its name lead where they led, and a merge joins the sources", () => {
  const source = (resource: string) => `  - resource: ${resource}\n`;
  const file = (sources: string, text: string) =>
    `---\ntype: Fact\nx-mine: 1\nsources:\n${sources}---\n${text}\n`;
  const renamed = new Map([["domain/old", "architecture/new"]]);
  const linker = file(
    source("item:domain/old"),
    "[a](old.md#x) [b](/domain/old.md) [web](https://x.y/old.md)",
  );
  const now = relinked(linker, "domain/linker", "domain/linker", renamed);
  assert.match(now, /item:architecture\/new/);
  assert.match(
    now,
    /\[a\]\(\.\.\/architecture\/new\.md#x\) \[b\]\(\/architecture\/new\.md\) \[web\]\(https:\/\/x\.y\/old\.md\)/,
  );
  // Moved to another folder, its own links are read from where it was.
  assert.match(
    relinked(file(source("repo:a"), "[c](other.md)"), "domain/a", "operational/a", new Map()),
    /\(\.\.\/domain\/other\.md\)/,
  );
  // Out of the folder of knowledge, whatever the folder of this process.
  const up = `../../../${basename(dirname(process.cwd()))}/x.md`;
  assert.ok(relinked(`[d](${up})`, "domain/a", "operational/a", new Map()).includes(`](${up})`));
  const stamp = { at: "2026-12-01", by: "process:w-L1", wave: "w" };
  const dated = (at: string) => `generated: { at: ${at} }\nverified: [{ by: process:${at}, at: ${at} }]\n`;
  const one = merged(
    file(source("repo:a") + source("repo:b"), "x").replace("sources", `${dated("2026-11-01")}sources`),
    [file(source("repo:b"), "y").replace("sources", `${dated("2026-01-01")}sources`)],
    "both",
    stamp,
  );
  assert.equal(one.match(/repo:/g)?.length, 2);
  assert.match(one, /x-mine: 1[\s\S]*\nboth\n$/);
  // Nothing was seen again: what was old is still doubtful.
  assert.doesNotMatch(one, /2026-1/);
});

const THEIRS = "# Mine\nx-version: 1.10\nx-id: 12345678901234567890\n";
test("KN-54 KN-03 what the human confirms keeps who verified it before, themselves included, and the fields that are theirs", (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-items-"));
  t.after(() => rmSync(top, { recursive: true }));
  const path = join(top, "docs/knowledge/domain/a.md");
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(
    path,
    `---\n${THEIRS}type: Fact\ntitle: T\ndescription: D\nverified: [{ by: process:w-L1 }]\n---\nx\n`,
  );
  for (const at of ["2026-12-01", "2026-12-02"])
    assert.equal(settleItem(top, "domain/a", "confirm", at), null);
  const now = readFileSync(path, "utf8");
  assert.match(now, /by: process:w-L1\n(.*by: human:operator\n.*at: .*\n){2}/);
  // Nor is what they wrote beside written otherwise, whoever writes the file.
  const stamp = { at: "2026-12-03", by: "process:w-L2", wave: "w" };
  const correct = { id: "P1", do: "correct" as const, item: "domain/a", why: "w", text: "y", sources: [] };
  for (const file of [now, itemFile(now, correct, stamp)]) assert.ok(file.includes(THEIRS), file);
  // Completed by an agent, a header without its title is no more confirmed: its text may have changed since.
  const check = {
    ...{ id: "P2", do: "check" as const, item: "domain/a", sources: [] },
    type: "Fact" as const,
  };
  const bare = itemFile(now.replace("title: T\n", ""), { ...check, title: "T", description: "D" }, stamp);
  assert.match(bare, /by: process:w-L2/);
  assert.doesNotMatch(bare, /human:operator/);
  // What names a field that is replaced is written in full, and nothing crashes.
  const named = "---\ntype: Fact\nverified: &a [x]\nx-mine: *a\n---\nx\n";
  assert.match(itemFile(named, correct, stamp), /x-mine:\n {2}- x\n/);
  // In another encoding, it would lose its letters.
  const latin = Buffer.from(now.replace("\nx\n", "\n\u00e9\n"), "latin1");
  writeFileSync(path, latin);
  assert.match(settleItem(top, "domain/a", "confirm", "2026-12-04") ?? "", /UTF-8/);
  assert.deepEqual(readFileSync(path), latin);
});

test("CG-88 KN-04 the human changes the target of a move before the commit: the removal of its source stays out too", (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-items-"));
  t.after(() => rmSync(top, { recursive: true, force: true }));
  for (const name of ["b", "linker", "new"]) {
    mkdirSync(join(top, "docs/knowledge/domain"), { recursive: true });
    writeFileSync(join(top, `docs/knowledge/domain/${name}.md`), "as it is");
  }
  const hash = hashOf("as it is");
  const applied = [
    { op: "P1", do: "move" as const, item: "domain/b", hash: hashOf("as it was") },
    { op: "P1", do: "move" as const, item: "domain/a" },
    { op: "link", do: "link" as const, item: "domain/linker", hash },
    { op: "P2", do: "add" as const, item: "domain/new", hash },
  ];
  assert.deepEqual(learntPaths(top, { applied }), ["docs/knowledge/domain/new.md"]);
});
