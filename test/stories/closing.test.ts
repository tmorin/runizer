import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import { page } from "../tools/ends.ts";
import type { Answer } from "../tools/false-claude.ts";
import { Project } from "../tools/project.ts";
import { ASK, K, needs, work } from "../tools/results.ts";
import { END, objective, observed, PASS, ROADMAP, roadmap, run, STOP } from "../tools/wave.ts";

type Seen = Readonly<Record<string, object>>;
/** The answers of the steps, some criteria being seen in another way, and the roadmap being another one. */
const steps = (see: Seen, cut: object = roadmap): Answer[] =>
  ROADMAP.map(({ result }) => {
    if (result === roadmap) return { result: cut };
    if (result !== objective) return { result };
    const statements = objective.statements.map((one) =>
      "id" in one && see[String(one.id)] ? { ...one, see: see[String(one.id)] } : one,
    );
    return { result: { ...objective, statements } };
  });
/** C2, of the last run, is seen by reading. */
const C2_READ = { C2: { read: "src/three.js", why: "no test opens a page" } };
const READ = steps(C2_READ);
const RUNS = [...run("one"), ...run("two"), ...run("three")];

/** The same criteria, all promised by one run: what the closing does is seen in half the time. */
const from = ["C1", "C2", "C4"];
const by_three = { test: "test/three.test.js › the file of three" };
const SHORT = steps(
  { ...C2_READ, C1: by_three, C4: by_three },
  { ...roadmap, statements: [{ ...roadmap.statements[0], from }] },
);
const [, wrote, verified] = run("three");
const asked = {
  result: needs({ statements: [{ ...K, from, see: by_three }], fields: { run_form: "light", files: [] } }),
};
const ONLY = [asked, wrote, verified];
const C2 = (answer: string, place = "src/three.js:1: its name") => observed({ check: "C2", answer, place });
const [F1] = EXAMPLES["review-observation"].statements;
const refuses = (on: string): Answer => ({
  result: { ...EXAMPLES["review-observation"], statements: [{ ...F1, on }] },
});
/** The launches of the closing, after those of the steps and of the runs. */
const closing = (project: Project, runs = 1) => project.launches().slice(7 + 3 * runs);

