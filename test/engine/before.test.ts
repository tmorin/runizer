// What the project was where the work began, seen in a copy of it (CG-A9).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import type { State } from "../../src/domain/index.ts";
import { keepMemory, lookBefore } from "../../src/engine/before.ts";
import type { Journal } from "../../src/journal/index.ts";
import { exampleOf } from "../tools/lines.ts";
import { played } from "../tools/player.ts";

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
    return lookBefore(top, state as unknown as State, known, names, [sample], "x");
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
