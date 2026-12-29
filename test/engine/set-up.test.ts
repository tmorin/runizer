// What sets up Runizer or a harness, looked at in a folder (CG-24): what stops the work then is in the stories.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { setUpChanged, setUpOf } from "../../src/engine/compare.ts";

const KEPT = ".runizer/waves/20261222-total-91bd";
const CASES: [string, (write: (path: string) => void, top: string) => void, string[]][] = [
  ["the settings of Runizer (S-69)", (write) => write(".runizer/settings.yaml"), [".runizer/settings.yaml"]],
  [
    "the test command that is kept, which the next start runs",
    (write) => write("docs/knowledge/operational/test-command.md"),
    ["docs/knowledge/operational/test-command.md"],
  ],
  ["a new file", (write) => write(".mcp.json"), [".mcp.json"]],
  ["a work before", (write) => write(".runizer/waves/x/result.md"), [".runizer/waves/x/result.md"]],
  [
    "a link to a folder",
    (write, top) => {
      write("set/a.json");
      rmSync(join(top, ".claude"), { recursive: true });
      symlinkSync("set", join(top, ".claude"));
    },
    [".claude", ".claude/local.json", "set/a.json"],
  ],
  ["a removal", (_, top) => rmSync(join(top, ".claude/local.json")), [".claude/local.json"]],
  // What a tool leaves deeper, or in the working folders of others, and what Runizer writes.
  ["a file deeper", (write) => write("node_modules/p/.mcp.json"), []],
  ["the working folder of others", (write) => write(".claude/worktrees/a/b.js"), []],
  ["this work", (write) => write(`${KEPT}/result.md`), []],
  ["what is never committed", (write) => write(".runizer/local/lock"), []],
];
for (const [what, act, expected] of CASES)
  test(`CG-24 ${what}: ${expected.length > 0 ? "a set-up file changed" : "sets nothing up"}`, (t) => {
    const top = mkdtempSync(join(tmpdir(), "runizer-set-up-"));
    t.after(() => rmSync(top, { recursive: true }));
    const write = (path: string, text = "{}") => {
      mkdirSync(dirname(join(top, path)), { recursive: true });
      writeFileSync(join(top, path), text);
    };
    write(".claude/local.json");
    write(".runizer/settings.yaml", "profile: LOW\n");
    const lines = { kept: join(top, KEPT), read: () => ({ lines: [] }) };
    const journal = lines as unknown as Parameters<typeof setUpOf>[1];
    const begun = { top, journal, set_up: setUpOf(top, journal) };
    act(write, top);
    assert.deepEqual(setUpChanged(begun as Parameters<typeof setUpChanged>[0]).sort(), expected);
  });
