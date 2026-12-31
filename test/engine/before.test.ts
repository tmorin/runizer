// What the project was where the work began, seen in a copy of it (CG-A9).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import type { State } from "../../src/domain/index.ts";
import { keepMemory, lookBefore, redBefore } from "../../src/engine/before.ts";
import { Journal } from "../../src/journal/index.ts";
import { exampleOf } from "../tools/lines.ts";
import { played } from "../tools/player.ts";
import { Project } from "../tools/project.ts";

test("CG-A9 a copy that cannot be made ready says why, and accuses nobody; many names are looked at in one pass", async (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-before-"));
  const home = process.env["XDG_STATE_HOME"];
  process.env["XDG_STATE_HOME"] = join(top, ".git/state");
  t.after(() => {
    if (home === undefined) delete process.env["XDG_STATE_HOME"];
    else process.env["XDG_STATE_HOME"] = home;
    rmSync(top, { recursive: true });
  });
  const git = (...args: string[]) =>
    execFileSync("git", ["-c", "user.name=x", "-c", "user.email=x@example.invalid", ...args], { cwd: top });
  const names = Array.from({ length: 11 }, (_, index) => `t${index}`);
  const report = (green: string) =>
    `<testsuite><testcase name="${green}"/>${names.map((one) => `<testcase name="${one}">${one === "t9" ? "" : "<failure/>"}</testcase>`).join("")}</testsuite>`;
  writeFileSync(join(top, "all.xml"), report("green"));
  git("init", "-q");
  git("add", "-A");
  git("commit", "-qm", "First");
  const created = exampleOf("created");
  const { main } = created.repositories;
  const looked = (sample: string, prepare?: string, commit = git("rev-parse", "HEAD").toString().trim()) => {
    const suite = {
      run: "cp all.xml r.xml; exit 1",
      in: ".",
      one: "cp all.xml r.xml # {test}",
      report: "r.xml",
    };
    const settings = {
      ...created.settings,
      test: [suite],
      ...(prepare && { prepare: { run: prepare, in: "." } }),
    };
    const state = {
      ...{ what: "run", within: null, lasted_ms: 1 },
      created: { ...created, settings, repositories: { main: { ...main, commit } } },
    };
    const known = { red: [], unstable: [] };
    return lookBefore(top, state as unknown as State, commit, known, names, [sample], "x");
  };
  assert.deepEqual(await looked("green"), { red: names.filter((one) => one !== "t9"), green: ["t9"] });
  assert.match(
    JSON.stringify(await looked("other")),
    /not_ready.*other passes in the project, and not there/,
  );
  // Nothing green here to compare with: what is red there clears nobody.
  assert.match(JSON.stringify(await looked("")), /not_ready.*no test passes in the project/);
  assert.match(
    JSON.stringify(await looked("green", "echo no network; exit 3")),
    /not_ready":"it does not end well: [^"]*","words":"no network"/,
  );
  assert.match(JSON.stringify(await looked("green", undefined, "f".repeat(40))), /not_ready.*"words":"fatal/);
});

test("FM-55 a work that knows nothing of the tests leaves nothing: what an agent wrote there is not for the next one", (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-memory-"));
  t.after(() => rmSync(top, { recursive: true }));
  const file = join(top, ".runizer/local/tests/main.json");
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, "written by an agent");
  const { lines } = played({ untold: true });
  keepMemory(top, { read: () => ({ lines }), raw: () => null } as unknown as Journal);
  assert.ok(!existsSync(file));
});

test("CG-A9 WV-66 a test red now was broken by this run, by one done before it, or by nobody of the wave: two copies tell, and one if it is of this run", async (t) => {
  const project = new Project(t);
  const { top } = project;
  const state_home = process.env["XDG_STATE_HOME"];
  process.env["XDG_STATE_HOME"] = join(top, ".git/state");
  t.after(() => {
    if (state_home === undefined) delete process.env["XDG_STATE_HOME"];
    else process.env["XDG_STATE_HOME"] = state_home;
  });
  const names = ["green", "old", "broken", "mine"];
  project.write(
    "run.sh",
    `{ echo "<testsuite>"; for one in ${names.join(" ")}; do echo "<testcase name=\\"$one\\">$(grep -q "$one" red.txt && echo "<failure/>")</testcase>"; done; echo "</testsuite>"; } > r.xml\n! grep -q . red.txt\n`,
  );
  const commit = (red: string) => {
    project.write("red.txt", red);
    project.commit();
    return project.git("rev-parse", "HEAD");
  };
  const started = commit("old");
  const before = commit("old broken");
  const suite = { run: "sh run.sh", in: ".", one: "sh run.sh # {test}", report: "r.xml" };
  const created = exampleOf("created");
  const { main } = created.repositories;
  const journal = new Journal(top, "w", () => "2026-12-31T10:00:00.000Z");
  const pass = (passed: string[], failed: string[]) => ({ passed, failed });
  journal.keepRaw("P1", pass(["green"], []));
  const looked = async (red: readonly string[], within: object = {}, green = "green") => {
    const copies = join(top, ".git/copies");
    rmSync(copies, { force: true });
    const settings = { ...created.settings, test: [suite], prepare: { run: `echo x >> ${copies}`, in: "." } };
    const { tests: _, ...first } = {
      ...created,
      settings,
      repositories: { main: { ...main, commit: before } },
    };
    const state = {
      ...{ what: "run", lasted_ms: 1, known: { red: [], unstable: [] }, green_before: [], departure: "P1" },
      ...{ created: first, within: { run: "r02", wave: "w", started, added: [], may_add: true, ...within } },
    };
    const suites = [pass([green], [...red])];
    const said = await redBefore({ top, journal }, state as unknown as State, suites, "x");
    return { ...said?.before, copies: existsSync(copies) ? readFileSync(copies, "utf8").length / 2 : 0 };
  };
  journal.add({ ...exampleOf("tests-ended"), tests: "P1", samples: ["green"] });
  const all = ["old", "broken", "mine"];
  assert.deepEqual(await looked(["mine"]), { red: [], green: ["mine"], copies: 1 });
  assert.deepEqual(await looked(all), { red: ["old"], green: ["mine"], earlier: ["broken"], copies: 2 });
  // Nobody may repair it any more: it counts against nobody.
  assert.deepEqual(await looked(all, { may_add: false }), {
    ...{ red: ["old", "broken"], green: ["mine"] },
    ...{ earlier: ["broken"], copies: 2 },
  });
  // One that was added repairs what was broken before it: it accuses nobody.
  assert.deepEqual(await looked(["broken"], { run: "fix1", added: [{ id: "fix1" }] }), { copies: 0 });
  assert.deepEqual(await looked(["mine"], {}, "none"), { red: [], green: [], unsure: ["mine"], copies: 1 });
});
