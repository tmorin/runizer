import assert from "node:assert/strict";
import { test } from "node:test";
import { hook, page } from "../tools/ends.ts";
import { Project } from "../tools/project.ts";
import { ASK } from "../tools/results.ts";
import { atFault, END, inFull, ONLY, observed, PASS, roadmap, SHORT } from "../tools/wave.ts";

const [asked, wrote, verified] = ONLY;
const C2 = (answer: string, place = "src/three.js:1: its name") => observed({ check: "C2", answer, place });
/** The launches of the closing, after those of the steps and of the run. */
const closing = (project: Project) => project.launches().slice(10);

test("WV-90 CG-CA each criterion is looked at again: by its test, or by an agent that another one reads", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...SHORT, ...ONLY, C2("yes"), { result: PASS });
  const { stdout } = project.wave();
  assert.match(stdout, /C1: yes, looked for[\s\S]*C4: yes[\s\S]*observation: an agent[\s\S]*C2: yes/);
  assert.match(stdout, /^Closed, objective reached\.$/m);
  assert.equal(project.journal().at(-1)?.["result"], "reached");
  const said = page(project, "wave");
  assert.match(
    said,
    /- C2, \*\*confirmed\*\*(.*\n)* {2}- at the end: judged by an agent \(L12\), and by the one that read it \(L13\), .*three\.js:1/,
  );
  assert.match(said, /- C1, \*\*confirmed\*\*(.*\n)* {2}- at the end: the script saw it pass/);
  assert.match(said, /## To try by hand\n\n- Open the page, and choose Export/);
  const [author, reader] = closing(project).map((one) => one.brief);
  assert.match(author ?? "", /To be answered[^{]*\{"type":"C","id":"C2"[^\n]*\n\n\*\*Answered by the script/);
  // Only the project says what is there.
  assert.doesNotMatch(author ?? "", /The total is rounded|Done before|"id":"r01"/);
  assert.doesNotMatch(author ?? "", /"today"/);
  assert.match(author ?? "", /choices they come from:[\s\S]*"id":"D1"/);
  assert.match(reader ?? "", /### Accepted: observation[\s\S]*three\.js:1: its name/);
  assert.equal(project.git("status", "--porcelain"), "");
});

test("WV-91 the project goes elsewhere during the closing: the criteria are not observed, and it is in no commit", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...SHORT, ...ONLY, { ...C2("yes"), runs: ["git", "switch", "-qc", "elsewhere"] });
  assert.match(
    project.wave().stdout,
    /partly reached: C[^;]* confirmed; observation: the project is now on elsewhere.*; not observed: C2/,
  );
  assert.equal(closing(project).length, 1);
  assert.doesNotMatch(project.git("log", "-1", "--format=%s"), /^closing of/);
});

test("CG-14 the commit of the last run is written again during the closing: nothing more is believed", (t) => {
  const project = new Project(t);
  const runs = ["sh", "-c", "git rm -q test/three.test.js && git commit -q --amend --no-edit"];
  project.agentsAnswer(...SHORT, ...ONLY, { ...C2("yes"), runs }, { result: PASS });
  const { stdout } = project.wave();
  assert.match(
    stdout,
    /partly reached: C[^;]* confirmed; observation: the project is now on .*; not observed: C2/,
  );
  assert.match(stdout, /The closing is in no commit|the commit of one run\./);
});

/** Does something once only: when its run is done. */
const last = (what: string) =>
  `import { test } from "node:test";\nimport { execSync } from "node:child_process";\nimport { existsSync } from "node:fs";\ntest("the file of three", () => { if (existsSync("away")) execSync(${JSON.stringify(what)}); else execSync("mkdir away"); });\n`;
test("WV-90 CG-24 a test goes elsewhere, or sets up a harness, during the last pass: no criterion is true by it", (t) => {
  const cases: [string, string, RegExp][] = [
    [
      "elsewhere",
      "git switch -qc elsewhere",
      /not reached: the project is now on elsewhere.*; not observed: C1, C2, C4/,
    ],
    [
      "set-up",
      "mkdir -p .runizer/waves; echo x > .runizer/waves/x.md",
      /set-up files changed since the start: .*x\.md.*not observed: C1, C2, C4/,
    ],
  ];
  for (const [what, command, expected] of cases) {
    const project = new Project(t);
    const files = { ...wrote.files, "test/three.test.js": last(command) };
    project.agentsAnswer(...SHORT, asked, { ...wrote, files }, verified, ...END);
    // A file written after the run: the closing tests again (CG-A4).
    hook(project, "post-commit", "echo later > later.txt");
    const { stdout } = project.wave();
    assert.match(stdout, expected, what);
    assert.equal(closing(project).length, 0, what);
    assert.equal(project.held() === null, what === "elsewhere", what);
    assert.equal(/^ {4}rm \.runizer\/local\/lock$/m.test(stdout), what === "set-up", what);
  }
});

