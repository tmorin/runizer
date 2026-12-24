import assert from "node:assert/strict";
import { test } from "node:test";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import { Project } from "../tools/project.ts";

const [r01, r02] = EXAMPLES.roadmap.statements;
const r03 = {
  ...r02,
  id: "r03",
  text: "The file opens in a table",
  after: [{ run: "r02", why: "its file" }],
};
const roadmap = { ...EXAMPLES.roadmap, statements: [r01, r02, r03] };
const { findings, cause, objective, solution } = EXAMPLES;
const all = [findings, cause, objective, solution, roadmap].map((result) => ({ result }));
const COMMIT = ["git", "commit", "--allow-empty", "-qm", "mine"];
const moves = (project: Project) =>
  project
    .journal()
    .filter((one) => one.kind === "state")
    .map(({ to, step, why }) => [to, step, why].filter(Boolean).join(" "));

test("WV-02 WV-20 CG-02 CG-B7 a need goes through the five steps, and its page shows three runs", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  project.agentsAnswer(...all);
  const before = [
    project.git("rev-parse", "HEAD"),
    project.git("status", "--porcelain"),
    project.git("branch"),
  ];
  const wave = project.wave("let users export their invoices");
  assert.match(wave.stdout, /^Wave \d{8}-let-users-export/);
  assert.match(wave.stdout, /commits +none, and no branch/);
  assert.match(wave.stdout, /step 5, roadmap/);
  assert.match(wave.stdout, /Closed, objective not reached: the roadmap is ready/);
  assert.deepEqual(moves(project), [
    ...["analysing 1 launch-accepted", "analysing 2 result-accepted", "analysing 3 result-accepted"],
    ...[
      "analysing 4 result-accepted",
      "analysing 5 result-accepted",
      "closing not-delivered",
      "closed closed",
    ],
  ]);
  const briefs = project.launches().map((one) => one.brief);
  assert.equal(briefs.length, 5);
  // Each step receives those before it, whole, and no other.
  for (const [index, brief] of briefs.entries())
    assert.deepEqual(
      [...brief.matchAll(/^### Accepted: (\w+)$/gm)].map((one) => one[1]),
      ["findings", "cause", "objective", "solution"].slice(0, index),
    );
  assert.match(briefs[4] ?? "", /^- \{"type":"C","id":"C2".*keyboard/m);
  assert.match(briefs[4] ?? "", /^- `chosen`: "O2"$/m);
  const folder = project.runs()[0];
  const page = project.read(`${folder}/wave.md`);
  assert.match(
    page,
    /- r01\. .*\n.*\n- r02\. .*\n.*\n- r03\. The file opens in a table\n.*after r02, its file/,
  );
  assert.deepEqual(
    [project.git("rev-parse", "HEAD"), project.git("status", "--porcelain"), project.git("branch")],
    before,
  );
  const measures = project.read(`.runizer/local/metrics/${folder?.split("/").at(-1)}.jsonl`);
  assert.match(measures, /"activity":"roadmap"/);
  assert.doesNotMatch(measures, /"run":|"run_form":/);
});

test("CG-85 what a step leaves is said: its own commit, and files that git ignores", (t) => {
  const project = new Project(t);
  project.agentsAnswer(
    { result: findings, files: { "junit.xml.d/a": "", "src/total.js": "broken" } },
    { runs: COMMIT, files: { "src/x.js": "x" } },
  );
  project.write(".gitignore", "junit.xml\njunit.xml.d\n");
  project.commit();
  const { stdout } = project.wave("x");
  const page = project.read(`${project.runs()[0]}/wave.md`);
  assert.match(page, /L1: 1 files that git ignores were written.*junit\.xml\.d\/a/);
  assert.match(page, /L1: `src\/total\.js`; a copy is in/);
  assert.match(page, /Left by an agent\n\n- L2: `src\/x\.js`/);
  for (const text of [page, stdout]) {
    assert.match(text, /the project is now on main at/);
    assert.doesNotMatch(text, /[Nn]othing is changed|changed nothing/);
  }
});

test("CG-06 a wave that closed leaves the folder free", (t) => {
  const project = new Project(t);
  project.agentsAnswer({
    result: { ...findings, outcome: "handed-back", reason: "already met", statements: [] },
  });
  assert.match(project.wave("x").stdout, /objective not reached: findings: handed back: already met/);
  assert.equal(project.launches().length, 1);
  assert.match(project.runizer("start", "--run", "x").stdout, /^Run /);
});

test("CG-14 CG-15 a step asked twice closes the wave, and what it wrote is put back", (t) => {
  const project = new Project(t);
  const badly = { result: { ...cause, statements: [], outcome: "ok" }, files: { "src/total.js": "broken" } };
  project.agentsAnswer({ result: findings }, badly, badly);
  assert.match(project.wave("x").stdout, /not reached: cause, asked twice, gave a wrong result: outcome/);
  assert.equal(project.git("status", "--porcelain"), "");
  assert.deepEqual(moves(project).slice(-2), ["closing malformed", "closed closed"]);
});

test("CG-27 a human gets no roadmap that nobody read: a wave is not delivered yet", (t) => {
  const project = new Project(t);
  const refused = project.runizer("start", "x");
  assert.equal(refused.status, 2);
  assert.deepEqual(project.runs(), []);
});
