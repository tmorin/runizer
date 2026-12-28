// Loaded before the working process (`--import`), and by nothing else: it kills it at the moment asked, as a crash would (DR-12).
// STOPS names a folder. `asked.json` holds the moments still to come, each a pattern: the one that reaches the first is
// killed there, or asked to pause when it begins with `pause ` (CG-93); `a then b` waits for `a`, then for `b`.
import childProcess from "node:child_process";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";

/** They change nothing, or only a file of ours that nobody reads again: a stop there is the same as one before what comes next. */
const READS =
  /^git (ls-files|rev-parse|hash-object|ls-tree|cat-file|diff-tree|log|show-ref|check-ignore|symbolic-ref|status|mktree|write-tree|read-tree|show|var|version|config)$/;

const folder = process.env["STOPS"];
if (folder && /\/engine\/main\.[jt]s$/.test(process.argv[1] ?? "")) {
  const { readFileSync, writeFileSync, writeSync } = fs;
  const [asked = "", ...later]: string[] = JSON.parse(readFileSync(join(folder, "asked.json"), "utf8"));
  const pauses = asked.startsWith("pause ");
  const steps = asked
    .replace(/^pause /, "")
    .split(" then ")
    .filter(Boolean)
    .map((one) => new RegExp(one));
  const moment = (name: string, half?: () => unknown): void => {
    // A file written beside, before it takes its name: the same as before the whole.
    if (/\.[0-9a-f]{8}$/.test(name)) return;
    if (!steps[0]?.test(name)) return;
    steps.shift();
    if (steps.length > 0) return;
    writeFileSync(join(folder, "asked.json"), JSON.stringify(later));
    if (pauses) {
      process.kill(process.pid, "SIGTERM");
      return;
    }
    half?.();
    process.kill(process.pid, "SIGKILL");
    for (;;);
  };
  const patched = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  const second = ["renameSync", "linkSync", "copyFileSync", "cpSync", "symlinkSync"];
  for (const name of ["writeFileSync", "rmSync", ...second]) {
    const real = patched[name]?.bind(fs);
    patched[name] = (...args) => {
      // A line of the journal is promised in `next.json` before it is written: the moment before the line is before that.
      const text = String(args[1]);
      const row = /^\{"length":\d+,"hash"/.test(text) ? JSON.parse(JSON.parse(text).row) : null;
      const what = row
        ? ["line", row.kind, row.of, row.to].filter(Boolean).join(" ")
        : `${name} ${args[second.includes(name) ? 1 : 0]}`;
      moment(what);
      return real?.(...args);
    };
  }
  // A line of the journal, in its middle.
  patched["writeSync"] = (file, bytes) => {
    const kind = /"kind":"([^"]*)"/.exec(String(bytes).slice(0, 200))?.[1];
    moment(`half ${kind}`, () => writeSync(file as number, (bytes as Buffer).subarray(0, 40)));
    return writeSync(file as number, bytes as Buffer);
  };
  // A program: before it, then once it has begun.
  const { spawn } = childProcess;
  const programs = childProcess as unknown as Record<string, unknown>;
  programs["spawn"] = (...args: Parameters<typeof spawn>) => {
    const words = args[1] ?? [];
    const what = `${args[0]} ${words.filter((one) => !/^-c$|=/.test(one))[0] ?? ""}`;
    if (args[0] === "git" && READS.test(what) && !words.includes("-m")) return spawn(...args);
    moment(`before ${what}`);
    const child = spawn(...args);
    moment(`during ${what}`);
    return child;
  };
  syncBuiltinESMExports();
}
