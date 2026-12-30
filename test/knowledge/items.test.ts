import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { readKnowledge } from "../../src/knowledge/index.ts";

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
    written,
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
