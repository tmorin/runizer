// Loaded before the working process (`--import`), and by nothing else: it kills it at the moment asked, as a crash would (DR-12).
// STOPS names a folder: `asked.json` holds the moments, one for each process that starts: below zero, it is asked to pause there (CG-93); `seen` gets one mark for each moment.
import childProcess from "node:child_process";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";

/** They change nothing, or only a file of ours that nobody reads again: a stop there is the same as one before what comes next. */
const READS =
  /^git (ls-files|rev-parse|hash-object|ls-tree|cat-file|diff-tree|log|show-ref|check-ignore|symbolic-ref|status|mktree|write-tree|read-tree|show|var|version|config)$/;

const folder = process.env["STOPS"];
if (folder && /\/engine\/main\.[jt]s$/.test(process.argv[1] ?? "")) {
  const { openSync, readFileSync, writeFileSync, writeSync } = fs;
  const seen = openSync(join(folder, "seen"), "a");
  const [asked = 0, ...left]: number[] = JSON.parse(readFileSync(join(folder, "asked.json"), "utf8"));
  writeFileSync(join(folder, "asked.json"), JSON.stringify(left));
  const at = Math.abs(asked);
  const pauses = asked < 0;
  let count = 0;
  /** `half`: what may be done of it before the end. */
  const moment = (name: string, half?: () => unknown): void => {
    count += 1;
    writeSync(seen, `${name}\n`);
    if (count !== at) return;
    if (pauses) {
      process.kill(process.pid, "SIGTERM");
      return;
    }
    half?.();
    process.kill(process.pid, "SIGKILL");
    for (;;);
  };
  type Changes =
    "writeFileSync" | "renameSync" | "linkSync" | "rmSync" | "symlinkSync" | "copyFileSync" | "cpSync";
  const all: readonly Changes[] = [
    ...([
      "writeFileSync",
      "renameSync",
      "linkSync",
      "rmSync",
      "symlinkSync",
      "copyFileSync",
      "cpSync",
    ] as const),
  ];
  const patched = fs as unknown as Record<string, (...args: unknown[]) => unknown>;
  for (const name of all) {
    const real = patched[name]?.bind(fs);
    patched[name] = (...args) => {
      moment(name);
      return real?.(...args);
    };
  }
  // A line of the journal: before it, then in its middle.
  patched["writeSync"] = (file, bytes) => {
    moment("append");
    moment("half a line", () => writeSync(file as number, (bytes as Buffer).subarray(0, 40)));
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
