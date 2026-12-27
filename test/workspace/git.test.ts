import assert from "node:assert/strict";
import { chmodSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { commit, look, position, takePoint, unstage } from "../../src/workspace/index.ts";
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
    ...{ message: join(project.top, "message"), mark: "Runizer: x run" },
  });
  assert.deepEqual(made, { commit: (await position(project.top)).commit });
  const { LC_ALL } = process.env;
  assert.equal(project.read(".git/seen"), `src/total.js\n${LC_ALL ? `LC_ALL=${LC_ALL}\n` : ""}`);
  assert.equal(project.git("show", "--name-only", "--format="), "src/*.txt\nsrc/total.js");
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
