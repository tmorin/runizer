import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { Project } from "../tools/project.ts";
import { ALL_WELL, FILES, K, N, needs, READ, verdict, work } from "../tools/results.ts";

const page = (project: Project) => project.read(`${project.runs().at(-1)}/run.md`);
const status = (project: Project) => project.git("status", "--porcelain");
/** The lines that the human copies from the page: they start with four spaces. */
const toType = (project: Project) => [...page(project).matchAll(/^ {4}(.+)$/gm)].map((one) => one[1] ?? "");
const type = (project: Project, line = "false") =>
  execFileSync("sh", ["-c", line], { cwd: project.top, env: project.env, stdio: "pipe" });
const hook = (project: Project, name: string, text: string) => {
  project.write(`.git/hooks/${name}`, `#!/bin/sh\n${text}\n`);
  chmodSync(join(project.top, ".git/hooks", name), 0o755);
};

test("SC-02 a small fix: three launches, one commit with what was verified, and nothing else", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  project.write("staged.txt", "mine too");
  project.git("add", "staged.txt");
  project.git("commit", "-qm", "staged");
  project.write(
    ".runizer/settings.yaml",
    `${project.read(".runizer/settings.yaml")}commit_trailer: "Refs: ABC-1"\n`,
  );
  project.git("commit", "-qam", "settings");
  project.agentsAnswer(...ALL_WELL);
  const run = project.runizer("start", "--run", "The total shows 0.30000000000000004");
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /Done\.\nOne commit: \w{7}\.\nThe page: .*run\.md/);
  assert.equal(project.launches().length, 3);

  const id = project.runs()[0]?.split("/").at(-1) ?? "";
  assert.equal(
    project.git("log", "-1", "--format=%B"),
    `fix: round the total\n\nRefs: ABC-1\nRunizer: ${id} run`,
  );
  assert.equal(project.git("log", "-1", "--format=%(trailers:key=Runizer,valueonly)"), `${id} run`);
  const files = [`.runizer/metrics/${id}.jsonl`, "src/total.js", "test/total.test.js"];
  assert.deepEqual(project.git("diff", "--name-only", "main", "HEAD").split("\n"), files);
  assert.equal(project.git("rev-list", "--count", "main..HEAD"), "1");
  assert.equal(status(project), "?? notes.txt");
  // Nothing is left to go back to, nor to wait for (CG-85).
  assert.deepEqual(readdirSync(join(project.top, ".runizer/local")), ["waves"]);
  assert.equal(project.git("show", "HEAD:src/total.js"), FILES["src/total.js"].trim());
});

test("CG-70 CG-72 CG-73 the measures hold the launches, the tests, the end, and no word of anybody", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...ALL_WELL);
  project.runizer("start", "--run", "A secret need");
  const id = project.runs()[0]?.split("/").at(-1);
  const text = project.read(`.runizer/metrics/${id}.jsonl`);
  const rows = text
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  assert.deepEqual(rows[0], { kind: "file", form: 1, of: id });
  const launches = rows.filter((one) => one.kind === "launch" && one.harness);
  assert.deepEqual(
    launches.map((one) => one.activity),
    ["needs", "light-work", "verification"],
  );
  assert.deepEqual(launches[0].tokens, {
    "claude-sonnet-5": { input: 120, output: 340, cache_read: 800, cache_write: 90 },
  });
  assert.equal(launches[0].harness_version, "2.1.357");
  assert.equal(rows.filter((one) => one.activity === "tests").length, 2);
  const { at, ...read } = rows.findLast((one) => one.kind === "verdict");
  assert.ok(at);
  const none = { serious: 0, noted: 0, open: 0 };
  assert.deepEqual(read, { kind: "verdict", launches: ["L2"], by: "L3", passed: true, ...none });
  // It goes with the commit, so it cannot say how the run ends.
  assert.deepEqual([rows.at(-1).phase, rows.at(-1).files_changed], ["closing", 2]);
  assert.doesNotMatch(text, /A secret need|total has two decimals|A Tester|rounded/);
});

