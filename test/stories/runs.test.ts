import assert from "node:assert/strict";
import { lstatSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { hook, page, toType, type } from "../tools/ends.ts";
import type { Answer } from "../tools/false-claude.ts";
import { Project } from "../tools/project.ts";
import { K, verdict, work } from "../tools/results.ts";
import {
  END,
  FOUND,
  HIDDEN,
  inFull,
  ONLY,
  PASS,
  ROADMAP,
  run,
  SEEN,
  SHORT,
  STOP,
  steps,
} from "../tools/wave.ts";

const lines = (project: Project, kind: string) => project.journal().filter((one) => one.kind === kind);
const filesOf = (project: Project, commit: string) =>
  project.git("show", "--format=", "--name-only", commit).split("\n").sort();

test("WV-40 WV-41 WV-43 WV-80 FM-08 three runs, one after the other: a commit each, that holds its pages, then one for the closing", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...ROADMAP, ...run("one"), ...run("two"), ...run("three"), ...END);
  const { stdout } = project.wave();
  assert.match(stdout, /^Closed, objective reached\.$/m);
  const [folder = ""] = project.runs();
  const wave = folder.slice(folder.lastIndexOf("/") + 1);
  // One mark for the whole wave: what a run that was cut left alive is found by it (CG-16, EN-32).
  assert.ok(project.launches().every((one) => one.mark?.includes(`/${wave}/L`)));
  assert.match(stdout, /step 6, the runs[\s\S]*r01 begins: needs[\s\S]*r02 begins: needs[\s\S]*r03 begins/);
  assert.match(stdout, new RegExp(`On the branch .runizer/${wave}.: the commits of 3 runs, then that of`));

  assert.deepEqual(project.git("log", "--reverse", "--format=%s", "main..HEAD").split("\n"), [
    ...["feat: one", "feat: two", "feat: three", "closing of let users export their invoices"],
  ]);
  assert.deepEqual(
    project
      .git("log", "--reverse", "--format=%(trailers:key=Runizer,valueonly,separator=)", "main..HEAD")
      .split("\n"),
    [`${wave}-r01 run`, `${wave}-r02 run`, `${wave}-r03 run`, `${wave} closing`],
  );
  assert.equal(project.git("branch", "--show-current"), `runizer/${wave}`);
  const pages = (name: string) =>
    ["design", "needs", "result"].map((one) => `${folder}/runs/${name}/${one}.md`);
  assert.deepEqual(filesOf(project, "HEAD~2"), [
    ...[`${folder}/journal.jsonl`, ...pages("r02"), `${folder}/wave.md`],
    ...["src/two.js", "test/two.test.js"],
  ]);
  // What was met on the way is filed once, with the closing (CG-09).
  const filed = filesOf(project, "HEAD").filter((path) => path.startsWith(".runizer/needs/"));
  assert.equal(filed.length, 2);
  assert.deepEqual(filesOf(project, "HEAD"), [...filed, `${folder}/journal.jsonl`, `${folder}/wave.md`]);
  // Each commit holds the lines of its run, down to its end; nothing is left after the last one.
  assert.match(project.git("show", `HEAD~2:${folder}/journal.jsonl`), /"to":"done"[^\n]*$/);
  assert.equal(project.git("status", "--porcelain"), "");
  assert.equal(project.held(), null);

  // All the tests once at the start, then for each run, which begins with what the one before showed. The closing tests nothing again.
  const passes = lines(project, "tests-started");
  assert.deepEqual(
    passes.map((one) => `${one["tests"]} ${one["scope"]}`),
    [...["P1 complete", "P2 sample", "P3 complete", "P4 complete", "P5 complete"]],
  );
  assert.deepEqual(
    lines(project, "launch-started").map((one) => one["launch"]),
    [...Array(22).keys()].map((one) => `L${one + 1}`),
  );
  const starts = project.journal().filter((one) => one["run"]);
  assert.deepEqual(
    starts.map((one) => one["commit"]),
    ["main", "HEAD~3", "HEAD~2"].map((one) => project.git("rev-parse", one)),
  );

  const said = page(project, "wave");
  assert.match(
    said,
    /- r02\. .*\n {2}- Done\. See \[r02\]\(runs\/r02\/result\.md\)\.\n {2}- its commit: feat: two$/m,
  );
  const second = project.read(`${folder}/runs/r02/result.md`);
  assert.match(second, new RegExp(`Run .${wave}-r02., of a \\[wave\\]\\(\\.\\./\\.\\./wave\\.md\\)`));
  assert.match(second, /Before the change: 3 passed, 0 failed; on the change: 4 passed/);
  assert.match(second, /\| L12 \|/);
  assert.doesNotMatch(second, /\| L(8|10|16) \||To keep/);
  type(project, toType(project, "wave")[0]);
  assert.equal(project.git("log", "-1", "--format=%s", "main"), "closing of let users export their invoices");
});