test("WV-90 CG-CA each criterion is looked at again: by its test, or by an agent that another one reads", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...READ, ...RUNS, C2("yes"), { result: PASS });
  const { stdout } = project.wave();
  assert.match(stdout, /C1: yes, looked for[\s\S]*C4: yes[\s\S]*observation: an agent[\s\S]*C2: yes/);
  assert.match(stdout, /^Closed, objective reached\.$/m);
  assert.equal(project.journal().at(-1)?.["result"], "reached");
  const said = page(project, "wave");
  assert.match(
    said,
    /- C2, \*\*confirmed\*\*(.*\n)* {2}- at the end: judged by an agent \(L17\), and by the one that read it \(L18\), .*three\.js:1/,
  );
  assert.match(said, /- C1, \*\*confirmed\*\*(.*\n)* {2}- at the end: the script saw it pass/);
  assert.match(said, /## To try by hand\n\n- Open the page, and choose Export/);
  const [author, reader] = closing(project, 3).map((one) => one.brief);
  assert.match(author ?? "", /To be answered[^{]*\{"type":"C","id":"C2"[^\n]*\n\n\*\*Answered by the script/);
  // Only the project says what is there.
  assert.doesNotMatch(author ?? "", /The total is rounded|Done before|"id":"r01"/);
  assert.match(reader ?? "", /### Accepted: observation[\s\S]*three\.js:1: its name/);
  assert.equal(project.git("status", "--porcelain"), "");
});

test("WV-90 SC-11 a run is done and its criterion is false: the objective is partly reached", (t) => {
  const project = new Project(t);
  const [asked, wrote, read] = run("three");
  // The last run takes away the test of the first one, and its reader sees nothing.
  const files = { ...wrote.files, "test/one.test.js": null };
  project.agentsAnswer(...READ, ...run("one"), ...run("two"), asked, { ...wrote, files }, read, C2("no"), {
    result: PASS,
  });
  const { stdout } = project.wave();
  assert.match(stdout, /^Closed, objective partly reached: C1 confirmed; not true: C4, C2$/m);
  assert.match(
    page(project, "wave"),
    /- C4, \*\*false\*\*(.*\n)* {2}- at the end: the script did not see it pass/,
  );
});

test("AG-23 a reader never satisfied: what it refuses is not observed, and nothing is asked", (t) => {
  const project = new Project(t);
  const round = [C2("yes"), refuses("C2")];
  project.agentsAnswer(...SHORT, ...ONLY, ...round, ...round, ...round);
  const { stdout } = project.wave();
  assert.match(stdout, /^Closed, objective partly reached: C[^;]* confirmed; not observed: C2$/m);
  assert.equal(closing(project).length, 6);
  assert.doesNotMatch(closing(project)[0]?.brief ?? "", /"today"/);
  assert.match(closing(project)[0]?.brief ?? "", /choices they come from:[\s\S]*"id":"D1"/);
  assert.match(page(project, "wave"), /by the readers\n\n(.*\n)* {2}- F1, serious: The button is hidden/);
  assert.match(closing(project)[2]?.brief ?? "", /What was found[\s\S]*The button is hidden/);
  assert.match(
    page(project, "wave"),
    /- C2, \*\*not observed\*\*(.*\n)* {2}- at the end: not looked at: its reader refuses the answer: The button is hidden/,
  );
  // What to try is refused: the criteria are not concerned.
  const other = new Project(t);
  const tried = [C2("yes"), refuses("to_try")];
  other.agentsAnswer(...SHORT, ...ONLY, ...tried, ...tried, ...tried);
  assert.match(other.wave().stdout, /^Closed, objective reached\.$/m);
});

test("CG-15 an answer is given for each criterion by reading, with a file that is there", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...SHORT, ...ONLY, C2("yes", "src/nowhere.js:3: there"), observed(), ...END);
  const { stdout } = project.wave();
  const errors = project.journal().flatMap((one) => (one.kind === "judged" ? [String(one["errors"])] : []));
  assert.match(errors.join("\n"), /C2: place: starts with a file of the project; found: src\/nowhere\.js/);
  assert.match(errors.join("\n"), /C2 must be answered, once/);
  assert.match(
    stdout,
    /partly reached: C[^;]* confirmed; observation, asked twice, gave a wrong result.*; not observed: C2/,
  );
});

test("WV-91 nothing blocks a closing: what stops there leaves the criteria not observed", (t) => {
  const cases: [string, Answer, RegExp][] = [
    [
      "the harness goes away",
      { status: 429 },
      /partly reached: C[^;]* confirmed; the harness is unavailable; not observed: C2/,
    ],
    [
      "handed back",
      { result: { ...EXAMPLES.observation, outcome: "handed-back", reason: "no eyes", fields: {} } },
      /partly reached: C[^;]* confirmed; observation: handed back: no eyes; not observed: C2/,
    ],
    [
      "the project goes elsewhere",
      { ...C2("yes"), runs: ["git", "switch", "-qc", "elsewhere"] },
      /partly reached: C[^;]* confirmed; observation: the project is now on elsewhere.*; not observed: C2/,
    ],
  ];
  for (const [what, answer, expected] of cases) {
    const project = new Project(t);
    project.agentsAnswer(...SHORT, ...ONLY, answer);
    const { stdout } = project.wave();
    assert.match(stdout, expected, what);
    assert.equal(closing(project).length, 1, what);
    const last = project.git("log", "-1", "--format=%s");
    assert.equal(last.startsWith("closing of"), !what.startsWith("the project"), what);
  }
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
    const { stdout } = project.wave();
    assert.match(stdout, expected, what);
    assert.equal(closing(project).length, 0, what);
    assert.equal(project.held() === null, what === "elsewhere", what);
    assert.equal(/^ {4}rm \.runizer\/local\/lock$/m.test(stdout), what === "set-up", what);
  }
});

