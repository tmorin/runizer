import assert from "node:assert/strict";
import { lstatSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { hook, page, toType, type } from "../tools/ends.ts";
import type { Answer } from "../tools/false-claude.ts";
import { Project } from "../tools/project.ts";
import { ASK, ask, PLAN_OF_RUN, retry, task as taskOf, verdict, work } from "../tools/results.ts";
import { END, ROADMAP, roadmap, run, STOP } from "../tools/wave.ts";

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
  assert.deepEqual(filesOf(project, "HEAD"), [`${folder}/journal.jsonl`, `${folder}/wave.md`]);
  // Each commit holds the lines of its run, down to its end; nothing is left after the last one.
  assert.match(project.git("show", `HEAD~2:${folder}/journal.jsonl`), /"to":"done"[^\n]*$/);
  assert.equal(project.git("status", "--porcelain"), "");
  assert.equal(project.held(), null);

  // All the tests once at the start, then for each run, which begins with what the one before showed, then at the end.
  const passes = lines(project, "tests-started");
  assert.deepEqual(
    passes.map((one) => `${one["tests"]} ${one["scope"]}`),
    [...["P1 complete", "P2 sample", "P3 complete", "P4 complete", "P5 complete", "P6 complete"]],
  );
  assert.deepEqual(
    lines(project, "launch-started").map((one) => one["launch"]),
    [...Array(18).keys()].map((one) => `L${one + 1}`),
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
  assert.match(second, /\| L11 \|/);
  assert.doesNotMatch(second, /\| L(8|10|14) \||To keep/);
  type(project, toType(project, "wave")[0]);
  assert.equal(project.git("log", "-1", "--format=%s", "main"), "closing of let users export their invoices");
});

