import assert from "node:assert/strict";
import { lstatSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import { hook, page, toType, type } from "../tools/ends.ts";
import type { Answer } from "../tools/false-claude.ts";
import { Project } from "../tools/project.ts";
import { K, needs, PLAN_OF_RUN, STEPS_OF_WAVE, task as taskOf, verdict, work } from "../tools/results.ts";

const { findings, cause, objective: before, solution, roadmap: cut } = STEPS_OF_WAVE;
/** Each run makes one criterion true, seen by the test that it adds. */
const PROMISES = { one: ["C4", "r01"], two: ["C1", "r02"], three: ["C2", "r03"] } as const;
type Name = keyof typeof PROMISES;
const testOf = (name: string) => `test/${name}.test.js › the file of ${name}`;
const changed = <T extends { statements: object[] }>(step: T, at: 0 | 1, by: (name: Name) => object): T => ({
  ...step,
  statements: step.statements.map((one) => {
    const name = (Object.keys(PROMISES) as Name[]).find((key) => "id" in one && PROMISES[key][at] === one.id);
    return name ? { ...one, ...by(name) } : one;
  }),
});
const objective = changed(before, 0, (name) => ({ see: { test: testOf(name) } }));
const roadmap = changed(cut, 1, (name) => ({
  ...{ from: [PROMISES[name][0]], run_form: "light", not_light: "" },
}));
const PASS = { ...EXAMPLES["review-analysis"], outcome: "pass", statements: [] };
const ROADMAP = [findings, cause, objective, solution, PASS, roadmap, PASS].map((result) => ({ result }));

const STOP = { result: { ...needs(), outcome: "handed-back", reason: "enough", statements: [] } };
/** A light run that adds a file and its test. */
function run(name: Name): [Answer, Answer, Answer] {
  const file = `test/${name}.test.js`;
  const check = { ...K, from: [PROMISES[name][0]], see: { test: testOf(name) } };
  const fields = { run_form: "light", files: [`src/${name}.js`, file] };
  return [
    { result: needs({ statements: [check], fields }) },
    {
      result: work({ subject: `feat: ${name}` }),
      files: {
        [`src/${name}.js`]: `export const name = "${name}";\n`,
        [file]: `import assert from "node:assert";\nimport { test } from "node:test";\nimport { name } from "../src/${name}.js";\n\ntest("the file of ${name}", () => assert.equal(name, "${name}"));\n`,
      },
    },
    { result: verdict() },
  ];
}
const lines = (project: Project, kind: string) => project.journal().filter((one) => one.kind === kind);
const filesOf = (project: Project, commit: string) =>
  project.git("show", "--format=", "--name-only", commit).split("\n").sort();

test("WV-40 WV-41 WV-43 WV-80 FM-08 three runs, one after the other: a commit each, that holds its pages, then one for the closing", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...ROADMAP, ...run("one"), ...run("two"), ...run("three"));
  const { stdout } = project.wave();
  assert.match(stdout, /All its runs are done\. Whether the need is reached is for you to see/);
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

  // All the tests once at the start, then once for each run: a run begins with what the one before showed.
  const passes = lines(project, "tests-started");
  assert.deepEqual(
    passes.map((one) => `${one["tests"]} ${one["scope"]}`),
    [...["P1 complete", "P2 sample", "P3 complete", "P4 complete", "P5 complete"]],
  );
  assert.deepEqual(
    lines(project, "launch-started").map((one) => one["launch"]),
    [...Array(16).keys()].map((one) => `L${one + 1}`),
  );
  const starts = project.journal().filter((one) => one["run"]);
  assert.deepEqual(
    starts.map((one) => one["commit"]),
    ["main", "HEAD~3", "HEAD~2"].map((one) => project.git("rev-parse", one)),
  );

  const said = page(project, "wave");
  assert.match(said, /- r02\. .*\n {2}- Done\. See \[its page\]\(runs\/r02\/result\.md\)/);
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
  project.agentsAnswer(...ROADMAP, ...run("one"), ...plan, done, read, STOP);
  const { stdout } = project.wave();
  assert.match(stdout, /r03 was given up/);
  assert.equal(lines(project, "launch-started").at(-1)?.["launch"], "L17", stdout);
  const folder = `${project.runs()[0]}/runs/r02`;
  assert.match(project.read(`${folder}/result.md`), /^Full form/m);
  assert.match(project.read(`${folder}/design.md`), /\*\*D3\.[\s\S]*\*\*D4\./);
  const briefs = project.launches().map((one) => one.brief);
  // No demand of its own: nothing is said of the words of the need, which the wave has answered.
  assert.match(briefs[13] ?? "", /Seen by the script, for you to judge/);
  assert.doesNotMatch(briefs[13] ?? "", /no demand quotes/);
  assert.match(briefs.at(-1) ?? "", /Done before, by r02[\s\S]*It chose:[\s\S]*toLine/);
});