test("CG-84 a hook adds a file to the closing: its commit is there, and it is said", (t) => {
  const project = new Project(t);
  hook(
    project,
    "pre-commit",
    "git diff --cached --name-only | grep -vE 'waves|needs' || { echo > more; git add more; }",
  );
  project.agentsAnswer(...SHORT, ...ONLY, ...SEEN);
  const { stdout } = project.wave();
  assert.match(stdout, /A hook changed the commit of the closing: more\./);
  assert.match(stdout, /then that of the closing/);
  assert.doesNotMatch(stdout, /in no commit:/);
  for (const line of toType(project, "wave").slice(0, -1)) type(project, line);
  assert.match(project.git("log", "-1", "--format=%s", "main"), /^closing of/);
});

test("CG-02 FM-53 an agent changes the page of a run already done: it is put back, and the work stops", (t) => {
  const project = new Project(t);
  const [asked, wrote] = run("two");
  const runs = ["sh", "-c", "sed -i s/Light/Other/ .runizer/waves/*/runs/r01/result.md"];
  project.agentsAnswer(...ROADMAP, ...run("one"), asked, { ...wrote, runs });
  const { stdout } = project.wave();
  assert.match(stdout, /in code of r02[\s\S]*r01\/result\.md was changed by something else/);
  assert.match(project.read(`${project.runs()[0]}/runs/r01/result.md`), /^Light form/m);
});

test("CG-24 WV-95 what an agent changes in the folder of another work is in no commit, the closing included", (t) => {
  const project = new Project(t);
  const other = ".runizer/waves/20260101-x-1234";
  project.write(`${other}/result.md`, "Done.\n");
  project.git("add", ".");
  project.git("commit", "-qm", "an older work");
  const [asked, wrote, read] = run("two");
  const runs = ["sh", "-c", `echo false >> ${other}/result.md; echo new > ${other}/wave.md`];
  project.agentsAnswer(...ROADMAP, ...run("one"), asked, { ...wrote, runs }, read, ...run("three"), ...END);
  assert.match(project.wave().stdout, /To put right: set-up files changed since the start: .*result\.md/);
  project.git("checkout", "--", other);
  rmSync(join(project.top, other, "wave.md"));
  assert.match(project.runizer("start").stdout, /the commits of 3 runs/);
  assert.match(project.git("log", "-1", "--format=%s"), /^closing of/);
  assert.equal(project.git("show", `HEAD:${other}/result.md`), "Done.");
  assert.doesNotMatch(project.git("ls-tree", "-r", "--name-only", "HEAD"), /1234\/wave\.md/);
});

test("FM-53 a link put in place of the folder of the runs: nothing is written behind it", (t) => {
  const project = new Project(t);
  const [asked, wrote] = run("two");
  const runs = [
    "sh",
    "-c",
    "mkdir away; cd .runizer/waves/*; mv runs/r01 ../../../away; rm -r runs; ln -s ../../../away runs",
  ];
  project.agentsAnswer(...ROADMAP, ...run("one"), asked, { ...wrote, runs });
  assert.match(project.wave().stdout, /was changed by something else/);
  const [folder = ""] = project.runs();
  assert.ok(lstatSync(join(project.top, folder, "runs")).isDirectory());
  assert.match(project.read(`${folder}/runs/r01/result.md`), /^Light form/m);
  assert.deepEqual(readdirSync(join(project.top, "away")), ["r01"]);
});

