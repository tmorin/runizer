import assert from "node:assert/strict";
import { chmodSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { makeIndex } from "../../src/engine/knowledge.ts";
import { Project } from "../tools/project.ts";
import { F, FILES, needs, verdict, work } from "../tools/results.ts";

const ITEM = "---\ntype: Fact\ntitle: The total is in one file\ndescription: Read before changing it.\n---\n";

test("KN-20 KN-02 KN-44 an item is given; what an agent writes there is in no commit, and the index is", (t) => {
  const project = new Project(t);
  project.write("docs/knowledge/domain/total.md", `${ITEM}Said by the human.\n`);
  // Of an older version: it counts for nothing, and stops nothing.
  project.write(".runizer/waves/20260101-old/journal.jsonl", '{"n":1,"kind":"created","form":1}\n');
  project.commit();
  const files = {
    ...FILES,
    "docs/knowledge/domain/added.md": `${ITEM}x\n`,
    "docs/knowledge/domain/total.md": "x",
    // Named by nobody: put back in the same launch, each with its copies.
    "src/unnamed.js": "x",
  };
  const unnamed = ["src/unnamed.js"];
  project.agentsAnswer({ result: needs() }, { result: work(), files, unnamed }, { result: verdict() });
  const run = project.runizer("start", "--run", "Two decimals");
  assert.match(run.stdout, /knowledge, which only the script writes, put back/);
  assert.match(project.launches()[0]?.brief ?? "", /> Said by the human\./);
  assert.equal(project.has("docs/knowledge/domain/added.md"), false);
  assert.equal(project.has("src/unnamed.js"), false);
  assert.match(project.read("docs/knowledge/domain/total.md"), /Said by the human/);
  const committed = project.git("log", "-1", "--name-only", "--format=").split("\n");
  assert.deepEqual(
    committed.filter((one) => one.startsWith("docs/")),
    ["docs/knowledge/index.md"],
  );
  assert.match(project.read("docs/knowledge/index.md"), /\(domain\/total\.md\): Read before.*not confirmed/);
  assert.equal(project.status(), "");
  const launched = project.journal().find((one) => one.kind === "launch-started");
  assert.deepEqual(launched?.["knowledge"], ["domain/total"]);
});

test("KN-02 an index that Runizer did not make is left as it is, in no commit", async (t) => {
  const project = new Project(t);
  project.write("docs/knowledge/domain/total.md", `${ITEM}Said by the human.\n`);
  project.write("docs/knowledge/index.md", "# Written by hand\n");
  project.commit();
  assert.deepEqual((await makeIndex(project.top)).paths, []);
  assert.equal(project.read("docs/knowledge/index.md"), "# Written by hand\n");
});

const fact = (id: string, family: string, title: string, source: object) => ({
  ...{ id, do: "add", family, type: "Fact", title, description: "Read before changing the total." },
  ...{ text: `${title}.`, sources: [source] },
});
const DOMAIN = fact("P1", "domain", "A total is shown with two decimals", {
  ...{ resource: "human", quote: "Two decimals" },
});
const BUILT = fact("P2", "architecture", "One function makes the total", {
  ...{ resource: "repo:src/total.js", quote: "export const total" },
});
const RUN = fact("P3", "operational", "The tests need Node alone", {
  ...{ resource: "command:node -e 0", exit: 0, harmless: true },
});
const learnt = (...operations: object[]) => ({
  result: { outcome: "done", reason: "", statements: [], fields: { operations }, question: null },
});
const agreed = (...harmless: string[]) => ({ result: verdict({ fields: { harmless } }) });

test("RN-60 RN-61 KN-10 KN-11 a run learns one fact in each family, in its commit, and the next receives them @common", (t) => {
  const project = new Project(t);
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }],
    ...[learnt(DOMAIN, BUILT, RUN), agreed("P3")],
    ...[{ result: needs() }, { result: work() }, { result: verdict() }],
  );
  project.runizer("start", "--run", "Two decimals");
  const committed = project.git("log", "-1", "--name-only", "--format=").split("\n");
  for (const path of ["domain/a-total-is-shown-with-two-decimals", "operational/the-tests-need-node-alone"])
    assert.ok(committed.includes(`docs/knowledge/${path}.md`), committed.join(" "));
  assert.ok(committed.includes("docs/knowledge/index.md"));
  const written = project.read("docs/knowledge/operational/the-tests-need-node-alone.md");
  assert.match(written, /generated:[\s\S]*verified:\n {2}- by: process:[\s\S]*x-runizer-exit: 0/);
  project.runizer("start", "--run", "Two decimals");
  const given = project
    .launches()
    .slice(5)
    .map((one) => one.brief)
    .join("\n");
  for (const said of [DOMAIN, BUILT, RUN]) assert.match(given, new RegExp(said["title"] as string));
});

test("KN-25 RN-63 RN-72 what the human removed is named to the author and the reader; a commit that a hook refuses for an item is made without it", (t) => {
  const project = new Project(t);
  project.write("docs/knowledge/domain/old.md", `${ITEM}Prices are in cents.\n`);
  project.commit();
  project.git("rm", "-q", "docs/knowledge/domain/old.md");
  project.git("commit", "-qm", "not true");
  const hook = "#!/bin/sh\n! git diff --cached --name-only | grep -q '^docs/knowledge/architecture'\n";
  project.write(".git/hooks/pre-commit", hook);
  chmodSync(join(project.top, ".git/hooks/pre-commit"), 0o755);
  const no = { ...F, on: "P2", text: "The file does not say that" };
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }],
    ...[
      learnt(BUILT),
      { result: verdict({ outcome: "rework", statements: [no], fields: { harmless: [] } }) },
    ],
    ...[
      learnt(BUILT),
      { result: verdict({ statements: [{ ...no, status: "closed" }], fields: { harmless: [] } }) },
    ],
  );
  project.runizer("start", "--run", "Two decimals");
  const [, , , author, reader, again] = project.launches().map((one) => one.brief);
  for (const brief of [author, reader])
    assert.match(brief ?? "", /human removed[\s\S]*> Prices are in cents/);
  assert.match(again ?? "", /The file does not say that/);
  assert.equal(project.has("docs/knowledge/architecture/one-function-makes-the-total.md"), false);
  assert.equal(project.git("status", "--porcelain", "--", "docs", "src"), "");
  assert.match(project.read(`${project.runs()[0]}/result.md`), /not written, the project refuses the commit/);
  assert.match(project.git("log", "-1", "--format=%B"), /Runizer: .* run/);
});
