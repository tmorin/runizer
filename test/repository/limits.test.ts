import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, test } from "node:test";
import { faults, faultsOfTest, filesOf, usesAllowed } from "../tools/limits.ts";

const uses = usesAllowed();
const one = (path: string, text: string) => faults(path, text, uses);

test("DR-04 the table of the pieces is read whole", () => {
  assert.equal(uses.size, 17);
  assert.deepEqual([...(uses.get("report") ?? [])], ["domain"]);
  assert.ok(uses.get("engine")?.has("shell"));
  assert.ok(!uses.get("dashboard")?.has("commands"));
  assert.deepEqual([...(uses.get("commands") ?? [])].sort(), [
    "domain",
    "journal",
    "knowledge",
    "process",
    "queries",
  ]);
});

test("DR-04 DR-06 DR-0A DR-01 no file of src goes beyond its limits", () => {
  // Texts for the agents, made from the documents: words such as "from" are not imports there.
  const files = filesOf("src").filter((path) => path !== "src/agents/guides/index.ts");
  assert.ok(files.length > 0);
  assert.deepEqual(
    files.flatMap((path) => one(path, readFileSync(path, "utf8"))),
    [],
  );
});

test("DR-01 DR-13 no test silences a check, waits aside, or uses the network", () => {
  assert.deepEqual(
    filesOf("test").flatMap((path) => faultsOfTest(path, readFileSync(path, "utf8"))),
    [],
  );
  for (const text of [
    "// @ts-nocheck",
    "/* @ts-ignore */ f();",
    "// biome-ignore lint: x",
    'test.skip("a", f);',
    'test("a", { todo: true }, f);',
    'test("a", { skip }, f);',
    "/** @ts-ignore */ f();",
    'await fetch("https://example.com/");',
    'import { get } from "node:https";',
  ])
    assert.equal(faultsOfTest("test/a.test.ts", text).length, 1, text);
  assert.equal(faultsOfTest("test/a.test.mts", "").length, 1);
});