test("WV-42 SC-11 each run receives its line, what it comes from, and what the runs before did, chose and prove", (t) => {
  const project = new Project(t);
  const [asked, wrote] = run("one");
  const choice = {
    type: "D",
    id: "D3",
    text: "Written once",
    from: ["C4"],
    principle: 5,
    set_aside: ["twice"],
  };
  const noted = { type: "F", id: "F1", text: "The name is short", from: [], place: "src/one.js:1" };
  const read = verdict({ statements: [{ ...noted, severity: "noted", status: "open" }] });
  project.agentsAnswer(
    ...[...ROADMAP, asked, { ...wrote, result: { ...work(), statements: [choice] } }, { result: read }],
    ...run("two"),
  );
  project.wave();
  const briefs = project
    .launches()
    .slice(7, 13)
    .map(({ brief }) => brief.split("### This run")[1]?.split("\n### ")[0] ?? "");
  assert.equal(briefs.length, 6);
  for (const brief of briefs.slice(0, 3)) {
    assert.match(
      brief,
      /"id":"r01"[\s\S]*"id":"C4"[\s\S]*come[s]? from[\s\S]*"id":"N1"[\s\S]*"id":"D2"[\s\S]*"id":"X1"/,
    );
    assert.doesNotMatch(brief, /"id":"(r02|C1|C2)"|Done before|Tests that prove/);
  }
  // The reader of the second run knows which tests of the first one it must find whole.
  for (const brief of briefs.slice(3)) {
    assert.match(brief, /"id":"r02"[\s\S]*"id":"C1"[\s\S]*Done before, by r01[\s\S]*The total is rounded/);
    assert.match(brief, /It chose:\n\n- \{"text":"Written once","set_aside":\["twice"\]\}/);
    assert.match(brief, /left open:\n\n- \{"text":"The name is short"/);
    assert.match(
      brief,
      /never to be weakened[\s\S]*\{"test":"test\/one\.test\.js › the file of one","proves":\["K1 of r01","C4"\]\}/,
    );
  }
  const needsPage = project.read(`${project.runs()[0]}/runs/r01/needs.md`);
  assert.match(needsPage, /## What this run does of it[\s\S]*\*\*C4\.\*\*/);
});

test("RN-02 a run of a wave may be designed and planned: its names go on after those of the wave", (t) => {
  const project = new Project(t);
  const [asked, wrote, read] = run("two");
  const { needs: _, design, planning, "review-plan": pass } = PLAN_OF_RUN;
  const [choice] = design.statements;
  const [task] = planning.statements;
  const fields = { run_form: "full", not_light: "a format", files: [] };
  const plan = [
    { ...Object(asked.result), fields },
    {
      ...design,
      statements: [{ ...choice, id: "D3", from: ["C1", "K1"] }],
      fields: { ...design.fields, answers: [{ check: "K1", how: "a file" }] },
    },
    { ...planning, statements: [{ ...task, from: ["K1", "D3"], files: Object.keys(wrote.files ?? {}) }] },
    pass,
  ].map((result) => ({ result }));
  const own = { ...choice, id: "D4", from: ["D3"] };
  const done = { ...wrote, result: { ...taskOf(), statements: [own] } };
  project.agentsAnswer(...ROADMAP, ...run("one"), ...plan, done, read, STOP, { result: ASK }, ...END);
  const { stdout } = project.toTheEnd();
  assert.match(stdout, /r03 was given up/);
  assert.equal(lines(project, "launch-started").at(-1)?.["launch"], "L20", stdout);
  const folder = `${project.runs()[0]}/runs/r02`;
  assert.match(project.read(`${folder}/result.md`), /^Full form/m);
  assert.match(project.read(`${folder}/design.md`), /\*\*D3\.[\s\S]*\*\*D4\./);
  const briefs = project.launches().map((one) => one.brief);
  // No demand of its own: nothing is said of the words of the need, which the wave has answered.
  assert.match(briefs[13] ?? "", /Seen by the script, for you to judge/);
  assert.doesNotMatch(briefs[13] ?? "", /no demand quotes/);
  assert.match(briefs.at(-4) ?? "", /Done before, by r02[\s\S]*It chose:[\s\S]*toLine/);
});

/** r03 does not need r02; r04 does. */
const FOUR = ROADMAP.map(({ result }) => {
  if (result !== roadmap) return { result };
  const [r01, r02, r03] = roadmap.statements;
  const after = (run: string) => [{ run, why: "its file" }];
  const r04 = { ...r03, id: "r04", from: [], after: after("r02") };
  return { result: { ...roadmap, statements: [r01, r02, { ...r03, after: after("r01") }, r04] } };
});
const NO = { result: { ...work(), outcome: "handed-back", reason: "it cannot be made" } };

test("WV-50 WV-51 a run given up is put back, its work kept in git; those that need it are lost, the others are made", (t) => {
  const project = new Project(t);
  const before = project.read("src/total.js");
  const [asked, wrote] = run("two");
  // The rule goes away with the rest: what it hid would be taken for the human's.
  const many = Object.fromEntries(Array.from({ length: 25 }, (_, n) => [`hid/${n}.txt`, "x"]));
  const hidden = { ".gitignore": "junit.xml\nhid/\nsecret.txt\n", "secret.txt": "key", ...many };
  const files: Record<string, string | null> = { ...wrote.files, "src/total.js": "spoilt\n", ...hidden };
  project.agentsAnswer(
    ...FOUR,
    ...run("one"),
    asked,
    { ...NO, files },
    { result: ASK },
    ...run("three"),
    ...END,
  );
  const { stdout } = project.toTheEnd();
  assert.match(stdout, /What r02 left is put back; it is kept in refs\/runizer\/\S+\/r02\.\n.*r03 begins/);
  assert.match(
    stdout,
    /partly reached: C[^;]* confirmed; r02 was given up: light-work: .*it cannot be made.*; r04 was not started: it needs r02; not true: C1$/m,
  );
  assert.match(stdout, /the commits of 2 runs, then that of the closing/);
  const [folder = ""] = project.runs();
  const saved = `.runizer/local/${folder.slice(".runizer/".length)}/saved/r02`;
  assert.equal(project.read(`${saved}/src/total.js`), "spoilt\n");
  assert.equal(project.read(`${saved}/src/two.js`), files["src/two.js"]);
  assert.equal(project.read(`${saved}-hidden/secret.txt`), "key");
  // One commit on that of the run before, with what the run made, and neither its tests nor what git ignored.
  const aside = `refs/runizer/${folder.split("/").at(-1)}/r02`;
  assert.equal(project.git("show", `${aside}:src/total.js`), "spoilt");
  assert.equal(project.git("rev-parse", `${aside}~1`), project.git("rev-parse", "HEAD~2"));
  assert.doesNotMatch(project.git("ls-tree", "-r", "--name-only", aside), /secret/);
  assert.match(
    project.read(`${folder}/wave.md`),
    /r02\/result\.md\)\. What it made is kept in refs\/runizer\/\S+\/r02\./,
  );
  assert.equal(project.read("src/total.js"), before);
  // The third starts from the commit of the first, and its commit holds the pages of the second.
  const third = project.journal().find((one) => one["run"] === "r03");
  assert.equal(third?.["commit"], project.git("rev-parse", "HEAD~2"));
  assert.deepEqual(filesOf(project, "HEAD~1"), [
    ...["journal.jsonl", "runs/r02/needs.md", "runs/r02/result.md"].map((one) => `${folder}/${one}`),
    ...["runs/r03/design.md", "runs/r03/needs.md", "runs/r03/result.md", "wave.md"].map(
      (one) => `${folder}/${one}`,
    ),
    ...["src/three.js", "test/three.test.js"],
  ]);
  assert.match(
    project.launches().at(-3)?.brief ?? "",
    /Tried before, and given up: r02[\s\S]*it cannot be made/,
  );
  // Compared with the tests of the first run, that are still there.
  assert.match(
    project.read(`${folder}/runs/r03/result.md`),
    /Before the change: 3 passed, 0 failed; on the change: 4/,
  );
  assert.match(
    project.read(`${folder}/runs/r02/result.md`),
    /^\*\*Given up[\s\S]*What r02 left is put back/m,
  );
  const said = page(project, "wave");
  assert.match(said, /- r04\. .*\n {2}- Not started: it needs r02\./);
  assert.doesNotMatch(said, /Left by an agent/);
  assert.equal(project.git("status", "--porcelain"), "");
  assert.equal(project.held(), null);
  type(project, toType(project, "wave")[0]);
  assert.equal(project.git("branch", "--show-current"), "main");
});

test("WV-51 names too long for the journal: all is put back, and what git ignores enters git no more than before", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  const [asked, wrote] = run("two");
  const long = (name: string) => `${Array(18).fill(name.repeat(200)).join("/")}.txt`;
  const names = Object.fromEntries(["a", "b", "c", "d"].map((one) => [long(one), "x"]));
  const files = { ...names, ".gitignore": "junit.xml\nsecret.txt\n", "secret.txt": "key" };
  project.agentsAnswer(...FOUR, ...run("one"), asked, { ...wrote, files }, ...run("three"), ...END);
  assert.match(project.wave().stdout, /waits for an answer/);
  // The list is beside the journal: what an agent would write there makes nothing else go away.
  const list = `${project.local()}/raw/${lines(project, "changed").at(-1)?.["launch"]}/changes.json`;
  assert.ok(!project.read(list).includes("secret"));
  const listed = ["notes.txt", "secret.txt", ...Object.keys(files)];
  project.write(list, JSON.stringify(listed.map((path) => ({ path, how: "added" }))));
  const { stdout } = project.answer();
  assert.match(stdout, /r02 was given up: .*too long to be listed/);
  const aside = `refs/runizer/${project.runs()[0]?.split("/").at(-1)}/r02`;
  const kept = project.git("ls-tree", "-r", "--name-only", aside);
  assert.equal(kept.split("\n").filter((one) => /^[abcd]{200}/.test(one)).length, 4);
  assert.doesNotMatch(kept, /secret/);
  assert.equal(project.read("notes.txt"), "mine");
  assert.equal(project.status(), "?? notes.txt");
});

