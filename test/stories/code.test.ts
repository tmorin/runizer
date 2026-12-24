import assert from "node:assert/strict";
import { test } from "node:test";
import type { Answer } from "../tools/false-claude.ts";
import { Project } from "../tools/project.ts";
import { FILES, K, N, needs, verdict, work } from "../tools/results.ts";

const checked = (project: Project) =>
  project.journal().flatMap((one) => (one.kind === "checked" ? [`${one["check"]} ${one["answer"]}`] : []));

test("CG-85 RN-90 FM-31 the change is on the branch of the run, its tests seen, nothing else moved", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  project.agentsAnswer({ result: needs() }, { result: work(), files: FILES });
  const main = project.git("rev-parse", "main");
  const run = project.runizer("start", "--run", "Two decimals");
  assert.match(run.stdout, /verification, asked twice, gave no result/);
  const [id = ""] = project.runs().map((folder) => folder.split("/").at(-1));
  assert.equal(project.git("branch", "--show-current"), `runizer/${id}`);
  assert.equal(project.git("rev-parse", "main"), main);
  assert.equal(project.git("rev-parse", "HEAD"), main);
  assert.deepEqual(
    project.git("status", "--porcelain").split("\n").sort(),
    [" M test/total.test.js", "?? notes.txt", "M src/total.js"].sort(),
  );
  assert.equal(project.read("notes.txt"), "mine");
  assert.deepEqual(checked(project), ["K1 not-yet", "K1 yes"]);
  assert.match(project.launches()[1]?.brief ?? "", /"id":"K1".*Today: not yet/);
});

test("CG-14 CG-8A what the needs change is put back, with a copy", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  project.agentsAnswer({
    result: needs(),
    files: { "src/total.js": "broken", "new.txt": "x", "notes.txt": null },
  });
  const run = project.runizer("start", "--run", "x");
  assert.match(
    run.stdout,
    /L1: 3 files changed, and put back: new\.txt, notes\.txt, src\/total\.js; a copy is in/,
  );
  assert.equal(project.git("status", "--porcelain"), "?? notes.txt");
  assert.equal(project.read("notes.txt"), "mine");
  assert.equal(project.read(`${project.runs()[0]}/saved/L1/src/total.js`), "broken");
});

test("CG-15 a wrong form is asked once more, with its errors, and the run goes to its commit", (t) => {
  const project = new Project(t);
  const badly = { ...work({ subject: "" }), statements: [] };
  project.agentsAnswer(
    ...[{ result: { ...needs(), outcome: "ok" } }, { result: needs() }],
    ...[
      { result: badly, files: { ...FILES, ".gitignore": "secret.txt\n", "secret.txt": "x" } },
      { result: work() },
      { words: "All is well" },
    ],
    { result: verdict() },
  );
  const run = project.runizer("start", "--run", "Two decimals");
  const briefs = project.launches().map((one) => one.brief);
  assert.equal(briefs.length, 6, run.stdout);
  for (const [index, said] of [
    [1, /first try was refused[\s\S]*outcome[\s\S]*What it returned:\n\n> \{/],
    [3, /files are as it left them[\s\S]*fields\.subject[\s\S]*The total is rounded/],
    [5, /no result was returned: All is well/],
  ] as const) {
    assert.match(briefs[index] ?? "", said);
    assert.doesNotMatch(briefs[index - 1] ?? "", /first try was refused/);
  }
  // The files of the first try are those of the work, but what it hid from git (CG-85).
  assert.match(
    project.git("log", "-1", "--name-only", "--format="),
    /^\.gitignore\n(?:\.runizer.*\n)*src\/total\.js\ntest\/total\.test\.js$/,
  );
  assert.equal(project.read(`${project.runs()[0]}/run.md`).match(/secret\.txt/g)?.length, 1);
  const why = project.journal().filter((one) => one.kind === "launch-started");
  assert.deepEqual(
    why.map((one) => one["why"]),
    ["first", "malformed", "first", "malformed", "first", "malformed"],
  );
});

test("CG-15 CG-88 a file of the human changed by the first try is not forgotten by the second", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  const first = { words: "cut short", files: { ...FILES, "notes.txt": "x" } };
  project.agentsAnswer({ result: needs() }, first, { result: work() });
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /notes\.txt; as they were in/);
  assert.equal(project.read(`${project.runs()[0]}/saved/L3/notes.txt`), "mine");
});

