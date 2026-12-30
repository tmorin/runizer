import assert from "node:assert/strict";
import { test } from "node:test";
import { makeIndex } from "../../src/engine/knowledge.ts";
import { Project } from "../tools/project.ts";
import { FILES, needs, verdict, work } from "../tools/results.ts";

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