test("CG-14 a run given up that touched a file of the human is put back, and this file as it was", (t) => {
  const [asked, wrote] = run("two");
  const project = new Project(t);
  project.write("notes.txt", "mine");
  const files = { ...wrote.files, "notes.txt": "gone" };
  project.agentsAnswer(
    ...FOUR,
    ...[...run("one"), asked, { ...NO, files }, { result: ASK }, ...run("three")],
    ...END,
  );
  const { stdout } = project.toTheEnd();
  assert.match(stdout, /r02 was given up/);
  assert.match(stdout, /the commits of 2 runs/);
  assert.equal(project.read("notes.txt"), "mine");
  assert.equal(project.held(), null);
});

test("CG-B9 CG-91 a right is missing in a run: given, this run goes on, and those after it are made", (t) => {
  const [asked, wrote, read] = run("two");
  const project = new Project(t);
  const refused = [{ tool_name: "Bash", tool_input: { command: "make" } }];
  const no = { ...NO, files: wrote.files ?? {}, refused };
  project.agentsAnswer(...ROADMAP, ...run("one"), asked, no, wrote, read, ...run("three"), ...END);
  assert.match(project.wave().stdout, /is paused in code of r02\.\nTo put right: the harness does not let/);
  assert.match(project.runizer("start").stdout, /the commits of 3 runs, then that of the closing/);
});