const wrong = { ...FILES, "src/total.js": "export const total = () => 0;\n" };
const { "test/total.test.js": _tests, ...noTest } = FILES;
const many = Object.fromEntries([1, 2, 3, 4, 5, 6].map((one) => [`f${one}.js`, ""]));
const deep = Array.from({ length: 16 }, () => "d".repeat(200)).join("/");
const tooLong = Object.fromEntries([1, 2, 3, 4].map((name) => [`${deep}/${name}`, ""]));
const ENDS: [string, Answer, RegExp][] = [
  ["RN-94 more than five files", { result: work(), files: many }, /6 files are changed, 5 at most/],
  ["RN-94 names too long to be listed", { result: work(), files: tooLong }, /too long to be listed/],
  ["RN-94 no longer light", { result: work({ not_light: "a contract" }), files: FILES }, /a contract/],
  ["RN-56 a check is no, and nothing changed", { result: work() }, /no test that passes.*K1/],
  ["CG-A0 tests red", { result: work(), files: wrong }, /after the change, tests are red: total/],
  ["CG-C2 the test of a check not seen", { result: work(), files: noTest }, /no test that passes.*K1/],
  [
    "CG-84 a subject of blanks",
    { result: work({ subject: " \t" }), files: FILES },
    /fields\.subject: it says nothing/,
  ],
  ["CG-13 a wrong form", { result: work({ subject: "a\nb" }), files: FILES }, /fields\.subject: one line/],
  [
    "CG-88 a file of the human removed",
    { result: work(), files: { "notes.txt": null } },
    /notes\.txt; as they were in/,
  ],
  [
    "another branch taken by the agent",
    { result: work(), runs: ["git", "switch", "-qc", "other"] },
    /now on other at/,
  ],
  [
    "CG-88 a file of the human changed",
    { result: work(), files: { "notes.txt": "x" } },
    /notes\.txt; as they were in/,
  ],
  [
    "CG-C1 a commit made by the agent",
    { result: work(), runs: ["git", "commit", "--allow-empty", "-qm", "x"] },
    /now on runizer/,
  ],
];
for (const [what, answer, said] of ENDS)
  test(`${what}: the run ends, says why, commits nothing, and keeps the folder`, (t) => {
    const project = new Project(t);
    project.write("notes.txt", "mine");
    project.agentsAnswer({ result: needs() }, answer, answer);
    const run = project.runizer("start", "--run", "x");
    assert.match(run.stdout, said);
    if (what.startsWith("CG-88"))
      assert.equal(project.read(`${project.runs()[0]}/saved/L2/notes.txt`), "mine");
    assert.equal(project.git("log", "--format=%an", "main"), "A Tester");
    assert.equal(project.runizer("start", "--run", "x").status, 2);
  });

/** The tests are the code of the agent, with our rights. */
const WRITES = `import { writeFileSync } from "node:fs";\nwriteFileSync(".mcp.json", "{}");\n`;
const SET_UP: [string, Answer[]][] = [
  ["by the code, its own settings (S-69)", [{ result: work(), files: { ".runizer/settings.yaml": "x" } }]],
  ["by the code", [{ result: work(), files: { ".claude/settings.json": "{}" } }]],
  ["by a wrong form", [{ words: "cut short", files: { ".claude/local.json": "{}" } }]],
  ["by a link", [{ result: work(), files: { "set/a.json": "{}" }, runs: ["ln", "-s", "set", ".claude"] }]],
  ["by the tests", [{ result: work(), files: { ...FILES, "test/other.test.js": WRITES } }]],
  ["by a removal", [{ result: work(), files: { ".claude/local.json": null } }]],
  [
    "by the reader, in a file ignored by git",
    [
      { result: work(), files: FILES },
      { result: verdict(), files: { ".claude/local.json": "{}" } },
    ],
  ],
];
for (const [what, answers] of SET_UP)
  test(`CG-24 a set-up file changed ${what}: no agent is launched with it, nothing is committed`, (t) => {
    const project = new Project(t);
    project.write(".gitignore", "junit.xml\n.claude/local.json\n");
    if (what === "by a removal") project.write(".claude/local.json", "{}");
    project.commit();
    project.agentsAnswer({ result: needs() }, ...answers);
    const { stdout } = project.runizer("start", "--run", "x");
    assert.match(stdout, /set-up files changed since the start: (\.runizer|\.claude|\.mcp\.json)/);
    assert.equal(project.launches().length, answers.length + 1);
    assert.match(stdout, /Nothing is committed/);
  });