test("the first run that does not end well closes the wave: what was done before it stays", (t) => {
  const project = new Project(t);
  const [asked, wrote] = run("two");
  const no = { ...wrote, result: { ...work(), outcome: "handed-back", reason: "it cannot be made" } };
  project.agentsAnswer(...ROADMAP, ...run("one"), asked, no);
  const { stdout } = project.wave();
  assert.match(stdout, /Closed, objective not reached: r02 was given up: light-work: .*it cannot be made/);
  assert.match(stdout, /the commit of one run, then that of the closing/);
  assert.equal(project.launches().length, 12);
  const said = page(project, "wave");
  assert.match(said, /- r02\. .*\n {2}- Given up: .*See \[its page\]\(runs\/r02\/result\.md\)/);
  assert.match(said, /- r03\. .*\n {2}- Not started\./);
  const [folder] = project.runs();
  assert.deepEqual(filesOf(project, "HEAD"), [
    ...["journal.jsonl", "runs/r02/needs.md", "runs/r02/result.md", "wave.md"].map(
      (one) => `${folder}/${one}`,
    ),
  ]);
  assert.equal(project.git("status", "--porcelain"), "?? src/two.js\n?? test/two.test.js");
  // Its files are left: the line that puts them aside keeps the branch, and what is on it.
  assert.notEqual(project.held(), null);
  const [aside, keep] = toType(project, "wave");
  assert.ok(!aside?.includes("branch -D"), aside);
  type(project, aside);
  assert.equal(project.git("status", "--porcelain"), "");
  assert.equal(project.git("log", "--format=%s", "main..HEAD").split("\n").at(-1), "feat: one");
  assert.equal(project.held(), null);
  type(project, keep);
  assert.equal(project.git("branch", "--show-current"), "main");
});

test("CG-02 FM-53 an agent changes the page of a run already done: it is put back, and the work stops", (t) => {
  const project = new Project(t);
  const [asked, wrote] = run("two");
  const runs = ["sh", "-c", "sed -i s/Light/Other/ .runizer/waves/*/runs/r01/result.md"];
  project.agentsAnswer(...ROADMAP, ...run("one"), asked, { ...wrote, runs });
  const { stdout } = project.wave();
  assert.match(stdout, /r02, code[\s\S]*r01\/result\.md was changed by something else/);
  assert.match(project.read(`${project.runs()[0]}/runs/r01/result.md`), /^Light form/m);
});

test("CG-24 WV-95 what an agent changes in the folder of another work is in no commit, the closing included", (t) => {
  const project = new Project(t);
  const other = ".runizer/waves/20260101-x-1234";
  project.write(`${other}/result.md`, "Done.\n");
  project.git("add", ".");
  project.git("commit", "-qm", "an older work");
  const [asked, wrote] = run("two");
  const runs = ["sh", "-c", `echo false >> ${other}/result.md; echo new > ${other}/wave.md`];
  project.agentsAnswer(...ROADMAP, ...run("one"), asked, { ...wrote, runs });
  assert.match(project.wave().stdout, /set-up files changed since the start: .*result\.md/);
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
      [...run("one"), STOP],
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
      [run("one")[0], { result: verdict() }, asked, stops],
      "already there",
    ],
  ];
  for (const [what, prepare, answers, last] of cases) {
    const project = new Project(t);
    prepare(project);
    project.agentsAnswer(...ROADMAP, ...answers);
    const { stdout } = project.wave();
    const typed = toType(project, "wave");
    // The last line drops all: what comes before it keeps the work.
    for (const line of typed.length > 1 ? typed.slice(0, -1) : typed) type(project, line);
    assert.equal(project.git("branch", "--show-current"), "main", `${what}: ${stdout}`);
    assert.equal(project.git("log", "-1", "--format=%s"), last, what);
    assert.equal(project.held(), null, what);
    if (what.startsWith("the closing")) assert.doesNotMatch(stdout, /then that of the closing/);
  }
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