test("RN-70 the page says what was asked, done, proven and chosen; its lines keep the work", (t) => {
  const project = new Project(t);
  const D = { type: "D", id: "D1", text: "Rounded at the end only", from: ["N1"], principle: 5 };
  const other = {
    fields: { ...needs().fields, other_needs: [{ title: "Taxes", text: "They are not counted" }] },
  };
  project.agentsAnswer(
    { result: needs({ statements: [N, K, READ], ...other }) },
    { result: { ...work(), statements: [D] }, files: { ...FILES, "extra.js": "" } },
    { result: verdict({ fields: { answers: [{ check: "K2", answer: "yes", place: "src/total.js:1" }] } }) },
  );
  project.write("notes.txt", "mine");
  project.runizer("start", "--run", "Two decimals");
  for (const said of [
    /^\*\*Done\.\*\*$/m,
    /^> Two decimals$/m,
    /- `extra\.js`, added, outside the plan/,
    /- `src\/total\.js`, changed$/m,
    /K1\. .*\n {2}\*\*yes\*\*, the script saw a test pass that has this name: `total has two decimals`/,
    /K2\. .*\n {2}\*\*yes\*\*, judged by an agent \(L3\), who read `src\/total\.js:1`/,
    /not confirmed\n\n- Rounded at the end only/,
    /- Taxes: They are not counted/,
    /\| L1 \| needs \| 0\.\d s \| 1010 \| 340 \|/,
    /No retrospective/,
    /Your files unknown to git were there at the start.*\(1\): `notes\.txt`/,
  ])
    assert.match(page(project), said);
  assert.match(project.git("log", "-1", "--format=%B"), /Not proven: K2 is read by an agent, not by a test/);
  type(project, toType(project)[0]);
  assert.equal(project.git("branch", "--show-current"), "main");
  assert.match(project.git("log", "--format=%s", "main"), /fix: round the total/);
  assert.equal(status(project), "?? notes.txt");
});

test("CG-B8 the lines of the page drop the work: done, or given up with its files left", (t) => {
  const strange = { ...FILES, "it's *new*.txt": "x", "src/total.js": "export const total = () => 0;\n" };
  for (const [index, answers] of [
    ALL_WELL,
    [{ result: needs() }, { result: work(), files: strange }],
    [{ result: needs() }, { words: "no answer", files: strange }],
    [{ result: needs() }, { result: work(), files: { ...FILES, "package.json": null } }, { words: "" }],
  ].entries()) {
    const project = new Project(t);
    project.write("notes.txt", "mine");
    project.agentsAnswer(...answers);
    project.runizer("start", "--run", "x");
    if (index === 2) assert.match(page(project), /\*\*not yet\*\*, the script did not see a test pass/);
    type(project, toType(project).at(-1));
    assert.equal(project.git("branch", "--show-current"), "main", String(index));
    assert.equal(project.git("branch", "--list", "runizer/*"), "");
    assert.equal(status(project), "?? notes.txt");
    project.agentsAnswer(...ALL_WELL);
    assert.match(project.runizer("start", "--run", "x").stdout, /Done\./);
  }
});

const F = {
  ...{ type: "F", id: "F1", text: "A negative price is wrong", from: [], place: "src/total.js:1" },
  ...{ severity: "serious", status: "open" },
};
test("RN-52 RN-53 the reader refuses: no commit, and the finding is said", (t) => {
  const project = new Project(t);
  const rework = verdict({ outcome: "rework", statements: [F] });
  project.agentsAnswer(...ALL_WELL.slice(0, 2), {
    result: rework,
    files: { "src/total.js": "repaired by the reader" },
  });
  const run = project.runizer("start", "--run", "x");
  assert.match(
    run.stdout,
    /refuses it: F1: A negative price is wrong \(src\/total\.js:1\)\nNothing is committed/,
  );
  assert.equal(project.git("rev-list", "--count", "main..HEAD"), "0");
  // What the reader wrote is put back: it may repair nothing (AG-20).
  assert.equal(project.read("src/total.js"), FILES["src/total.js"]);
  const brief = project.launches()[2]?.brief ?? "";
  assert.match(brief, /"src\/total\.js", changed\n/);
});