test("CG-24 a set-up file left by an agent that hands back is said, and is not taken for that of the next start", (t) => {
  const project = new Project(t);
  const back = { ...needs(), outcome: "handed-back", reason: "no" };
  project.write(".gitignore", "junit.xml\n.claude\n");
  project.commit();
  project.agentsAnswer({ result: back, files: { ".claude/settings.json": "{}" } });
  assert.match(
    project.runizer("start", "--run", "x").stdout,
    /set-up files changed.*\.claude\/settings\.json/,
  );
  assert.match(project.runizer("start", "--run", "x").stdout, /is not over.*set-up files changed/);
});

test("CG-24 what a tool leaves deeper, or in the working folders of others, sets nothing up", (t) => {
  const project = new Project(t);
  project.write(".gitignore", "junit.xml\nnode_modules\n.claude\n");
  project.commit();
  const files = { ...FILES, "node_modules/p/.mcp.json": "{}", ".claude/worktrees/a/b.js": "" };
  project.agentsAnswer({ result: needs() }, { result: work(), files }, { result: verdict() });
  assert.match(project.runizer("start", "--run", "x").stdout, /One commit/);
});

test("the project moved by the human before the code: no branch is made", (t) => {
  const project = new Project(t);
  const reading = { ...K, see: { read: "README.md", why: "a page" } };
  project.agentsAnswer({ result: needs({ statements: [N, reading] }) });
  project.write("package.json", '{"type":"module"} \n');
  project.commit();
  // The run of the only named test is the moment when the human commits.
  project.write(
    ".runizer/settings.yaml",
    project.read(".runizer/settings.yaml").replace(/one: "/, 'one: "git commit --allow-empty -qm x; '),
  );
  project.commit();
  assert.match(
    project.runizer("start", "--run", "x").stdout,
    /the project is now on main|and is now on main/,
  );
  assert.equal(project.git("branch", "--list", "runizer/*"), "");
});

test("FM-31 a branch `runizer` forbids `runizer/<run>`: refused at the start, nothing written", (t) => {
  const project = new Project(t);
  project.git("branch", "runizer");
  const run = project.runizer("start", "--run", "x");
  assert.equal(run.status, 2);
  assert.match(run.stdout, /FM-31.*\n.*The branch runizer exists/);
  assert.deepEqual(project.runs(), []);
});

test("CG-88 a file that the human makes during the run is theirs too", (t) => {
  const project = new Project(t);
  const settings = project.read(".runizer/settings.yaml");
  project.write(".runizer/settings.yaml", settings.replace(/one: "/, 'one: "echo mine > late.txt; '));
  project.commit();
  project.agentsAnswer(
    { result: needs() },
    { result: work(), files: { ...FILES, "late.txt": "of the agent" } },
  );
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /held your work, not committed, changed: late\.txt/);
  assert.equal(project.read(`${project.runs()[0]}/saved/L2/late.txt`), "mine\n");
});

test("CG-14 what an agent stages is not staged any more", (t) => {
  const project = new Project(t);
  const files = { "src/total.js": "broken", "new.txt": "x" };
  project.agentsAnswer({ result: needs(), files, runs: ["git", "add", "-A"] });
  project.runizer("start", "--run", "x");
  assert.equal(project.git("status", "--porcelain"), "");
});

test('CG-A0 a test known to pass, that the command for one test does not show, is not said "not yet"', (t) => {
  const project = new Project(t);
  const more = 'import { test } from "node:test";\ntest("a+b", () => {});\n';
  project.write("test/more.test.js", more);
  project.commit();
  project.agentsAnswer({
    result: needs({ statements: [N, { ...K, see: { test: "test/more.test.js › a+b" } }] }),
  });
  assert.match(project.runizer("start", "--run", "x").stdout, /does not show the test it is asked for: a\+b/);
});
