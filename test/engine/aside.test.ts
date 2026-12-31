// The work of a run that waits for another one: kept, put back, then fitted on what that one left (WV-51 to WV-53).
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import type { State } from "../../src/domain/index.ts";
import type { Begun } from "../../src/engine/compare.ts";
import { doSetAside, doTakeAgain } from "../../src/engine/end.ts";
import { Journal } from "../../src/journal/index.ts";
import { between, takePoint } from "../../src/workspace/index.ts";
import { exampleOf } from "../tools/lines.ts";
import { Project } from "../tools/project.ts";

const TEN = Array.from({ length: 10 }, (_, index) => `line ${index}\n`);
const ten = (at: number, text: string) => TEN.with(at, `${text}\n`).join("");

test("WV-51 WV-52 WV-53 EN-37 the work of a run is set aside twice, each time under its own name, and fits again line by line, or not at all", async (t) => {
  const project = new Project(t);
  const { top } = project;
  project.write(".runizer/local/.gitignore", "*");
  project.write(".runizer/waves/.gitignore", "*");
  project.write("shared.txt", TEN.join(""));
  project.commit();
  const start = project.git("rev-parse", "HEAD");
  const created = exampleOf("created");
  const main = { ...created.repositories.main, branch: "main", commit: start };
  const journal = new Journal(top, "w", () => "2026-12-31T10:00:00.000Z");
  const begun = { top, journal } as unknown as Begun;
  const at = (commit: string) => ({ ...created, id: "w", repositories: { main: { ...main, commit } } });
  /** The run, once it made these files on this point: this time is the `directions`th direction. */
  const made = async (restore: string, commit: string, directions: number) => {
    const after = await takePoint(top);
    const files = await between(top, restore, after);
    return {
      ...{ what: "run", state: "running", created: at(commit), within: { run: "r02", wave: "w" } },
      ...{ began: { restore, at: commit }, directions: Array(directions).fill({}) },
      changed: { files, count: files.length, after, launch: "L1" },
    } as unknown as Parameters<typeof doSetAside>[1];
  };
  const again = async (run: object, commit: string) => {
    const wave = {
      what: "wave",
      state: "supervising",
      created: at(commit),
      waiting: { run },
      runs: [],
      branch: null,
    };
    await doTakeAgain(begun, wave as unknown as State);
    const line = journal.read().lines.at(-1);
    assert.equal(line?.kind, "taken-again");
    return line;
  };
  const aside = async (run: Parameters<typeof doSetAside>[1]) => {
    await doSetAside(begun, run);
    const line = journal.read().lines.at(-1);
    assert.equal(line?.kind, "set-aside");
    return line;
  };

  const first = await takePoint(top);
  project.write("shared.txt", ten(0, "of r02"));
  project.write("two.txt", "two");
  const run = await made(first, start, 0);
  assert.equal((await aside(run)).kept, "refs/runizer/w/r02");
  assert.equal(project.git("status", "--porcelain"), "");

  // The run added changes the same file, elsewhere: both are there.
  project.write("shared.txt", ten(9, "of fix1"));
  project.commit();
  const fixed = project.git("rev-parse", "HEAD");
  const taken = await again(run, fixed);
  assert.equal(project.read("shared.txt"), ten(0, "of r02").replace("line 9", "of fix1"));
  assert.equal(project.read("two.txt"), "two");
  assert.deepEqual([taken.unfit, taken.commit, taken.changed?.count], [undefined, fixed, 2]);

  // A second time: a name of its own, and the first one is still there.
  const second = await made(taken.restore, fixed, 1);
  assert.equal((await aside(second)).kept, "refs/runizer/w/r02-2");
  assert.equal(project.git("show", "refs/runizer/w/r02:shared.txt"), ten(0, "of r02").trim());
  assert.match(project.git("show", "refs/runizer/w/r02-2:shared.txt"), /of r02[\s\S]*of fix1/);

  // The same line, changed by both: nothing is written, not even the file that fits.
  project.write("shared.txt", ten(0, "of fix2"));
  project.commit();
  const before = await takePoint(top);
  const refused = await again(second, project.git("rev-parse", "HEAD"));
  assert.match(refused.unfit ?? "", /both changed shared\.txt$/);
  assert.deepEqual(await between(top, before, await takePoint(top)), []);

  // The human changed another line meanwhile, and did not commit it: it would go in the commit of r02 (CG-88).
  project.write("shared.txt", ten(9, "of fix1"));
  project.commit();
  const last = project.git("rev-parse", "HEAD");
  project.write("shared.txt", ten(9, "of fix1").replace("line 5", "of the human"));
  const mixed = await again(second, last);
  assert.match(mixed.unfit ?? "", /in no commit, and left alone\): both changed shared\.txt$/);
  assert.match(project.read("shared.txt") ?? "", /^line 0\n[\s\S]*of the human/);
  project.git("checkout", "shared.txt");

  // Once looked at, a file of the run is changed by somebody else: it is named, and does not come back with the run.
  const point = await takePoint(top);
  project.write("three.txt", "three");
  const third = await made(point, last, 2);
  project.write("three.txt", "of the human");
  const line = await aside(third);
  assert.deepEqual([line.kept, line.others], ["refs/runizer/w/r02-3", ["three.txt"]]);
  assert.equal(project.git("show", "refs/runizer/w/r02-3:three.txt"), "of the human");

  // A folder is where its file was, or a file where its folder was, or one that git ignores: nothing is written over.
  project.write("three.txt/kept.txt", "of fix2");
  project.commit();
  const now = project.git("rev-parse", "HEAD");
  assert.match((await again(third, now)).unfit ?? "", /both changed three\.txt$/);
  assert.equal(project.read("three.txt/kept.txt"), "of fix2");
  const bare = await takePoint(top);
  project.write("four/a.txt", "four");
  const fourth = await made(bare, now, 3);
  await aside(fourth);
  rmSync(join(top, "four"), { recursive: true, force: true });
  project.write("four", "of fix3");
  project.commit();
  const over = project.git("rev-parse", "HEAD");
  assert.match((await again(fourth, over)).unfit ?? "", /both changed four\/a\.txt$/);
  project.git("rm", "-q", "four");
  project.write(".gitignore", "a.txt\n");
  project.commit();
  project.write("four/a.txt", "a secret");
  const hidden = await again(fourth, project.git("rev-parse", "HEAD"));
  assert.match(hidden.unfit ?? "", /both changed four\/a\.txt$/);
  assert.equal(project.read("four/a.txt"), "a secret");
});