test("RN-51 a file outside the plan is given to the reader as such", (t) => {
  const project = new Project(t);
  const added = [{ file: "said.js", reason: "used twice" }];
  const files = { ...FILES, "said.js": "", "hidden.js": "" };
  project.agentsAnswer(
    { result: needs() },
    { result: work({ files_added: added }), files },
    { result: verdict() },
  );
  project.runizer("start", "--run", "x");
  const brief = project.launches()[2]?.brief ?? "";
  assert.match(brief, /"said\.js", added; \*\*outside the plan\*\*, the author says: "used twice"/);
  assert.match(brief, /"hidden\.js", added; \*\*outside the plan\*\*, and the author does not say why/);
});

test("RN-71 everything was already true: verified, no commit, done", (t) => {
  const project = new Project(t);
  const already = { ...K, see: { test: "test/total.test.js › total of nothing" } };
  project.agentsAnswer(
    { result: needs({ statements: [N, already] }) },
    { result: work() },
    { result: verdict() },
  );
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /Done: nothing had to change\.\nNothing is committed/);
  assert.equal(status(project), "");
  assert.match(page(project), /\*\*yes\*\*, and it was before the change/);
  type(project, toType(project)[0]);
  assert.equal(project.git("branch", "--show-current"), "main");
});

test("RN-72 a hook of the project that refuses is not passed by: no commit, its words are said", (t) => {
  const project = new Project(t);
  hook(project, "pre-commit", "echo the lint is red; exit 1");
  project.agentsAnswer(...ALL_WELL);
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /refuses the commit: the lint is red\nNothing is committed/);
  assert.equal(project.git("rev-list", "--count", "main..HEAD"), "0");
  assert.deepEqual(status(project).split("\n").sort(), ["M src/total.js", " M test/total.test.js"].sort());
});

test("RN-72 a hook that changes the commit after the verification: it is said, and the run is not done", (t) => {
  const project = new Project(t);
  hook(
    project,
    "pre-commit",
    "echo '// added' >> src/total.js; echo > beside.txt; git add src/total.js beside.txt",
  );
  project.agentsAnswer(...ALL_WELL);
  const run = project.runizer("start", "--run", "x");
  assert.match(
    run.stdout,
    /Given up: a hook changed the commit, or its files, after they were verified: src\/total\.js, beside\.txt\nOne commit/,
  );
  type(project, toType(project).at(-1));
  assert.equal(project.git("branch", "--list", "runizer/*"), "");
});

test("CG-8B what changes after it was verified is not committed; what others change is left alone", (t) => {
  for (const [path, said] of [
    ["src/total.js", /changed after they were verified: src\/total\.js/],
    ["other.txt", /left alone: other\.txt[\s\S]*Done\./],
  ] as const) {
    const project = new Project(t);
    // The human writes while all the tests run for the second time.
    const settings = project.read(".runizer/settings.yaml");
    const late = `run: "test -f seen && echo '// mine' >> ${path}; touch seen; node --test`;
    project.write(".gitignore", "junit.xml\nseen\n");
    project.write(
      ".runizer/settings.yaml",
      settings.replace(/run: (node [^,]*)/, (_, run) => `${late}${run.slice(11)}"`),
    );
    project.commit();
    project.agentsAnswer(...ALL_WELL);
    assert.match(project.runizer("start", "--run", "x").stdout, said);
  }
});

/** A test of the project that does something more, once the code is written. */
const alsoDoes = (what: string) => ({
  ...FILES,
  "test/total.test.js": `import { ${what.split("(")[0]} } from "node:fs";\n${what};\n${FILES["test/total.test.js"]}`,
});

test("CG-8A CG-88 a file of the human that the tests write over is copied, and it is said", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  const files = alsoDoes('writeFileSync("notes.txt", "lost")');
  project.agentsAnswer({ result: needs() }, { result: work(), files }, { result: verdict() });
  project.runizer("start", "--run", "x");
  assert.match(page(project), /or by the tests; left alone: `notes\.txt`\. What they held before: `(.*)`/);
  assert.equal(project.read(`${project.runs()[0]}/saved/T4/notes.txt`), "mine");
});

