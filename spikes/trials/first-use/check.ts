// node check.ts <folder> <result.json> [what it printed]: the command given, tried without any agent. An agent wrote it:
// it is shown first, and played only with the print of what was read. No list of forbidden options would be complete.
// Then no shell, a list of programs, a small environment; only files that git does not follow are removed.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { globSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { join, sep } from "node:path";
import { readReport } from "../../../src/shell/report.ts";
const [, , given, file, seen] = process.argv as string[];
const top = realpathSync(given);
const { run, one, in: inside, report } = JSON.parse(readFileSync(file, "utf8")).fields;
const shown = JSON.stringify({ run, one, inside, report }, null, 1)
  // What cannot be seen is shown.
  .replace(/[^\x20-\x7e\n]/g, (one) => `\\u${one.charCodeAt(0).toString(16).padStart(4, "0")}`);
const print = createHash("sha256").update(shown).digest("hex").slice(0, 12);
if (seen !== print) {
  console.log(`${shown}\nRead it. If it only runs the tests of this project: node check.ts ${given} ${file} ${print}`);
  process.exit(1);
}
const PROGRAMS = ["npm", "npx", "node", "python3", "pytest", "java", "mvn", "./mvnw"];
const { PATH, HOME, JAVA_HOME, LANG } = process.env;
const within = (path: string) => {
  const real = realpathSync(path);
  if (real !== top && !real.startsWith(top + sep)) throw new Error(`outside the project: ${path}`);
  return real;
};
const folder = within(join(top, inside ?? "."));
const followed = (path: string) => spawnSync("git", ["ls-files", "--error-unmatch", path], { cwd: top }).status === 0;
const files = () => [report].flat().flatMap((path: string) => globSync(path, { cwd: folder })).map((path) => {
  const real = within(join(folder, path));
  if (!real.endsWith(".xml") || followed(real)) throw new Error(`not a result file: ${path}`);
  return real;
});
/** The commands of a line: words, quotes, `;` and `&&`, and nothing else of the shell. */
function commandsOf(line: string, name: string) {
  const commands: { words: string[]; onlyAfterSuccess: boolean }[] = [{ words: [], onlyAfterSuccess: false }];
  for (const [part] of line.matchAll(/&&|;|(?:'[^']*'|"[^"$`\\]*"|[^\s;&|<>$`"'()*?#~\\!])+|\S/g)) {
    if (part === ";" || part === "&&") commands.push({ words: [], onlyAfterSuccess: part === "&&" });
    else if (/^[^'"\w.\/{@%+,:=-]$/.test(part)) throw new Error(`not played without a shell: ${part} in ${line}`);
    else commands.at(-1)?.words.push(part.replace(/'([^']*)'|"([^"]*)"/g, (_, a, b) => a ?? b).replaceAll("{test}", () => name));
  }
  return commands.filter(({ words }) => words.length > 0);
}
const pass = (line: string, name = "") => {
  const commands = commandsOf(line, name);
  for (const old of files()) rmSync(old);
  const from = Date.now();
  let exit = 0, out = "";
  for (const { words, onlyAfterSuccess } of commands) {
    if (onlyAfterSuccess && exit !== 0) continue;
    const first = words.findIndex((word) => !/^[A-Z_]+=/.test(word));
    const [program = "", ...rest] = words.slice(first);
    if (!PROGRAMS.includes(program)) throw new Error(`not in the list of programs: ${program}`);
    const env = { PATH, HOME, JAVA_HOME, LANG, ...Object.fromEntries(words.slice(0, first).map((word) => word.split(/=(.*)/s).slice(0, 2))), npm_config_yes: "false" };
    const ended = spawnSync(program, rest, { cwd: folder, env, encoding: "utf8", maxBuffer: 1 << 28, timeout: 20 * 60_000 });
    exit = ended.status ?? 1;
    out += ended.stdout + ended.stderr;
  }
  const read = files().map((path) => readReport(readFileSync(path, "utf8")));
  return { exit, s: (Date.now() - from) / 1000, files: read.length, passed: read.flatMap((r) => r.passed), failed: read.flatMap((r) => r.failed), words: out.trim().slice(-200) };
};
const show = (what: string, { passed, failed, ...rest }: ReturnType<typeof pass>) => console.log(what, JSON.stringify({ passed: passed.length, failed: failed.slice(0, 5), some: passed.slice(0, 3), ...rest }));
const all = pass(run);
show("all   ", all);
for (const name of new Set([all.passed[0], all.passed.at(-1)])) if (name) show(`one    ${JSON.stringify(name)}`, pass(one, name));
show("absent", pass(one, "no such test, surely"));
console.log("git   ", spawnSync("git", ["status", "--short"], { cwd: top, encoding: "utf8" }).stdout || "nothing changed");