test("WV-51 a run whose criterion was already true, and refused by its reader, has nothing to put back", (t) => {
  const project = new Project(t);
  const [asked, wrote, read] = run("two");
  for (const [path, text] of Object.entries(wrote.files ?? {})) project.write(path, text ?? "");
  project.git("add", ".");
  project.git("commit", "-qm", "two");
  const F1 = {
    type: "F",
    id: "F1",
    text: "it is not that",
    from: [],
    place: "src/two.js",
    severity: "serious",
  };
  const no = { result: { ...Object(read.result), outcome: "rework", statements: [F1] } };
  project.agentsAnswer(...FOUR, ...run("one"), asked, no, { result: ask("F1") }, ...run("three"), ...END);
  const { stdout } = project.toTheEnd();
  assert.match(stdout, /r02 was given up: the reader of the change refuses it: F1.*; r04 was not started/);
  assert.match(stdout, /the commits of 2 runs/);
});

test("CG-14 CG-91 a hook that refuses the commit and moves the project: nothing is put back until it is back", (t) => {
  const project = new Project(t);
  const mine = "git commit -q --allow-empty -m mine --no-verify";
  hook(project, "commit-msg", `if grep -q two $1; then ${mine}; exit 1; fi`);
  project.agentsAnswer(...FOUR, ...run("one"), ...run("two"), ...run("three"), ...END);
  const { stdout } = project.wave();
  assert.match(stdout, /To put right: the project is now on/);
  assert.equal(project.read("src/two.js"), run("two")[1].files?.["src/two.js"]);
  assert.notEqual(project.held(), null);
});

