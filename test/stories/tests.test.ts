import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { hook } from "../tools/ends.ts";
import { PROGRAM, Project, SETTINGS } from "../tools/project.ts";
import { ALL_WELL, E, FILES, K, N, NEED, needs, task, verdict, work } from "../tools/results.ts";
import { command, PASSED as pass, REFUSAL as refusal, SEARCHED, SUITE } from "../tools/search.ts";

const answers = (project: Project) =>
  project
    .journal()
    .filter((line) => line.kind === "checked")
    .map((line) => `${line["check"]} ${line["answer"]}`);

test("RN-11 each check is looked for in the tests that passed at the start, and none is run for it: not yet, or already true", (t) => {
  const project = new Project(t);
  const already = { ...K, id: "K2", see: { test: "test/total.test.js › total of nothing" } };
  project.agentsAnswer({ result: needs({ statements: [N, E, K, already] }) });
  const run = project.runizer("start", "--run", "x");
  assert.deepEqual(answers(project), ["K1 not-yet", "K2 already-true"]);
  assert.match(run.stdout, /P1: 2 passed, 0 failed/);
  assert.equal(project.journal().filter((line) => line.kind === "tests-started").length, 2);
  assert.equal(project.status(), "");
});

test("CG-A0 CG-A3 a command that does not exist: a run, or a wave, ends before any agent, and the next one may start", (t) => {
  const project = new Project(t);
  project.write(".runizer/settings.yaml", SETTINGS.replace(/run: .*?, one/, "run: nowhere, one"));
  project.commit();
  const said = /cannot run\n[\s\S]*said:\n {2}.*nowhere/;
  assert.match(project.runizer("start", "--run", "x").stdout, said);
  assert.match(project.wave().stdout, said);
  assert.deepEqual(project.launches(), []);
  assert.match(project.runizer("start", "--run", "x").stdout, said);
});

test("a report that git follows is refused at the start", (t) => {
  const project = new Project(t);
  project.write("junit.xml", "<testsuites/>");
  project.git("add", "-f", "junit.xml");
  project.commit();
  const run = project.runizer("start", "--run", "x");
  assert.equal(run.status, 2);
  assert.match(run.stdout, /git follows junit\.xml/);
});

const twoSuites = (one = "{test}") => `repos:
  main:
    path: .
    test:
      - {run: ${SUITE} --test-reporter-destination=junit.xml test/total.test.js, one: "${SUITE} --test-reporter-destination=junit.xml --test-name-pattern={test} test/total.test.js", report: junit.xml, share: 100}
      - {run: ${SUITE} --test-reporter-destination=out/a.xml more/page.test.js, in: web, one: "${SUITE} --test-reporter-destination=out/a.xml --test-name-pattern=${one} more/page.test.js", report: out/*.xml}
`;
const web = (project: Project, ...one: [string?]) => {
  project.write(".runizer/settings.yaml", twoSuites(...one));
  project.write(
    "web/more/page.test.js",
    'import { test } from "node:test";\ntest("the page opens", () => {});\n',
  );
  project.write("web/out/kept", "");
};

test("CG-A0 two suites: all are run, each tries its own way to run one test, and a name is looked for in each", (t) => {
  const project = new Project(t);
  web(project);
  project.write(".gitignore", "junit.xml\nout/\n");
  project.commit();
  const seen = { ...K, id: "K2", see: { test: "web/more/page.test.js › the page opens" } };
  project.agentsAnswer({ result: needs({ statements: [N, E, K, seen] }) });
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /P1: 3 passed, 0 failed/);
  assert.deepEqual(answers(project), ["K1 not-yet", "K2 already-true"]);
  const tried = project.journal().find((line) => line.kind === "tests-ended" && line["tests"] === "P2");
  assert.deepEqual(tried?.["seen"], ["total of nothing", "the page opens"]);
  assert.match(project.launches()[0]?.brief ?? "", /Another suite\. All: [^\n]*in the folder `web`/);
});

test("CG-A0 one suite of two whose way to run one test is wrong ends the work, with its test", (t) => {
  const project = new Project(t);
  web(project, "nothing{test}");
  project.write(".gitignore", "junit.xml\nout/\n");
  project.commit();
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /test\.one does not show [^\n]*tried with: the page opens/);
  assert.deepEqual(project.launches(), []);
});