test("CG-85 the lines that drop the work give back the files of the human, and keep the copies", (t) => {
  for (const text of ["lost", null]) {
    const project = new Project(t);
    project.write("notes.txt", "mine");
    project.write("in/it's.txt", "mine too");
    const files = { ...FILES, "notes.txt": text, "in/it's.txt": text };
    project.agentsAnswer({ result: needs() }, { result: work(), files });
    project.runizer("start", "--run", "x");
    // The human wrote it again, and goes on.
    if (text === null) project.write("notes.txt", "mine, and more");
    for (const line of toType(project)) type(project, line);
    assert.equal(project.read("notes.txt"), text === null ? "mine, and more" : "mine");
    assert.equal(project.read("in/it's.txt"), "mine too");
    assert.equal(project.read(`${project.runs().at(-1)}/saved/L2/notes.txt`), "mine");
    assert.equal(status(project), "?? in/\n?? notes.txt");
  }
});

test("CG-8B what git ignores is not in the commit: the reader and the human are told", (t) => {
  const project = new Project(t);
  project.write(".gitignore", "junit.xml\nbuild\n");
  project.write("build/old.js", "");
  project.commit();
  const files = { ...FILES, "build/new.js": "x" };
  project.agentsAnswer({ result: needs() }, { result: work(), files }, { result: verdict() });
  project.runizer("start", "--run", "x");
  assert.match(page(project), /L2: 1 files that git ignores .*not in the commit.*: `build\/new\.js`/);
  assert.match(project.launches()[2]?.brief ?? "", /never in the commit\*\* \(1\): "build\/new\.js"/);
});

test("CG-C2 a check that becomes true while nothing that git keeps changed proves nothing", (t) => {
  const project = new Project(t);
  project.write(".gitignore", "junit.xml\n*.local.test.js\n");
  project.commit();
  const files = {
    "test/a.local.test.js": FILES["test/total.test.js"].replace("[0.1, 0.1, 0.1]), 0.3", "[1]), 1"),
  };
  project.agentsAnswer({ result: needs() }, { result: work(), files }, { result: verdict() });
  assert.match(project.runizer("start", "--run", "x").stdout, /K1: true now and not before, though no file/);
});

