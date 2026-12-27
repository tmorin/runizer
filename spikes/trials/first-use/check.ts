// node check.ts <folder> <result.json>: the command given, tried without any agent.
import { spawnSync } from "node:child_process";
import { globSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { withName } from "../../../src/shell/index.ts";
import { readReport } from "../../../src/shell/report.ts";
const [, , top, file] = process.argv as string[];
const { run, one, in: inside, report } = JSON.parse(readFileSync(file, "utf8")).fields;
const folder = join(top, inside ?? ".");
const files = () => [report].flat().flatMap((path: string) => globSync(path, { cwd: folder })).map((path) => join(folder, path));
const pass = (command: string) => {
  for (const old of files()) rmSync(old);
  const from = Date.now(), ended = spawnSync("sh", ["-c", command], { cwd: folder, encoding: "utf8", maxBuffer: 1 << 28, timeout: 20 * 60_000 });
  const read = files().map((path) => readReport(readFileSync(path, "utf8")));
  return { exit: ended.status, s: (Date.now() - from) / 1000, files: read.length, passed: read.flatMap((r) => r.passed), failed: read.flatMap((r) => r.failed), words: (ended.stdout + ended.stderr).trim().slice(-200) };
};
const show = (what: string, { passed, failed, ...rest }: ReturnType<typeof pass>) => console.log(what, JSON.stringify({ passed: passed.length, failed: failed.slice(0, 5), some: passed.slice(0, 3), ...rest }));
const all = pass(run);
show("all   ", all);
for (const name of new Set([all.passed[0], all.passed.at(-1)])) if (name) show(`one    ${JSON.stringify(name)}`, pass(withName(one, typeof name === "string" ? name : (name as { name: string }).name)));
show("absent", pass(withName(one, "no such test, surely")));
console.log("git   ", spawnSync("git", ["status", "--short"], { cwd: top, encoding: "utf8" }).stdout || "nothing changed");