const PUT_IN_ON_PURPOSE: [string, string, string, RegExp][] = [
  ["a piece that is not in the document", "src/helpers/a.ts", "", /not a piece/],
  [
    "a door that uses the journal",
    "src/cli/a.ts",
    'import { x } from "../journal/index.ts";',
    /may not use journal/,
  ],
  [
    "the inside of another piece",
    "src/cli/a.ts",
    'import { x } from "../domain/run/state.ts";',
    /only the index/,
  ],
  [
    "an import written on several lines",
    "src/cli/a.ts",
    'import {\n  x,\n} from "../journal/index.ts";',
    /journal/,
  ],
  ["an import made while it runs", "src/cli/a.ts", 'await import("../journal/index.ts");', /journal/],
  ["an import only for its effect", "src/cli/a.ts", 'import "../journal/index.ts";', /journal/],
  [
    "a process started elsewhere",
    "src/shell/a.ts",
    'import { spawn } from "node:child_process";',
    /child_process/,
  ],
  ["a file read by the domain", "src/domain/a.ts", 'import { join } from "node:path";', /node:path/],
  ["a package nobody decided", "src/cli/a.ts", 'import x from "left-pad";', /left-pad/],
  ["files written without waiting", "src/files/a.ts", 'import { x } from "node:fs/promises";', /promises/],
  [
    "the loop that uses the run",
    "src/domain/loop/a.ts",
    'import { x } from "../run/state.ts";',
    /loop may not use run/,
  ],
  [
    "the run that uses the wave",
    "src/domain/run/a.ts",
    'import { x } from "../wave/state.ts";',
    /run may not use wave/,
  ],
  ["a harness named by the core", "src/engine/a.ts", 'const h = "claude-code";', /names a harness/],
  ["a forced type", "src/engine/a.ts", "const x = y as Run;", /forced type/],
  ["a silenced check", "src/domain/a.ts", "// @ts-expect-error\nconst x: string = 1;", /silenced/],
  [
    "the tests used by the program",
    "src/cli/a.ts",
    'import { x } from "../../test/tools/limits.ts";',
    /outside src/,
  ],
  [
    "the engine used by a command",
    "src/commands/a.ts",
    'import { x } from "../engine/index.ts";',
    /may not use engine/,
  ],
  ["a file that is not looked at", "src/shell/a.mts", "", /only .ts/],
  [
    "a process started by the engine",
    "src/engine/a.ts",
    'import { spawn } from "node:child_process";',
    /child_process/,
  ],
  ["a path used by the report", "src/report/a.ts", 'import { join } from "node:path";', /node:path/],
  [
    "an import by a name computed",
    "src/engine/a.ts",
    'const m = "node:vm"; await import(m);',
    /nobody can check/,
  ],
  [
    "a promise of node:fs",
    "src/files/a.ts",
    'import { promises, writeFileSync } from "node:fs";',
    /while we wait/,
  ],
  ["a harness in the name of a file", "src/engine/claude.ts", "", /names a harness/],
  ["a file of another harness", "src/engine/a.ts", 'const f = "AGENTS.md";', /names a harness/],
  ["a model", "src/domain/a.ts", 'const m = "sonnet";', /names a harness/],
  ["a type forced to a text", "src/agents/a.ts", 'const x = y as "done" | "failed";', /forced type/],
  ["a type forced inside a template", "src/engine/a.ts", `const x = \`\${(y as Run).id}\`;`, /forced type/],
  ["a value said to be there", "src/engine/a.ts", "let d!: Run;", /forced type/],
  [
    "a text read without a form",
    "src/engine/a.ts",
    "const a: Run = JSON.parse(text);",
    /JSON\.parse outside/,
  ],
  ["a check silenced for one line", "src/domain/a.ts", "// @ts-ignore", /silenced/],
  ["a rule silenced", "src/domain/a.ts", "// biome-ignore lint/x: y", /silenced/],
  ["chance in the engine", "src/engine/a.ts", "const x = Math.random();", /chance/],
  ["the environment in a door", "src/cli/a.ts", 'const x = process.env["HOME"];', /its terminal/],
  ["a clock in a door", "src/cli/a.ts", "const x = process.hrtime.bigint();", /its terminal/],
  [
    "the language of the machine",
    "src/report/a.ts",
    "const x = n.toLocaleString();",
    /depends on the machine/,
  ],
  ["a type forced to a long choice", "src/agents/a.ts", 'const x = y as\n  | "a"\n  | "b";', /forced type/],
  ["a text read without a type", "src/engine/a.ts", "const a = JSON.parse(text);", /JSON\.parse outside/],
  ["a text read and used at once", "src/engine/a.ts", "return JSON.parse(text).id;", /JSON\.parse outside/],
  ["a check silenced in a comment for readers", "src/domain/a.ts", "/** @ts-ignore */ f();", /silenced/],
  [
    "the order of the words of the machine",
    "src/domain/a.ts",
    "list.sort((a, b) => a.localeCompare(b));",
    /depends on the machine/,
  ],
  ["the place of the program", "src/report/a.ts", "const x = import.meta.url;", /depends on the machine/],
  ["the folders in an error", "src/domain/a.ts", "const x = error.stack;", /depends on the machine/],
];
for (const [what, path, text, expected] of PUT_IN_ON_PURPOSE)
  test(`limits: ${what} is refused`, () => assert.match(one(path, text).join("\n"), expected));

test("limits: sound code passes", () => {
  const SOUND: [string, string][] = [
    ["src/domain/wave/a.ts", 'import { type A as B, x } from "../run/state.ts";'],
    ["src/domain/a.ts", "const top = list.stack.at(-1);"],
    ["src/engine/a.ts", 'import * as shell from "../shell/index.ts"; const a = [1] as const;'],
    ["src/engine/a.ts", '// taken as it is\nconst s = "as is";'],
    ["src/engine/a.ts", "export { a as b };"],
    ["src/domain/a.ts", "export const fromJson = (text: string): unknown => JSON.parse(text);"],
    ["src/files/a.ts", 'import { constants, type Dirent, readdirSync } from "node:fs";'],
    ["src/files/a.ts", 'import type { Stats } from "node:fs";'],
    ["src/cli/a.ts", "process.stdout.write(outcome.process);"],
  ];
  for (const [path, text] of SOUND) assert.deepEqual(one(path, text), [], text);
  assert.deepEqual(faultsOfTest("test/a.test.ts", 'await workspace.fetch("origin");'), []);
  assert.deepEqual(faultsOfTest("test/journal/lines.jsonl", ""), []);
});