test("CG-24 WV-91 the last reader of a wave changes a set-up file: it is named, and the folder waits for the human", (t) => {
  const files = { ".claude/settings.json": "{}" };
  const ends: Answer[][] = [
    [{ result: PASS, files }],
    [{ status: 429, files }],
    [
      { words: "x", files },
      { words: "x", files },
    ],
  ];
  for (const answers of ends) {
    const project = new Project(t);
    project.agentsAnswer(...SHORT, ...ONLY, C2("yes"), ...answers);
    const { stdout } = project.wave();
    assert.match(stdout, /set-up files changed since the start: \.claude\/settings\.json.*not observed: C2/);
    assert.notEqual(project.held(), null);
    assert.doesNotMatch(project.git("ls-tree", "-r", "--name-only", "HEAD"), /\.claude/);
  }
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

test("WV-90 no run is done: no agent looks at a project that has not changed", (t) => {
  const project = new Project(t);
  const [asked] = run("one");
  const no = { result: { ...work(), outcome: "handed-back", reason: "it cannot be made" } };
  project.agentsAnswer(...READ, asked, no, { result: ASK }, STOP);
  const { stdout } = project.toTheEnd();
  assert.match(stdout, /objective not reached: r01 was given up.*; not true: C1, C4; not observed: C2$/m);
  assert.equal(project.launches().length, 10);
});

/** Every link of every page of the wave, from the folder of its page. */
const brokenLinks = (project: Project): string[] => {
  const folder = join(project.top, project.runs()[0] ?? "");
  const pages = readdirSync(folder, { recursive: true, encoding: "utf8" }).filter((one) =>
    one.endsWith(".md"),
  );
  assert.ok(pages.length > 1);
  return pages.flatMap((one) =>
    [...readFileSync(join(folder, one), "utf8").matchAll(/\]\(([^)]+)\)/g)]
      .map((link) => join(folder, dirname(one), link[1] ?? ""))
      .filter((path) => !existsSync(path)),
  );
};

test("CG-CA CG-C3 WV-97 the page leads from each criterion to its runs and its proof, or says which is missing", (t) => {
  const project = new Project(t);
  const [asked, wrote] = run("two");
  const no = { ...wrote, result: { ...work(), outcome: "handed-back", reason: "it cannot be made" } };
  const [last, wrote_last, read] = run("three");
  const D3 = { type: "D", id: "D3", text: "Once", from: ["C2"], principle: 5, set_aside: [] };
  const free = { ...roadmap, statements: roadmap.statements.map((one) => ({ ...one, after: [] })) };
  project.agentsAnswer(
    ...[...steps(C2_READ, free), ...run("one"), asked, no, { result: ASK }, last],
    ...[{ ...wrote_last, result: { ...work(), statements: [D3] } }, read, C2("yes"), { result: PASS }],
  );
  project.toTheEnd();
  const said = page(project, "wave");
  const about = (id: string) => said.split(new RegExp(`^- ${id}, `, "m"))[1]?.split("\n- ")[0] ?? "";
  assert.match(
    about("C4"),
    /^\*\*confirmed\*\*[\s\S]*by \[r01\]\(runs\/r01\/result\.md\), done: K1 yes\n[\s\S]*the script saw it pass/,
  );
  assert.match(
    about("C1"),
    /^\*\*not reached\*\*[\s\S]*by \[r02\][^\n]*, given up: K1 not yet\n[\s\S]*did not see it pass/,
  );
  assert.match(about("C2"), /^\*\*confirmed\*\*[\s\S]*judged by an agent \(L17\), .* \(L18\)/);
  assert.doesNotMatch(said, /Not proven by a test/);
  assert.match(
    said,
    /not confirmed\n\n( *- .*\n)+- \[r03\]\(runs\/r03\/result\.md\): 1 in \[design\]\(runs\/r03\/design\.md\)/,
  );
  assert.match(said, /^- \[r03\]\(.*\): .* tokens read/m);
  assert.doesNotMatch(said, /\| L(8|15) \|/);
  assert.deepEqual(brokenLinks(project), []);
  // The page of a run begins with what it promised.
  assert.match(
    project.read(`${project.runs()[0]}/runs/r01/result.md`),
    /proof\n\n- \*\*C4\. .*\n {2}- K1\. /,
  );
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
