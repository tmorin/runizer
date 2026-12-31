// A run of a wave that is given up: what is put back, what is kept, and what goes on.
import assert from "node:assert/strict";
import { test } from "node:test";
import { hook, page, toType, type } from "../tools/ends.ts";
import { Project } from "../tools/project.ts";
import { ASK, ask, askAt, FILES, needs, PLAN_OF_RUN, retry, task as taskOf, work } from "../tools/results.ts";
import { END, FOUR, NO, ROADMAP, run, STOP } from "../tools/wave.ts";

const lines = (project: Project, kind: string) => project.journal().filter((one) => one.kind === kind);
const filesOf = (project: Project, commit: string) =>
  project.git("show", "--format=", "--name-only", commit).split("\n").sort();

test("WV-50 WV-51 CG-14 a run given up is put back, a file of the human as it was, its work kept in git; those that need it are lost, the others are made", (t) => {
  const project = new Project(t);
  const before = project.read("src/total.js");
  project.write("notes.txt", "mine");
  const [asked, wrote] = run("two");
  // The rule goes away with the rest: what it hid would be taken for the human's.
  const many = Object.fromEntries(Array.from({ length: 25 }, (_, n) => [`hid/${n}.txt`, "x"]));
  const hidden = { ".gitignore": "junit.xml\nhid/\nsecret.txt\n", "secret.txt": "key", ...many };
  const files: Record<string, string | null> = { ...wrote.files, "src/total.js": "spoilt\n", ...hidden };
  files["notes.txt"] = "gone";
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
  assert.equal(project.read("notes.txt"), "mine");
  assert.equal(project.status(), "?? notes.txt");
  assert.equal(project.held(), null);
  type(project, toType(project, "wave")[0]);
  assert.equal(project.git("branch", "--show-current"), "main");
});

test("WV-51 names too long for the journal: all is put back, and what git ignores enters git no more than before", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  const [asked, wrote] = run("one");
  const long = (name: string) => `${Array(18).fill(name.repeat(200)).join("/")}.txt`;
  const names = Object.fromEntries(["a", "b", "c", "d"].map((one) => [long(one), "x"]));
  const files = { ...names, ".gitignore": "junit.xml\nsecret.txt\n", "secret.txt": "key" };
  project.agentsAnswer(...ROADMAP, asked, { ...wrote, files });
  assert.match(project.wave().stdout, /waits for an answer/);
  // The list is beside the journal: what an agent would write there makes nothing else go away.
  const list = `${project.local()}/raw/${lines(project, "changed").at(-1)?.["launch"]}/changes.json`;
  assert.ok(!project.read(list).includes("secret"));
  const listed = ["notes.txt", "secret.txt", ...Object.keys(files)];
  project.write(list, JSON.stringify(listed.map((path) => ({ path, how: "added" }))));
  const { stdout } = project.answer();
  assert.match(stdout, /r01 was given up: .*too long to be listed/);
  const aside = `refs/runizer/${project.runs()[0]?.split("/").at(-1)}/r01`;
  const kept = project.git("ls-tree", "-r", "--name-only", aside);
  assert.equal(kept.split("\n").filter((one) => /^[abcd]{200}/.test(one)).length, 4);
  assert.doesNotMatch(kept, /secret/);
  assert.equal(project.read("notes.txt"), "mine");
  assert.equal(project.status(), "?? notes.txt");
});

test("WV-51 WV-90 a run whose criterion was already true, and refused by its reader: nothing to put back, and the criterion is not confirmed", (t) => {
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
  assert.match(stdout, /partly reached: C[^;]* confirmed; .*not observed: C1/);
  assert.match(page(project, "wave"), /at the end: its test passes, but no run that promises it is done/);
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
  // No demand of its own: nothing is said of the words of the need, which the wave has answered.
  const reader = project.launches()[12]?.brief ?? "";
  assert.match(reader, /Seen by the script, for you to judge/);
  assert.doesNotMatch(reader, /no demand quotes/);
});

test("RN-72 WV-51 a commit that a hook refuses: the run is put back, does not enter git by another door, and the next one is made", (t) => {
  const project = new Project(t);
  hook(project, "commit-msg", "if grep -q two $1; then echo a secret; exit 1; fi");
  project.agentsAnswer(
    ...FOUR,
    ...run("one"),
    ...run("two"),
    { result: askAt("code") },
    ...run("three"),
    ...END,
  );
  assert.match(project.wave().stdout, / waits for an answer, /);
  assert.doesNotMatch(page(project, "runs/r02/result"), /Done\./);
  const { stdout } = project.answer();
  assert.match(stdout, /r02 was given up: the project refuses the commit [^;]*; r04/);
  assert.match(stdout, /What r02 left is put back; it is kept in \.runizer\/local\/waves\/\S+\/saved\/r02\./);
  assert.equal(project.git("for-each-ref", "refs/runizer"), "");
  assert.equal(project.git("log", "-1", "--format=%s", "HEAD~1"), "feat: three");
  assert.equal(project.git("status", "--porcelain"), "");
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

test("CG-14 a file that no agent may touch is put back, though the task names it, and the work counts as failed", (t) => {
  const project = new Project(t);
  project.write(
    ".runizer/settings.yaml",
    `${project.read(".runizer/settings.yaml")}limits: {off_limits: [infra/]}\n`,
  );
  project.write("infra/prod.txt", "as it was\n");
  project.commit();
  const files = { ...FILES, "infra/prod.txt": "changed\n" };
  project.agentsAnswer({ result: needs() }, { result: work(), files });
  const { stdout } = project.runizer("start", "--run", "Two decimals");
  assert.match(stdout, /may touch.*it is in .*; put back: infra\/prod\.txt/);
  assert.equal(project.read("infra/prod.txt"), "as it was\n");
  assert.match(project.launches()[1]?.brief ?? "", /Never change these, or your work fails:\*\* `infra\/`/);
  assert.match(stdout, /waits for an answer/);
});

test("CG-14 a link put where a forbidden folder was is taken away, though the folder is listed without its slash", (t) => {
  const project = new Project(t);
  project.write(
    ".runizer/settings.yaml",
    `${project.read(".runizer/settings.yaml")}limits: {off_limits: [infra]}\n`,
  );
  project.write("infra/prod.txt", "as it was\n");
  project.commit();
  const runs = ["sh", "-c", "rm -rf infra && ln -s src infra"];
  project.agentsAnswer({ result: needs() }, { result: work(), files: FILES, runs });
  assert.match(project.runizer("start", "--run", "Two decimals").stdout, /put back: infra, infra\/prod\.txt/);
  assert.equal(project.read("infra/prod.txt"), "as it was\n");
});
