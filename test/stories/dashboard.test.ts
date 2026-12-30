// To see (WP-20): one page, written when it is asked for.
import assert from "node:assert/strict";
import { readdirSync, renameSync, statSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { PROGRAM, Project } from "../tools/project.ts";
import { ASK } from "../tools/results.ts";
import { STOP } from "../tools/wave.ts";

/** All that the folder holds, but the page: what each file weighs, and when it was written. */
const held = ({ top }: Project) =>
  readdirSync(top, { recursive: true, encoding: "utf8" })
    .sort()
    .map((name) => [name, statSync(join(top, name))] as const)
    // A folder is dated by what is written in it.
    .filter(([name, one]) => one.isFile() && !name.endsWith("dashboard.html"))
    .map(([name, one]) => [name, one.size, one.mtimeMs]);

test("CG-95 dashboard writes the page of a work stopped at its question, and only that @common", (t) => {
  const project = new Project(t);
  // Asked for while the first agent works: what it writes is put down to no agent.
  const asks = [process.execPath, PROGRAM, "dashboard"];
  project.agentsAnswer({ ...STOP, runs: asks }, { result: ASK });
  project.runizer("start", "--run", "x");
  const before = held(project);
  const said = project.runizer("dashboard").stdout;
  assert.match(said, /^The page of \S+: \/.*\/\.runizer\/local\/dashboard\.html\n/);
  const page = project.read(".runizer/local/dashboard.html");
  assert.match(page, /<title>awaited: /);
  assert.match(page, /How many decimals\?[\s\S]*runizer answer q-1 /);
  assert.deepEqual(held(project), before);
  const changed = project.journal().filter((one) => one.kind === "changed");
  assert.deepEqual(
    changed.map((one) => one["ignored_count"]),
    [0, 0],
  );
  // Given up, it has freed the folder: its page is still written.
  project.runizer("close");
  project.runizer("dashboard");
  assert.match(project.read(".runizer/local/dashboard.html"), /<title>over: [\s\S]*Given up:[\s\S]*In all: /);
  // Nothing is written where a link leads.
  renameSync(join(project.top, ".runizer/local"), join(project.top, "elsewhere"));
  symlinkSync("../elsewhere", join(project.top, ".runizer/local"));
  assert.match(project.runizer("dashboard").stdout, /^Refused \(CG-05\)/);
});
