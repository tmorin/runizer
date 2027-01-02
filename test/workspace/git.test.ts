import assert from "node:assert/strict";
import { chmodSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { WAVES } from "../../src/domain/index.ts";
import { madeSince } from "../../src/workspace/commit.ts";
import {
  commit,
  look,
  madeOn,
  position,
  takePoint,
  unchangedSince,
  unstage,
} from "../../src/workspace/index.ts";
import { namesIn } from "../../src/workspace/point.ts";
import { Project } from "../tools/project.ts";

test("RN-72 a hook finds what it finds in the terminal of the human: its patterns, its language", async (t) => {
  const project = new Project(t);
  project.write(
    ".git/hooks/pre-commit",
    `#!/bin/sh
git diff --cached --name-only -- '*.js' > .git/seen
env | grep -E '^(LC_ALL|GIT_LITERAL_PATHSPECS|GIT_OPTIONAL_LOCKS)=' >> .git/seen
exit 0
`,
  );
  chmodSync(join(project.top, ".git/hooks/pre-commit"), 0o755);
  project.write("src/total.js", "// changed\n");
  // Only the first one: a star in a name is a star.
  project.write("src/*.txt", "asked");
  project.write("src/other.txt", "not asked");
  project.write("message", "a commit\n\nRunizer: x run");
  const made = await commit(project.top, ["src/total.js", "src/*.txt"], {
    ...{ verified: await takePoint(project.top), apart: [] },
    ...{ message: join(project.top, "message"), mark: "Runizer: x run", keeps: () => true, again: false },
  });
  assert.deepEqual(made, { commit: (await position(project.top)).commit });
  const { LC_ALL } = process.env;
  assert.equal(project.read(".git/seen"), `src/total.js\n${LC_ALL ? `LC_ALL=${LC_ALL}\n` : ""}`);
  assert.equal(project.git("show", "--name-only", "--format="), "src/*.txt\nsrc/total.js");
});

test("KN-27 EN-35 the item of the test command in a commit found after a stop is ours, not a hook's", async (t) => {
  const project = new Project(t);
  const from = (await position(project.top)).commit ?? "";
  project.write("docs/knowledge/operational/test-command.md", "kept");
  project.git("add", "-A");
  project.git("commit", "-qm", "a closing\n\nRunizer: x closing");
  const since = (item: string) =>
    madeSince(project.top, from, [], {
      ...{ verified: "", learnt: ["docs/knowledge/domain/learnt.md"] },
      mark: "Runizer: x closing",
      keeps: (one) => one === item,
    });
  const { commit } = await position(project.top);
  assert.deepEqual((await since("kept"))?.made, { commit });
  // Its command is not the one that was tried: a hook wrote it.
  assert.deepEqual((await since("tried"))?.made, {
    commit,
    other: ["docs/knowledge/operational/test-command.md"],
  });
  // Of the other items, those that the run wrote, and no other.
  for (const name of ["learnt", "hook"]) project.write(`docs/knowledge/domain/${name}.md`, "x");
  project.git("add", "-A");
  project.git("commit", "-q", "--amend", "--no-edit");
  assert.deepEqual((await since("kept"))?.made, {
    commit: (await position(project.top)).commit,
    other: ["docs/knowledge/domain/hook.md"],
  });
});

test("KN-12 a document that git ignores, or that changed since the start, is not as the starting commit holds it", async (t) => {
  const project = new Project(t);
  project.write(".gitignore", "ignored.md\n");
  project.write("changed.md", "x");
  project.write("same.md", "x");
  symlinkSync("ignored.md", join(project.top, "link.md"));
  project.commit();
  const start = (await position(project.top)).commit ?? "";
  for (const name of ["changed.md", "ignored.md", "new.md"]) project.write(name, "of an agent");
  // Git then says nothing of a change to it.
  project.git("update-index", "--assume-unchanged", "changed.md");
  const same = await unchangedSince(project.top, start);
  assert.deepEqual(
    ["changed.md", "ignored.md", "new.md", "link.md", "same.md"].filter((path) => same.has(path)),
    ["same.md"],
  );
});

test("somebody else holds the index for a moment: git is asked again", async (t) => {
  const project = new Project(t);
  project.write("new.txt", "x");
  project.git("add", "new.txt");
  project.write(".git/index.lock", "");
  setTimeout(() => rmSync(join(project.top, ".git/index.lock")), 400);
  await unstage(project.top);
  assert.equal(project.git("status", "--porcelain"), "?? new.txt");
});

test("CG-87 a file that we may not read is out of reach; `root` may read them all", async (t) => {
  const project = new Project(t);
  project.write("private.txt", "x");
  chmodSync(join(project.top, "private.txt"), 0);
  const closed = process.getuid?.() === 0 ? [] : ["private.txt"];
  assert.deepEqual((await look(project.top)).out_of_reach, closed);
  assert.equal(
    (await namesIn(project.top, await takePoint(project.top))).includes("private.txt"),
    !closed[0],
  );
});

test("CG-91 what somebody else committed is known by its files; a history written again is no commit on top", async (t) => {
  const project = new Project(t);
  const { top } = project;
  const from = (await position(top)).commit ?? "";
  project.write("a b.txt", "mine");
  project.write(`${WAVES}/w/journal.jsonl`, "ours");
  project.commit();
  const made = await madeOn(top, from);
  assert.deepEqual(made?.files, ["a b.txt"]);
  const last = (await position(top)).commit ?? "";
  project.git("commit", "-q", "--amend", "-m", "other");
  assert.equal(await madeOn(top, last), null);
});
