import assert from "node:assert/strict";
import { lstatSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import { hook, page, toType, type } from "../tools/ends.ts";
import type { Answer } from "../tools/false-claude.ts";
import { Project } from "../tools/project.ts";
import { E, K, N, needs, STEPS_OF_WAVE, verdict, work } from "../tools/results.ts";

const { findings, cause, objective, solution, roadmap } = STEPS_OF_WAVE;
const PASS = { ...EXAMPLES["review-analysis"], outcome: "pass", statements: [] };
const ROADMAP = [findings, cause, objective, solution, PASS, roadmap, PASS].map((result) => ({ result }));

const STOP = { result: { ...needs(), outcome: "handed-back", reason: "enough", statements: [] } };
/** A light run that adds a file and its test. */
function run(name: string): [Answer, Answer, Answer] {
  const file = `test/${name}.test.js`;
  const check = { ...K, see: { test: `${file} › the file of ${name}` } };
  const asked = needs({ fields: { ...needs().fields, files: [`src/${name}.js`, file] } });
  return [
    { result: { ...asked, statements: asked.statements.map((one) => (one === K ? check : one)) } },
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

test("WV-42 each run receives its line and the criteria that it promises, and not those of the others", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...ROADMAP, ...run("one"));
  project.wave();
  const [asked = "", , read = ""] = project
    .launches()
    .slice(7)
    .map((one) => one.brief);
  for (const brief of [asked, read]) {
    const mine = brief.split("### This run")[1]?.split("\n### ")[0] ?? "";
    assert.match(mine, /"id":"r01"[\s\S]*"id":"C4"/);
    assert.doesNotMatch(mine, /"id":"(r02|C1|C2)"/);
  }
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
  const nothing = {
    ...run("x")[0],
    result: needs({ statements: [N, E, { ...K, see: { test: "a › total of nothing" } }] }),
  };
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
      (project) => project.write("notes.txt", "mine"),
      [nothing, { result: verdict() }, asked, stops],
      "First commit",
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