test("CG-24 WV-91 the last reader of a wave changes a set-up file: it is named, and the folder waits for the human", (t) => {
  const project = new Project(t);
  const files = { ".claude/settings.json": "{}" };
  project.agentsAnswer(...SHORT, ...ONLY, C2("yes"), { result: PASS, files });
  const { stdout } = project.wave();
  assert.match(stdout, /set-up files changed since the start: \.claude\/settings\.json.*not observed: C2/);
  assert.notEqual(project.held(), null);
  assert.match(stdout, /^ {4}rm \.runizer\/local\/lock$/m);
  assert.doesNotMatch(project.git("ls-tree", "-r", "--name-only", "HEAD"), /\.claude/);
});

test("a defect during the closing is said to be there", (t) => {
  const project = new Project(t);
  const runs = ["sh", "-c", "for one in .runizer/waves/*/journal.jsonl; do echo x >> $one; done"];
  project.agentsAnswer(...SHORT, ...ONLY, { ...C2("yes"), runs });
  const { stdout, stderr } = project.wave();
  assert.match(stdout + stderr, /stopped in its closing/);
});

test("CG-14 AG-20 who looks at the end changes nothing: it is put back, and the closing goes on", (t) => {
  const project = new Project(t);
  project.agentsAnswer(
    ...SHORT,
    ...ONLY,
    { ...C2("yes"), files: { "src/three.js": "better" } },
    { result: PASS },
  );
  assert.match(project.wave().stdout, /objective reached/);
  assert.equal(project.read("src/three.js"), wrote.files?.["src/three.js"]);
  assert.equal(project.git("status", "--porcelain"), "");
});

test("WV-90 CG-54 a direction given to the steps is for them: neither the runs nor the closing receive it", (t) => {
  const project = new Project(t);
  const stop = { result: { ...roadmap, outcome: "handed-back", reason: "too large", statements: [] } };
  const told = { direction: "retry", question: null, goes_on_at: "roadmap", different: "one run only" };
  const direction = { result: { ...ASK, fields: { ...ASK.fields, ...told } } };
  project.agentsAnswer(
    ...[...SHORT.slice(0, 5), stop, direction, ...SHORT.slice(5), ...ONLY],
    ...[C2("yes"), { result: PASS }],
  );
  assert.match(project.wave().stdout, /^Closed, objective reached\.$/m);
  const received = project
    .launches()
    .flatMap(({ brief }, index) => (brief.includes("one run only") ? [index + 1] : []));
  assert.deepEqual(received, [8, 9]);
});

test("WV-66 CG-52 a test goes red once the runs are over: one more run repairs it, and the wave is reached @common", (t) => {
  const project = new Project(t);
  const name = "the file of three";
  const broken = `import { test } from "node:test";\nimport { existsSync } from "node:fs";\ntest("${name}", () => { if (existsSync("later.txt")) throw new Error("later"); });\n`;
  const files = { ...wrote.files, "test/three.test.js": broken };
  project.agentsAnswer(
    ...[...SHORT, asked, { ...wrote, files }, verified],
    ...[
      C2("yes"),
      atFault("r01", "C1", "C4", name),
      { result: PASS },
      ...inFull("three", []),
      C2("yes"),
      { result: PASS },
    ],
  );
  // Seen by no run: the closing tests again (CG-A4).
  hook(project, "post-commit", "[ -e .git/once ] || { touch .git/once; echo later > later.txt; }");
  const { stdout } = project.wave();
  assert.match(stdout, /C1: no[\s\S]*fix1 is added[\s\S]*C1: yes[\s\S]*^Closed, objective reached\.$/m);
  const [, reader, request] = closing(project).map((one) => one.brief);
  assert.match(
    reader ?? "",
    /False now,\*\* criteria and tests newly red: \["C1","C4","the file of three"\]\n[\s\S]*"id":"r01"[^\n]*started_from/,
  );
  assert.match(
    request ?? "",
    /The request: a run added[\s\S]*r01: the name is lost by r01 \(false since: C1, C4, the file of three\)/,
  );
  // Each run has its commit, then the closing.
  assert.deepEqual(project.git("log", "-3", "--format=%s").split("\n").slice(1), [
    "feat: three",
    "feat: three",
  ]);
});