test("CG-B8 the lines to type work, whatever is left: the closing refused, the first commit changed, nothing committed", (t) => {
  const [asked, wrote] = run("two");
  const stops = { ...wrote, result: { ...work(), outcome: "handed-back", reason: "no" } };
  const cases: [string, (project: Project) => void, Answer[], string][] = [
    [
      "the closing is refused",
      (project) => hook(project, "commit-msg", "! grep -q '^closing' $1"),
      [...run("one"), STOP, ...END],
      "feat: one",
    ],
    [
      "a hook adds to the first commit",
      (project) => hook(project, "pre-commit", "test -f more || { echo > more; git add more; }"),
      run("one"),
      "closing of let users export their invoices",
    ],
    [
      "nothing to change, then a run given up",
      (project) => {
        const { files = {} } = run("one")[1];
        for (const [path, text] of Object.entries(files)) project.write(path, text ?? "");
        project.git("add", ".");
        project.git("commit", "-qm", "already there");
      },
      [run("one")[0], { result: verdict() }, asked, stops, ...END],
      "already there",
    ],
  ];
  for (const [what, prepare, answers, last] of cases) {
    const project = new Project(t);
    prepare(project);
    project.agentsAnswer(...ROADMAP, ...answers);
    const { stdout } = project.toTheEnd();
    const typed = toType(project, "wave");
    // The last line drops all: what comes before it keeps the work.
    for (const line of typed.length > 1 ? typed.slice(0, -1) : typed) type(project, line);
    assert.equal(project.git("branch", "--show-current"), "main", `${what}: ${stdout}`);
    assert.equal(project.git("log", "-1", "--format=%s"), last, what);
    assert.equal(project.held(), null, what);
    if (what.startsWith("the closing")) assert.doesNotMatch(stdout, /then that of the closing/);
  }
});

test("RN-51 a test that a run makes disappear is on its page, and its reader is asked about the test command", (t) => {
  const project = new Project(t);
  const [asked, wrote, read] = run("two");
  const files = { ...wrote.files, "test/one.test.js": null };
  project.agentsAnswer(...ROADMAP, ...run("one"), asked, { ...wrote, files }, read, ...run("three"), ...END);
  project.wave();
  const said = project.read(`${project.runs()[0]}/runs/r02/result.md`);
  assert.match(
    said,
    /- r02: Tests that passed before the change, and that no pass shows now \(1\): the file of one\n/,
  );
  assert.match(
    project.launches()[12]?.brief ?? "",
    /the test command runs or reads.*no longer runs every test/,
  );
});

test("CG-A2 a criterion that an earlier run met is run again: a run that breaks it is sent to repair it", (t) => {
  const command = "test ! -e broken.txt";
  const see = { C4: { command, expects: { exit: 0 }, harmless: true } };
  const answers = steps(see);
  answers[4] = { result: { ...PASS, fields: { harmless: ["C4"] } } };
  const [needs, work, reader] = run("two");
  const broken = { ...work, files: { ...("files" in work ? work.files : {}), "broken.txt": "x" } };
  const project = new Project(t);
  project.agentsAnswer(...answers, ...run("one"), needs, broken, reader);
  project.wave();
  const repair = lines(project, "statement-written").map((one) => JSON.stringify(one));
  assert.match(repair.join(), /C4: this command does not give what was announced/);
});

test("CG-09 KN-11 a work starts from a need filed, which the human may complete or delete; its words are not theirs", (t) => {
  const project = new Project(t);
  const filed = ".runizer/needs/20261231-total-0001.md";
  project.write(
    filed,
    // As an editor of Windows leaves it.
    '---\r\nform: 1\r\ntitle: "Taxes"\r\nfrom: 20261230-total-0001\r\n---\r\nThey are not counted.\r\n',
  );
  project.commit();
  project.write(filed, project.read(filed).replace("counted.", "counted. Ask the price list."));
  const started = project.toTheEnd("--run", "needs/20261231-total-0001.md");
  assert.doesNotMatch(started.stdout, /Refused/);
  assert.match(project.launches()[0]?.brief ?? "", /Taxes[\s\S]*price list/);
  assert.equal(project.journal()[0]?.["need_filed"], true);
  assert.match(project.runizer("start", "--run", "needs/none.md").stdout, /No need is filed as none\.md/);
});