test("result files named by a `*` that git does not ignore are refused: they are removed at each pass", (t) => {
  const project = new Project(t);
  web(project);
  project.commit();
  const run = project.runizer("start", "--run", "x");
  assert.equal(run.status, 2);
  assert.match(run.stdout, /git does not ignore out\/\*\.xml[\s\S]*Add web\/out\/\*\.xml to \.gitignore/);
});

const page = (project: Project) => project.read(`${project.runs()[0]}/result.md`);
const activities = (project: Project) =>
  project
    .journal()
    .filter((line) => line.kind === "launch-started")
    .map((line) => `${line["activity"]} ${line["why"]}`);
const untold = (t: TestContext) => {
  const project = new Project(t);
  project.write(".runizer/settings.yaml", "profile: LOW\n");
  project.commit();
  return project;
};

test("CG-A0 S-181 nobody gave the test command: it is found, read, corrected, read again, and the work begins as if it was given @common", (t) => {
  const project = untold(t);
  const [first, second] = [{ ...SEARCHED, one: "npm test {test}" }, SEARCHED];
  const closed = { ...pass, statements: [{ ...refusal.statements[0], status: "closed" }] };
  project.agentsAnswer(
    ...[command({ suites: [first] }), refusal, command({ suites: [second] }), closed, needs()].map((one) => ({
      result: one,
    })),
  );
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /tests {7}not known: looked for first/);
  assert.deepEqual(activities(project).slice(0, 5), [
    ...["test-command first", "review-test-command first", "test-command rework"],
    ...["review-test-command rework", "needs first"],
  ]);
  assert.match(run.stdout, /P1: 2 passed, 0 failed/);
  assert.deepEqual(answers(project), ["K1 not-yet"]);
  const [asked, read, again, , plan] = project.launches().map((one) => one.brief);
  assert.match(asked ?? "", /Before any work/);
  assert.doesNotMatch(asked ?? "", /as the human wrote it/);
  assert.match(read ?? "", /Accepted: test-command[\s\S]*npm test \{test\}/);
  assert.match(again ?? "", /The round before[\s\S]*web is left out/);
  assert.match(plan ?? "", /All: `node --test[\s\S]*known to work/);
});

test("KN-27 KN-01 KN-03 CG-A0 the command found is kept with the work, read and tried by the next one, and replaced when it fails @common", (t) => {
  const project = untold(t);
  const item = "docs/knowledge/operational/test-command.md";
  const left_out = [{ suite: "the browser", why: "none here" }];
  const searching = () => [{ result: command({ left_out }) }, { result: pass }, ...ALL_WELL];
  // Each work starts from `main`, with the item of the one before, and nothing of its change.
  const work = (...told: Parameters<Project["agentsAnswer"]>) => {
    project.agentsAnswer(...told);
    const { stdout } = project.toTheEnd("--run", "x");
    const [first = ""] = project.launches().map((one) => one.brief);
    const branch = project.git("branch", "--show-current");
    const said = page(project);
    project.git("switch", "-q", "main");
    return { stdout, first, branch, said };
  };
  const bring = (from: string) => project.git("checkout", "-q", from, "--", item);

  // Nobody reads again the first lines of a work followed by tools: `status` names them too.
  project.env["RUNIZER_CLI"] = PROGRAM;
  const [find, judge, author, ...after] = searching();
  const looks = ["sh", "-c", 'node "$RUNIZER_CLI" status > .git/status.txt'];
  const one = work(...[find, judge, { ...author, runs: looks }, ...after].filter((one) => one !== undefined));
  assert.match(project.read(".git/status.txt"), /tests found: node --test/);
  assert.ok(one.stdout.indexOf("tests found: node --test") > 0);
  assert.ok(one.stdout.indexOf("tests found: node --test") < one.stdout.indexOf("tests: all"));
  assert.match(one.said, /\*\*Left out:\*\* the browser\. none here/);
  bring(one.branch);
  assert.match(project.read(item), /x-runizer-test:\n {2}- run: node --test[\s\S]*Found in: package\.json/);
  project.write(item, project.read(item).replace("type: Fact", "type: Fact\nx-mine: 1"));
  project.commit();

  const two = work(...ALL_WELL);
  assert.match(two.stdout, /as kept in docs\/knowledge/);
  assert.doesNotMatch(two.first, /Before any work/);
  assert.equal(project.git("diff", "main", two.branch, "--", item), "");

  project.write(item, project.read(item).replace(/run: node/, "run: nowhere; node"));
  project.write(
    item,
    project.read(item).replace(/one: "?node/, (found) => found.replace("node", "nowhere; node")),
  );
  project.write(item, project.read(item).replace("report: junit.xml", "report: gone.xml"));
  project.write(".gitignore", "junit.xml\ngone.xml\n");
  project.commit();
  const three = work(...searching());
  assert.match(three.stdout, /the test command, again:/);
  assert.match(three.first, /its try by the script said/);
  bring(three.branch);
  assert.match(project.read(item), /x-mine: 1[\s\S]*report: junit\.xml/);
});

test("CG-A0 a command kept whose result file git does not ignore is not run: it is looked for", (t) => {
  const project = untold(t);
  const kept = `{run: ${SUITE}, in: ., one: "${SUITE} {test}", report: package.xml}`;
  project.write("docs/knowledge/operational/test-command.md", `---\nx-runizer-test:\n  - ${kept}\n---\n`);
  project.commit();
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /tests {7}not known: looked for first/);
});

const ITEM = "docs/knowledge/operational/test-command.md";
const itemWith = (run: string, report = "junit.xml") =>
  `---\nx-runizer-test:\n  - {run: "${run}", in: ., one: "${SEARCHED.one}", report: ${report}}\n---\n`;
const found = () => [{ result: command() }, { result: pass }, ...ALL_WELL];

test("KN-27 CG-1A an item that git does not follow, forged by an agent perhaps, is not run", (t) => {
  const project = untold(t);
  // Ignored by git: not followed, and not seen as uncommitted either.
  project.write(".gitignore", "junit.xml\ndocs/knowledge/\n");
  project.commit();
  project.write(ITEM, itemWith("touch forged; true"));
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /tests {7}not known: looked for first/);
  assert.equal(project.has("forged"), false);
  // Theirs and not committed: the command found is not written over it.
  project.agentsAnswer(...found());
  assert.match(project.toTheEnd("--run", "x").stdout, /Done\./);
  assert.equal(project.read(ITEM), itemWith("touch forged; true"));
});

test("KN-27 EN-35 killed during the commit, the item written is ours: it goes in the commit", (t) => {
  const project = untold(t);
  const kill = "kill -9 $(sed 's/.*\"pid\":\\([0-9]*\\).*/\\1/' .runizer/local/lock)";
  hook(project, "pre-commit", `test -e .git/once || { touch .git/once; ${kill}; exit 1; }`);
  project.agentsAnswer(...found());
  project.runizer("start", "--run", "x");
  assert.match(project.runizer("start").stdout, /Done\.\nOne commit/);
  assert.match(project.git("show", "--name-only", "--format=", "HEAD"), new RegExp(ITEM));
  assert.equal(project.status(), "");
});

test("KN-27 RN-72 a hook that rewrites the command kept in the item is said", (t) => {
  const project = untold(t);
  hook(project, "pre-commit", `sed -i 's/run: node/run: true; node/' ${ITEM}; git add ${ITEM}`);
  project.agentsAnswer(...found());
  assert.match(project.toTheEnd("--run", "x").stdout, /a hook changed [^\n]*test-command\.md/);
});

test("KN-27 CG-83 a refused commit leaves no item behind, and nothing is paused for it", (t) => {
  const project = untold(t);
  hook(project, "pre-commit", "exit 1");
  project.agentsAnswer(...found());
  const { stdout } = project.toTheEnd("--run", "x");
  assert.match(stdout, /refuses the commit/);
  assert.doesNotMatch(stdout, /set-up files changed/);
  assert.equal(project.has(ITEM), false);
});

test("EN-39 a command kept that rewrites a file of the project is looked for again", (t) => {
  const project = untold(t);
  project.write("src/other.js", "");
  project.write(ITEM, itemWith(`echo x > src/other.js; ${SEARCHED.run}`));
  project.commit();
  project.agentsAnswer(...found());
  assert.match(project.runizer("start", "--run", "x").stdout, /the test command, again:.*src\/other\.js/);
});

test("EN-39 CG-1A a command found that rewrites a file of the project goes back to its author; given again, it is kept", (t) => {
  const project = untold(t);
  project.write("coverage.txt", "");
  project.commit();
  const run = `date > coverage.txt; ${SEARCHED.run}`;
  const given = command({ suites: [{ ...SEARCHED, run }] });
  project.agentsAnswer(...[given, pass, given, pass, needs()].map((one) => ({ result: one })));
  project.toTheEnd("--run", "x");
  assert.match(project.launches()[2]?.brief ?? "", /changes files that git follows: coverage\.txt/);
  assert.equal(project.read("coverage.txt"), "");
  assert.equal(activities(project)[4], "needs first");
  assert.match(page(project), /Changed by the tests or a command, and put back: `coverage\.txt`/);
});

test("CG-1A EN-39 a command goes back with what its try said; then one that rewrites a file is still told so", (t) => {
  const project = untold(t);
  project.write("coverage.txt", "");
  project.commit();
  const given = command({ suites: [{ ...SEARCHED, run: `date > coverage.txt; ${SEARCHED.run}` }] });
  const other = command({
    suites: [{ ...SEARCHED, one: SEARCHED.one.replace("{test}", "nothing{test}") }],
  });
  project.agentsAnswer(
    ...[other, pass, given, pass, command(), pass, needs()].map((one) => ({ result: one })),
  );
  project.runizer("start", "--run", "x");
  const [, , again, read, last] = project.launches().map((one) => one.brief);
  for (const brief of [again, read])
    assert.match(brief ?? "", /its try by the script said[\s\S]*does not show/);
  assert.match(last ?? "", /files that git follows: coverage\.txt/);
  assert.deepEqual(answers(project), ["K1 not-yet"]);
  assert.equal(activities(project)[6], "needs first");
});

test("CG-A0 a way to run one test that says of any name that it passed is refused, whoever wrote it", (t) => {
  const project = new Project(t);
  const lies = `node -e "require('fs').writeFileSync('junit.xml', '<testsuites><testcase name=\\x22' + process.argv[1] + '\\x22/></testsuites>')" {test}`;
  project.write(
    ".runizer/settings.yaml",
    SETTINGS.replace(/one: ".*?", report/, () => `one: ${JSON.stringify(lies)}, report`),
  );
  project.commit();
  assert.match(project.runizer("start", "--run", "x").stdout, /a test that does not exist has passed/);
  assert.deepEqual(project.launches(), []);
});

test("a result file that git does not know nor ignore could be of the human: refused, and still there", (t) => {
  const project = untold(t);
  project.write("notes.xml", "of the human");
  project.agentsAnswer(
    ...[1, 2].map(() => ({ result: command({ suites: [{ ...SEARCHED, report: "notes.xml" }] }) })),
  );
  assert.match(project.runizer("start", "--run", "x").stdout, /git does not ignore notes\.xml/);
  assert.equal(project.read("notes.xml"), "of the human");
});

test("CG-A0 a report that git follows, twice: the work ends there, and says it", (t) => {
  const project = untold(t);
  project.write("given.xml", "<testsuites/>");
  project.commit();
  const given = { result: command({ suites: [{ ...SEARCHED, report: "given.xml" }] }) };
  project.agentsAnswer(given, given);
  assert.match(project.runizer("start", "--run", "x").stdout, /git follows given\.xml/);
  assert.match(page(project), /To give it yourself[\s\S]*repos:/);
  assert.equal(project.launches().length, 2);
  assert.equal(project.status(), "");
});

test("CG-1A a result file that a link leads out of the project is neither written, read nor removed", (t) => {
  const project = new Project(t);
  const other = new Project(t);
  const settings = SETTINGS.replaceAll("junit.xml", "out/junit.xml");
  symlinkSync(other.top, join(project.top, "out"));
  project.write(".gitignore", "out\n");
  project.write(".runizer/settings.yaml", settings);
  project.commit();
  const leaves = () =>
    assert.match(project.runizer("start", "--run", "x").stdout, /leads out of the project/);
  leaves();
  assert.equal(existsSync(join(other.top, "junit.xml")), false);
  other.write("junit.xml", "of somebody else");
  leaves();
  assert.equal(readFileSync(join(other.top, "junit.xml"), "utf8"), "of somebody else");
});

/** One test always red, and one that is red every other time. */
const OLD = `import assert from "node:assert";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { test } from "node:test";

test("an old one", () => assert.equal(1, 2));
test("a moody one", () => {
  const mark = process.env.HOME + "/mood";
  if (existsSync(mark)) return rmSync(mark);
  writeFileSync(mark, "");
  assert.fail("not today");
});
`;
const withOld = (t: TestContext) => {
  const project = new Project(t);
  project.write("test/old.test.js", OLD);
  project.commit();
  return project;
};

test("CG-A7 CG-A8 a project with a red test and an unstable one gets its change, and both are told to all", (t) => {
  const project = withOld(t);
  project.agentsAnswer(...ALL_WELL);
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(
    stdout,
    /P1: 2 passed, 2 failed[^\n]*\n\s+already red \(1\): an old one\n\s+unstable \(1\): a moody one/,
  );
  assert.match(stdout, /Done\.\nOne commit/);
  for (const { brief } of project.launches()) {
    assert.match(brief, /Already red before this work[^\n]*"an old one"/);
    assert.match(brief, /Unstable[^\n]*"a moody one"/);
  }
  assert.match(
    page(project),
    /already red before the work[^#]*- `an old one`[\s\S]*Unstable tests[^#]*- `a moody one`/,
  );
});

test("CG-A8 RN-50 a test that the run breaks is caught beside those already red", (t) => {
  const project = withOld(t);
  const wrong = { ...FILES, "src/total.js": "export const total = () => 0.3;\n" };
  project.agentsAnswer({ result: needs() }, { result: work(), files: wrong });
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /tests are red: total of nothing, total of one price\n/);
  assert.doesNotMatch(stdout, /tests are red:[^\n]*old/);
});

test("CG-A3 CG-A9 FM-55 a work begins from the tests of the last one, and does not answer for what broke between them @common", (t) => {
  const project = withOld(t);
  // What git does not keep, a copy lacks until it is prepared.
  project.write(
    ".runizer/settings.yaml",
    `${project.read(".runizer/settings.yaml")}    prepare: {run: "touch ready.js; echo mine > ${project.top}/meanwhile.txt"}\n`,
  );
  // And this one, nobody prepares: its test is red in a copy, whatever is in it.
  project.write("table.txt", "");
  project.write(
    "test/zone.test.js",
    'import { existsSync } from "node:fs";\nimport { test } from "node:test";\nimport * as all from "../src/total.js";\ntest("zone", () => { if (all.wrong || !existsSync("table.txt")) throw new Error("zone"); });\n',
  );
  project.write(".gitignore", "junit.xml\nready.js\ntable.txt\n");
  project.write("ready.js", "");
  project.write("test/total.test.js", `import "../ready.js";\n${project.read("test/total.test.js")}`);
  project.commit();
  project.agentsAnswer({ result: { ...needs(), outcome: "handed-back", reason: "enough", statements: [] } });
  project.toTheEnd("--run", "a");

  project.write(
    "test/late.test.js",
    'import { test } from "node:test";\ntest("broken since", () => { throw new Error("late"); });\n',
  );
  project.commit();
  const wrong = { ...FILES, "src/total.js": `${FILES["src/total.js"]}export const wrong = 1;\n` };
  project.agentsAnswer(
    { result: needs() },
    { result: work(), files: wrong },
    { result: task(), files: FILES },
    { result: verdict() },
  );
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /known from the last work: 3 passed, 2 failed/);
  const scopes = project.journal().filter((line) => line.kind === "tests-started");
  assert.deepEqual(
    scopes.map((line) => line["scope"]),
    ["sample", "check", "complete", "complete"],
  );
  // Seen green by the last work, and red in the copy that lacks its table: the run answers for it.
  assert.match(stdout, /zone: red now, and counted as broken here[\s\S]*tests are red: zone\n/);
  // What was written while the copy was made was tested by nobody: these are not the files that the next agent finds.
  const lines = project.journal();
  const tested = lines.findIndex((line) => line["before"]);
  const next = lines.slice(tested).find((line) => line.kind === "launch-started");
  assert.notEqual(lines[tested]?.["files"], next?.["restore"]);
  assert.match(stdout, /already red where the work began \(1\): broken since\n[\s\S]*Done\.\nOne commit/);
  assert.match(
    project.read(`${project.runs().at(-1)}/result.md`),
    /from the last work: 3 passed, 2 failed[\s\S]*already red before the work[^#]*- `broken since`/,
  );
  assert.deepEqual(readdirSync(join(project.env["HOME"] ?? "", ".local/state/runizer/copies")), []);
  assert.equal(JSON.parse(project.read(".runizer/local/tests/main.json")).pass.known.red.length, 2);
});

test("CG-A7 a check cannot name an unstable test; it may name one already red, and the page says that it is repaired", (t) => {
  const project = withOld(t);
  const naming = (name: string) =>
    needs({ statements: [N, E, { ...K, see: { test: `test/old.test.js › ${name}` } }] });
  const repaired = { "test/old.test.js": OLD.replace("equal(1, 2)", "equal(2, 2)") };
  project.agentsAnswer(
    { result: naming("a moody one") },
    { result: naming("an old one") },
    { result: work(), files: repaired },
    { result: verdict() },
  );
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(project.launches()[1]?.brief ?? "", /a moody one[^\n]* is red, then green/);
  assert.deepEqual(answers(project), ["K1 not-yet", "K1 yes"]);
  assert.match(stdout, /red before, green now \(1\): an old one/);
  assert.match(page(project), /Red before, and green now: `an old one`/);
});

test("CG-A7 CG-A9 of two suites, only the one with red tests is run twice, and a name red there hides none elsewhere", (t) => {
  const project = new Project(t);
  web(project);
  const counted = (file: string, more = "") =>
    project.write(
      file,
      `import { appendFileSync } from "node:fs";\nappendFileSync(process.env.HOME + "/${file.replaceAll("/", "-")}", "x");\n${project.read(file)}${more}`,
    );
  counted("web/more/page.test.js", 'test("total of nothing", () => { throw new Error("old"); });\n');
  counted("test/total.test.js");
  project.write(".gitignore", "junit.xml\nout/\n");
  project.commit();
  const files = { "src/total.js": "export const total = () => 2;\n" };
  project.agentsAnswer({ result: needs() }, { result: work(), files });
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /P1: 2 passed, 1 failed[^\n]*\n\s+already red \(1\): total of nothing\n/);
  assert.match(stdout, /tests are red: total of nothing\b/);
  // A complete pass before and after, one test to try and one that does not exist; and the second look.
  const ran = (name: string) => readFileSync(join(project.env["HOME"] ?? "", name), "utf8").length;
  assert.deepEqual([ran("test-total.test.js"), ran("web-more-page.test.js")], [4, 5]);
});

test("CG-91 tests without a report in another terminal: the work is paused and names what changed, and no agent is sent; in the first one, it goes on", (t) => {
  const project = new Project(t);
  const settings = project.read(".runizer/settings.yaml");
  // As with another version of a tool: nothing runs.
  project.write(".runizer/settings.yaml", settings.replace("{run: ", '{run: test -z "$TOOL_HOME" && '));
  project.commit();
  const [asked = {}, wrote = {}, read = {}] = ALL_WELL;
  const refused = { words: "", refused: [{ tool_name: "Bash", tool_input: { command: "make" } }] };
  project.agentsAnswer(asked, refused, wrote, read);
  project.runizer("start", "--run", NEED);
  project.env["TOOL_HOME"] = "/private-place";
  const { stdout } = project.runizer("start");
  assert.match(stdout, /To put right: the tests gave no report, and TOOL_HOME changed since the last ones/);
  assert.equal(project.launches().length, 3);
  delete project.env["TOOL_HOME"];
  assert.match(project.runizer("start").stdout, /Done\.\nOne commit/);
  assert.doesNotMatch(project.read(`${project.runs()[0]}/journal.jsonl`), /private-place/);
});