test("CG-54 WV-51 a run of a wave that goes back by a direction keeps its work under the name of the wave", (t) => {
  const project = new Project(t);
  const [asked, wrote, read] = run("one");
  const wrong = { ...wrote, result: { ...work(), outcome: "handed-back", reason: "it cannot be made" } };
  const { design, planning, "review-plan": pass } = PLAN_OF_RUN;
  const [choice] = design.statements;
  const [task] = planning.statements;
  const plan = [
    {
      ...design,
      statements: [{ ...choice, id: "D3", from: ["C4", "K1"] }],
      fields: { ...design.fields, answers: [{ check: "K1", how: "a file" }] },
    },
    { ...planning, statements: [{ ...task, from: ["K1", "D3"], files: Object.keys(wrote.files ?? {}) }] },
    pass,
  ].map((result) => ({ result }));
  const done = { ...wrote, result: { ...taskOf(), statements: [] } };
  project.agentsAnswer(...ROADMAP, asked, wrong, { result: retry("design") }, ...plan, done, read, STOP, {
    result: ASK,
  });
  const { stdout } = project.wave();
  const wave = project.runs()[0]?.split("/").at(-1);
  assert.equal(
    project.git("for-each-ref", "--format=%(refname)", "refs/runizer/"),
    `refs/runizer/${wave}/r01`,
  );
  assert.match(stdout, /r02 begins/);
});

test("RN-72 a commit that a hook refuses: the run is put back, and the next one is made", (t) => {
  const project = new Project(t);
  hook(project, "commit-msg", "! grep -q 'two' $1");
  project.agentsAnswer(...FOUR, ...run("one"), ...run("two"), ...run("three"), ...END);
  const { stdout } = project.wave();
  assert.match(stdout, /r02 was given up: the project refuses the commit; r04/);
  assert.equal(project.git("log", "-1", "--format=%s", "HEAD~1"), "feat: three");
  assert.equal(project.git("status", "--porcelain"), "");
});

test("CG-84 a hook adds a file to the closing: its commit is there, and it is said", (t) => {
  const project = new Project(t);
  hook(
    project,
    "pre-commit",
    "git diff --cached --name-only | grep -v waves || { echo > more; git add more; }",
  );
  project.agentsAnswer(...ROADMAP, ...run("one"), ...run("two"), ...run("three"), ...END);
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

test("WV-51 the work of a run that the project refuses to commit does not enter git by another door", (t) => {
  const project = new Project(t);
  hook(project, "pre-commit", "echo a secret; exit 1");
  project.agentsAnswer(...ROADMAP, ...run("one"));
  const { stdout } = project.wave();
  assert.match(stdout, /What r01 left is put back; it is kept in \.runizer\/local\/waves\/\S+\/saved\/r01\./);
  assert.equal(project.git("for-each-ref", "refs/runizer"), "");
});

test("CG-89 WV-91 a hook makes a commit of its own after that of a run: the wave closes, without a commit there", (t) => {
  const project = new Project(t);
  hook(
    project,
    "post-commit",
    "test -f .git/done || { touch .git/done; git commit -q --allow-empty -m mine; }",
  );
  project.agentsAnswer(...ROADMAP, ...run("one"), ...run("two"));
  const { stdout } = project.wave();
  assert.match(stdout, /not reached: r01 was given up: a hook changed the commit/);
  assert.equal(project.launches().length, 10);
  assert.equal(project.git("log", "-1", "--format=%s"), "mine");
  assert.match(
    project.read(`${project.runs()[0]}/wave.md`),
    /The closing is in no commit: the project is now on/,
  );
});

test("WV-90 a criterion whose test passes is not confirmed, when no run that promises it is done", (t) => {
  const project = new Project(t);
  const [asked, wrote, read] = run("two");
  for (const [path, text] of Object.entries(wrote.files ?? {})) project.write(path, text ?? "");
  project.git("add", ".");
  project.git("commit", "-qm", "two");
  const found = { type: "F", id: "F1", text: "it proves nothing", from: [], place: "src/two.js" };
  const no = { ...Object(read.result), outcome: "rework", statements: [{ ...found, severity: "serious" }] };
  project.agentsAnswer(...FOUR, ...run("one"), asked, { result: no }, ...run("three"), ...END);
  const { stdout } = project.toTheEnd();
  assert.match(stdout, /partly reached: C[^;]* confirmed; r02 was given up: .*not observed: C1/);
  assert.match(
    project.read(`${project.runs()[0]}/wave.md`),
    /at the end: its test passes, but no run that promises it is done/,
  );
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