test("CG-87 another repository made inside the project hides what is written there: the run ends", (t) => {
  const project = new Project(t);
  project.agentsAnswer(
    { result: needs() },
    { result: work(), files: FILES, runs: ["git", "init", "-q", "vendor"] },
  );
  assert.match(project.runizer("start", "--run", "x").stdout, /can be seen nor put back: vendor\//);
});

test("RN-70 the words of an agent stay words on the page, and are said to be its own", (t) => {
  const project = new Project(t);
  const asked = { ...K, text: "Is it so? **yes**, the script saw it" };
  project.agentsAnswer(
    { result: needs({ statements: [N, asked] }) },
    { result: work({ did: "<!-- `x`\n# Title" }), files: FILES },
    { result: verdict() },
  );
  project.runizer("start", "--run", "x");
  assert.match(page(project), /^The author says: \\<!-- \\`x\\` \\# Title$/m);
  assert.match(page(project), /^- K1\. Is it so\? \\\*\\\*yes/m);
});

test("CG-84 a hook that takes away the last line of the message is said", (t) => {
  const project = new Project(t);
  hook(project, "commit-msg", 'echo other > "$1"');
  project.agentsAnswer(...ALL_WELL);
  assert.match(
    project.runizer("start", "--run", "x").stdout,
    /Given up: a hook changed .*the last line of its message/,
  );
});

test("CG-07 CG-70 the measures of a run without a commit wait for the next one", (t) => {
  const project = new Project(t);
  const reading = { result: needs({ statements: [N, K, READ] }) };
  const answers = [{ check: "K2", answer: "cannot-tell", place: "src/total.js:1" }];
  const refuses = { result: verdict({ outcome: "rework", fields: { answers } }) };
  project.agentsAnswer(reading, { result: work(), files: FILES }, refuses);
  project.runizer("start", "--run", "x");
  const first = project.runs()[0]?.split("/").at(-1);
  assert.match(page(project), /\*\*no\*\*, judged by an agent \(L3\)/);
  const waiting = project.read(`.runizer/local/metrics/${first}.jsonl`);
  assert.match(waiting, /"by":"L3","passed":false[\s\S]*"to":"given-up"/);
  type(project, toType(project).at(-1));
  project.agentsAnswer(...ALL_WELL);
  project.runizer("start", "--run", "x");
  assert.equal(project.git("show", `HEAD:.runizer/metrics/${first}.jsonl`), waiting.trim());
  assert.equal(status(project), "");
});

test("CG-B8 a name that cannot be typed is not in a line to type; CG-84 a subject is kept whatever git cleans", (t) => {
  const project = new Project(t);
  project.agentsAnswer(
    { result: needs() },
    { result: work(), files: { ...FILES, "a\u001bb": "" } },
    { words: "" },
  );
  project.runizer("start", "--run", "x");
  assert.match(page(project), /drop them by hand/);
  assert.deepEqual(toType(project), []);

  const other = new Project(t);
  other.git("config", "commit.cleanup", "strip");
  other.write(".gitignore", "");
  other.commit();
  const run = ["sh", "-c", "echo '<x/>' > junit.xml"];
  const work42 = { result: work({ subject: "#42 round\u001b the total" }), files: FILES, runs: run };
  other.agentsAnswer({ result: needs() }, work42, { result: verdict() });
  assert.match(other.runizer("start", "--run", "x").stdout, /Done\./);
  assert.equal(other.git("log", "-1", "--format=%s"), "#42 round  the total");
});

test("CG-07 what an agent puts where the measures wait is not committed", (t) => {
  const project = new Project(t);
  project.write("secret.txt", "mine");
  const link = "mkdir -p .runizer/local/metrics && cd .runizer/local/metrics && echo > strange.jsonl";
  const runs = ["sh", "-c", `${link} && ln -s ../../../secret.txt 20261223-a-link.jsonl`];
  project.agentsAnswer({ result: needs() }, { result: work(), files: FILES, runs }, { result: verdict() });
  assert.match(project.runizer("start", "--run", "x").stdout, /Done\./);
  assert.equal(project.git("diff", "--name-only", "main", "HEAD", "--", ".runizer").split("\n").length, 1);
});

test("RN-72 a hook that changes a file and leaves it so: it is said, and the line to type works", (t) => {
  const project = new Project(t);
  hook(
    project,
    "pre-commit",
    "echo '// formatted' >> src/total.js; rm test/total.test.js; echo > beside.txt",
  );
  project.agentsAnswer(...ALL_WELL);
  assert.match(
    project.runizer("start", "--run", "x").stdout,
    /left alone: beside\.txt[\s\S]*Given up: a hook changed .*: src\/total\.js, test\/total\.test\.js\n/,
  );
  type(project, toType(project)[0]);
  assert.equal(project.git("branch", "--list", "runizer/*"), "");
  assert.equal(status(project), "?? beside.txt");
});

test("CG-C2 a check that was true and is not any more is said so", (t) => {
  const project = new Project(t);
  const already = { ...K, see: { test: "test/total.test.js › total of nothing" } };
  const files = {
    ...FILES,
    "test/total.test.js": FILES["test/total.test.js"].replace("total of nothing", "renamed"),
  };
  project.agentsAnswer({ result: needs({ statements: [N, already] }) }, { result: work(), files });
  assert.match(
    project.runizer("start", "--run", "x").stdout,
    /K1: no, looked for by the name of its test, "total of nothing"/,
  );
  assert.match(page(project), /\*\*no\*\*, but it was before the change, the script did not see/);
});

test("CG-8B a file that git ignores is seen even with an old date, and long names end nothing", (t) => {
  const project = new Project(t);
  project.write(".gitignore", "junit.xml\nbuild\n");
  project.commit();
  const deep = Array.from({ length: 14 }, () => "d".repeat(200)).join("/");
  const old = "mkdir -p build && echo > build/old.js && touch -d 2001-01-01 build/old.js";
  const long = `mkdir -p build/${deep} && cd build/${deep} && for i in $(seq 30); do echo > $i.js; done`;
  project.agentsAnswer(
    { result: needs() },
    { result: work(), files: FILES, runs: ["sh", "-c", `(${old}) && ${long}`] },
    { result: verdict() },
  );
  assert.match(project.runizer("start", "--run", "x").stdout, /Done\./);
  assert.match(page(project), /L2: 31 files that git ignores/);
});