/** Biome judges a text as if it were the file at this path: in a folder apart, with our settings. */
const apart = mkdtempSync(join(tmpdir(), "runizer-lint-"));
after(() => rmSync(apart, { recursive: true }));
execFileSync("git", ["init", "-q", apart]);
copyFileSync("biome.json", join(apart, "biome.json"));
const biome = resolve("node_modules/.bin/biome");
function lint(path: string, text: string): string {
  mkdirSync(join(apart, dirname(path)), { recursive: true });
  writeFileSync(join(apart, path), text);
  const run = spawnSync(biome, ["lint", path], { cwd: apart, encoding: "utf8" });
  return run.status === 0 ? "" : `${run.stdout}${run.stderr}`;
}
const LINTED: [string, string, string, RegExp][] = [
  ["chance in the domain", "src/domain/a.ts", "export const x = Math.random();\n", /noRestrictedGlobals/],
  ["the clock in the domain", "src/domain/a.ts", "export const x = Date.now();\n", /noRestrictedGlobals/],
  [
    "the environment in the report",
    "src/report/a.ts",
    "export const x = process.env;\n",
    /noRestrictedGlobals/,
  ],
  [
    "a way around, by globalThis",
    "src/domain/a.ts",
    'export const x = globalThis["Date"];\n',
    /noRestrictedGlobals/,
  ],
  ["a timer in the engine", "src/engine/a.ts", "setTimeout(() => {}, 1);\n", /noRestrictedGlobals/],
  [
    "an error caught and lost",
    "src/engine/a.ts",
    "try {\n  a();\n} catch {}\nfunction a() {}\n",
    /noEmptyBlock/,
  ],
  ["any", "src/engine/a.ts", "export const x: any = 1;\n", /noExplicitAny/],
  ["the clock in the engine", "src/engine/a.ts", "export const x = Date.now();\n", /noRestrictedGlobals/],
  [
    "the environment in the engine",
    "src/engine/a.ts",
    "export const x = process.env;\n",
    /noRestrictedGlobals/,
  ],
  ["a word printed by the engine", "src/engine/a.ts", "console.log(1);\n", /noRestrictedGlobals/],
  [
    "a timer by a signal",
    "src/engine/a.ts",
    "export const x = AbortSignal.timeout(1);\n",
    /noRestrictedGlobals/,
  ],
  ["the machine in a door", "src/cli/a.ts", "export const x = navigator.language;\n", /noRestrictedGlobals/],
  ["the clock in a door", "src/cli/a.ts", "export const x = Date.now();\n", /noRestrictedGlobals/],
  ["a timer in a door", "src/cli/a.ts", "setTimeout(() => {}, 1);\n", /noRestrictedGlobals/],
  [
    "the network, even in process",
    "src/process/a.ts",
    'export const x = fetch("a");\n',
    /noRestrictedGlobals/,
  ],
  [
    "a value said to be there",
    "src/engine/a.ts",
    "export const f = (x?: string) => x!.length;\n",
    /noNonNullAssertion/,
  ],
  [
    "a type imported as a value",
    "src/engine/a.ts",
    'import { A } from "./b.ts";\nexport const x: A = 1;\n',
    /useImportType/,
  ],
  ["an import used by nothing", "src/engine/a.ts", 'import { a } from "./b.ts";\n', /noUnusedImports/],
  [
    "an address in the report",
    "src/report/a.ts",
    'export const x = new URL("a:b");\n',
    /noRestrictedGlobals/,
  ],
];
for (const [what, path, text, expected] of LINTED)
  test(`lint: ${what} is refused`, () => assert.match(lint(path, text), expected));
test("lint: a sound file passes", () =>
  assert.equal(lint("src/domain/a.ts", "export const x = [1].length;\n"), ""));