test("CG-A9 WV-41 WV-52 WV-66 a run finds a test that an earlier one broke: it waits, a run is added that repairs it, then it goes on @common", (t) => {
  const project = new Project(t);
  project.write(HIDDEN.path, HIDDEN.text);
  project.commit();
  project.agentsAnswer(...FOUND, ...END);
  const { stdout } = project.wave();
  assert.match(
    stdout,
    /broken by a run done before \(1\): the page\n[\s\S]*r02 waits for a run added; [^\n]*kept in refs\/runizer\/[\s\S]*fix1 begins[\s\S]*r02 goes on: what it made is there again[\s\S]*^Closed, objective reached\.$/m,
  );
  const [diagnosis, reader] = ["A finished run may be at fault", "The request: a run added"].map((words) =>
    project
      .launches()
      .map((one) => one.brief)
      .find((brief) => brief.includes(words)),
  );
  assert.match(
    diagnosis ?? "",
    /A finished run may be at fault[\s\S]*where the wave began: \["the page"\][\s\S]*"id":"r01"[^\n]*started_from/,
  );
  assert.match(
    reader ?? "",
    /The request: a run added[\s\S]*r01: the name is lost by r01 \(false since: the page\)[\s\S]*"id":"r01"/,
  );
  // The commit of the run that waited holds its own work alone, on that of the repair.
  assert.deepEqual(project.git("log", "-5", "--reverse", "--format=%s", "HEAD~1").split("\n").slice(1), [
    ...["feat: one", "feat: one", "feat: two", "feat: three"],
  ]);
  assert.equal(
    project.git("show", "--format=", "--name-only", "HEAD~2", "--", "src", "test"),
    "src/two.js\ntest/two.test.js",
  );
});

test("RN-80 RN-82 RN-83 RN-81 SC-05 a run that holds two results is cut before its code: its reader has its parts, each part its own needs, a commit for each @common", (t) => {
  const project = new Project(t);
  const [one, two] = [inFull("two", []), inFull("three", [])];
  const K2 = { ...K, id: "K2", from: ["C1"], see: { test: "test/three.test.js › the file of three" } };
  const first = one[0]?.result as { statements: object[]; fields: object };
  const parts = [
    { text: "The file of two", checks: ["K1"], why: "it is read alone" },
    { text: "The file of three", checks: ["K2"], why: "it is the last" },
  ];
  const needs = { ...first, statements: [...first.statements, K2], fields: { ...first.fields, parts } };
  const second = JSON.parse(JSON.stringify(two.slice(1)).replaceAll('"K1"', '"K2"'));
  const answers = [
    ...ROADMAP,
    ...run("one"),
    { result: needs },
    { result: PASS },
    ...one.slice(1),
    ...second,
  ];
  project.agentsAnswer(...answers, STOP);
  const { stdout } = project.wave();
  assert.match(stdout, /r02a begins[\s\S]*r02b begins[\s\S]*r03 begins/);
  const [reader = "", design = "", other = ""] = [11, 12, 17].map((at) => project.launches()[at]?.brief);
  assert.match(
    reader,
    /The request: a run cut in parts[\s\S]*The file of two[\s\S]*The file of three[\s\S]*"id":"K2"/,
  );
  assert.match(design, /It is a part of r02[\s\S]*"id":"r02b"[\s\S]*This run is not cut/);
  assert.match(design, /"id":"K1"/);
  assert.doesNotMatch(design, /"id":"K2"/);
  assert.match(other, /"id":"K2"/);
  assert.deepEqual(project.git("log", "--reverse", "--format=%s", "main..HEAD").split("\n").slice(0, 3), [
    ...["feat: one", "feat: two", "feat: three"],
  ]);
});