test("DR-02 each global name of this Node is either known as pure, or refused in the domain", () => {
  const pure = "Array Boolean Error Infinity JSON Map NaN Number Object RegExp Set String undefined".split(
    " ",
  );
  const config = JSON.parse(readFileSync("biome.json", "utf8"));
  const domain = config.overrides.find((o: { includes: string[] }) => o.includes.includes("src/domain/**"));
  const refused = Object.keys(domain.linter.rules.style.noRestrictedGlobals.options.deniedGlobals);
  const unknown = Object.getOwnPropertyNames(globalThis).filter(
    (n) => !pure.includes(n) && !refused.includes(n),
  );
  assert.deepEqual(unknown, []);
  assert.deepEqual(
    pure.filter((name) => refused.includes(name)),
    [],
  );
});

test("DR-23 versions are exact, and no script runs at install", () => {
  const pack = JSON.parse(readFileSync("package.json", "utf8"));
  const versions = Object.values<string>({
    ...pack.dependencies,
    ...pack.devDependencies,
    ...pack.optionalDependencies,
    ...pack.peerDependencies,
  });
  assert.ok(versions.length > 0 && versions.every((version) => /^\d+\.\d+\.\d+$/.test(version)));
  assert.match(readFileSync(".npmrc", "utf8"), /^ignore-scripts=true$/m);
  assert.ok(existsSync("package-lock.json"));
});

test("DR-01 the types are strict: one fault by option is refused", () => {
  const wrong: [string, string, string][] = [
    ["strict", "export const f = (x) => x;", "TS7006"],
    ["noUncheckedIndexedAccess", "export const n: number = [1][0];", "TS2322"],
    ["exactOptionalPropertyTypes", "export const o: { a?: string } = { a: undefined };", "TS2375"],
    ["erasableSyntaxOnly", "export enum E { A }", "TS1294"],
  ];
  mkdirSync(join(apart, "types"));
  for (const [option, text] of wrong) writeFileSync(join(apart, "types", `${option}.ts`), text);
  const ours = JSON.parse(readFileSync("tsconfig.json", "utf8"));
  ours.compilerOptions.types = [];
  writeFileSync(join(apart, "package.json"), '{"type":"module"}');
  writeFileSync(join(apart, "tsconfig.json"), JSON.stringify({ ...ours, include: ["types"] }));
  const run = spawnSync(resolve("node_modules/.bin/tsc"), ["-p", apart], { cwd: apart, encoding: "utf8" });
  for (const [option, , code] of wrong)
    assert.match(run.stdout, new RegExp(`${option}\\.ts.*${code}`), option);
  // Every file is looked at, whatever its name.
  writeFileSync(join(apart, "types", "a.mts"), "");
  assert.ok(filesOf(join(apart, "types")).some((path) => path.endsWith("a.mts")));
});

test("DR-23 PR-18 the checks on GitHub run all, with no secret, no right to write, and exact versions", () => {
  const flow = readFileSync(".github/workflows/checks.yml", "utf8");
  assert.match(flow, /^permissions:\n {2}contents: read\n\w/m);
  assert.doesNotMatch(flow, /secrets|: write/);
  for (const [, used = ""] of flow.matchAll(/uses: (\S+)/g)) assert.match(used, /@[0-9a-f]{40}$/);
  // What `npm run check:all` does, the tests in as many parts as there are machines.
  const tests = `node --test --test-shard=\${{ matrix.part }}/4 "test/**/*.test.ts"`;
  for (const command of ["npm ci", "npm run types && npm run lint", tests])
    assert.ok(flow.includes(`- run: ${command}\n`));
  assert.match(flow, /^ +part: \[1, 2, 3, 4\]$/m);
  const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
  assert.equal(scripts["check:all"], "npm run types && npm run lint && timeout 360 npm test");
});

test("DR-18 the tests are not longer than the program", () => {
  const lines = (folder: string) =>
    filesOf(folder).reduce((sum, path) => sum + readFileSync(path, "utf8").split("\n").length - 1, 0);
  assert.ok(lines("test") <= lines("src"), `test/: ${lines("test")} lines, src/: ${lines("src")}`);
});
