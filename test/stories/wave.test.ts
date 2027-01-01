import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import { Project } from "../tools/project.ts";
import { ASK, askAt, STEPS_OF_WAVE } from "../tools/results.ts";

const { findings, cause, objective, solution, roadmap } = STEPS_OF_WAVE;
/** A criterion that a rework will take out: nothing else cites it. */
const C9 = { ...objective.statements[0], id: "C9" };
const larger = { ...objective, statements: [C9, ...objective.statements] };
const PASS = { ...EXAMPLES["review-analysis"], outcome: "pass", statements: [] };
/** The first run stops at once: what the runs do is in runs.test.ts. */
const STOP = { result: { ...findings, outcome: "handed-back", reason: "enough", statements: [] } };
const all = [findings, cause, objective, solution, PASS, roadmap, PASS].map((result) => ({ result }));
const [F1] = EXAMPLES["review-analysis"].statements;
const rework = (...statements: object[]) => ({
  result: { ...EXAMPLES["review-analysis"], statements: statements.map((one) => ({ ...F1, ...one })) },
});
const activities = (project: Project) =>
  project
    .journal()
    .flatMap((one) => (one.kind === "launch-started" ? [`${one["activity"]} ${one["attempt"]}`] : []));
const COMMIT = ["git", "commit", "--allow-empty", "-qm", "mine"];
const moves = (project: Project) =>
  project
    .journal()
    .filter((one) => one.kind === "state")
    .map(({ to, step, why }) => [to, step, why].filter(Boolean).join(" "));

test("WV-02 WV-20 CG-02 CG-B7 a need goes through the five steps and their two readers, and its page shows three runs @common", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  project.agentsAnswer(...all, STOP, { result: ASK });
  const before = [project.git("rev-parse", "HEAD"), project.status(), project.git("branch")];
  const wave = project.toTheEnd();
  assert.match(wave.stdout, /^Wave \d{8}-let-users-export/);
  assert.match(wave.stdout, /commits +one for each run, then one for the closing; nothing is pushed/);
  assert.match(wave.stdout, /profile LOW: the model sonnet, with a high effort/);
  assert.deepEqual(project.launches()[0]?.args.slice(-4), ["--model", "sonnet", "--effort", "high"]);
  assert.match(wave.stdout, /step 5, roadmap/);
  assert.match(
    wave.stdout,
    /not reached: r01 was given up: needs: .*enough.*; r02 was not started: it needs r01; r03 .*\nRunizer committed nothing/,
  );
  assert.deepEqual(moves(project), [
    ...["analysing 1 launch-accepted", "analysing 2 result-accepted", "analysing 3 result-accepted"],
    ...[
      "analysing 4 result-accepted",
      "analysing 5 result-accepted",
      "supervising result-accepted",
      "running its-turn",
      ...["running handed-back", "given-up handed-back"],
      "closing runs-over",
      "closed closed",
    ],
  ]);
  const briefs = project.launches().map((one) => one.brief);
  assert.match(briefs.pop() ?? "", /^### Where it is stuck$/m);
  assert.match(briefs.pop() ?? "", /^### This run$/m);
  assert.equal(briefs.length, 7);
  // Each step receives those before it, whole, and no other.
  for (const [index, brief] of briefs.entries())
    assert.deepEqual(
      [...brief.matchAll(/^### Accepted: (\w+)$/gm)].map((one) => one[1]),
      ["findings", "cause", "objective", "solution", "roadmap"].slice(0, [0, 1, 2, 3, 4, 4, 5][index]),
    );
  assert.match(briefs[5] ?? "", /^- \{"type":"C","id":"C2".*keyboard/m);
  assert.match(briefs[5] ?? "", /^- `chosen`: "O2"$/m);
  const folder = project.runs()[0];
  const page = project.read(`${folder}/wave.md`);
  assert.match(
    page,
    /- r01\. .*\n {2}- Given up: .*enough.*\n {2}- for C4\n {2}- light\n(.*\n)*- r02\. (.*\n)*- r03\. The file opens in a table\n(.*\n)* {2}- after r02: its file\n/,
  );
  assert.deepEqual(
    // The time of one pass is said only if a test took a millisecond.
    [...page.matchAll(/^## (.+)$/gm)].map((one) => one[1]).filter((one) => one !== "Time of the tests"),
    [
      ...["What was asked", "What must be true at the end"],
      ...["Why it was so when the work began", "The way chosen", "The runs, in order"],
      "Around the change, asked by nobody",
      "Refused on the way, and noted by the readers",
      "Links that are missing between all this, seen by the script",
      ...[
        "Chosen without you, not confirmed",
        "Left out of the need, and why",
        "Met on the way, not done when it was said",
      ],
      "Not seen when the work began, and why",
      "Facts",
      ...["Time and tokens", "To keep the work, or to drop it"],
    ],
  );
  assert.match(
    page,
    /^- C1, \*\*not reached\*\*\. .*\n {2}- asked by: N1 “let users export their invoices”.*\n {2}- to be seen by .*\n {2}- before: ./m,
  );
  assert.match(page, /^\*\*Left out of the need:\*\* X1, The PDF\.$/m);
  assert.match(page, /^- \*\*E1\.\*\* .*\n {2}- ./m);
  assert.match(page, /^- C2, .*\n {2}- not asked straight, but through D1: N1 “let users export/m);
  assert.match(page, /^- O1, set aside\. .*\n(.*\n)*- O2, \*\*chosen\*\*\. ./m);
  assert.match(page, /^- X1\. another need, put aside$/m);
  assert.match(page, /^\*\*Closed, objective not reached:\*\* r01 was given up/m);
  assert.match(
    page,
    /tokens read, [\d,]+ written\. Stopped once before the end, then gone on\. Cost: [\d.]+ \$\.$/m,
  );
  assert.deepEqual([project.git("rev-parse", "HEAD"), project.status(), project.git("branch")], before);
  assert.equal(project.held(), null);
});

test("CG-85 what a step leaves is said: its own commit, and files that git ignores", (t) => {
  const project = new Project(t);
  project.agentsAnswer(
    { result: findings, files: { "junit.xml.d/a": "", "src/total.js": "broken" } },
    { runs: COMMIT, files: { "src/x.js": "x" } },
  );
  project.write(".gitignore", "junit.xml\njunit.xml.d\n");
  project.commit();
  const at = project.git("rev-parse", "HEAD");
  assert.match(
    project.wave().stdout,
    /To put right: the project is now on main at \w+, and this work on main at \w+: .*git reset --soft/,
  );
  project.git("reset", "-q", "--soft", at);
  project.agentsAnswer({ result: { ...findings, outcome: "handed-back", reason: "no" } });
  const stdout = project.runizer("start").stdout + project.answer().stdout;
  const page = project.read(`${project.runs()[0]}/wave.md`);
  assert.notEqual(project.read("src/total.js"), "broken");
  assert.match(page, /L1: 1 files that git ignores were written.*junit\.xml\.d\/a/);
  assert.match(page, /L1: `src\/total\.js`; a copy is in/);
  assert.match(page, /- L2: `src\/x\.js`; a copy is in/);
  assert.doesNotMatch(page, /local\/lock/);
  for (const text of [page, stdout]) {
    assert.doesNotMatch(text, /[Nn]othing is changed|changed nothing/);
  }
});

test("CG-06 CG-85 a wave that closed leaves the folder free, and the next start removes its raw outputs", (t) => {
  const project = new Project(t);
  const met = { ...findings, outcome: "handed-back", reason: "already met", statements: [] };
  project.agentsAnswer({ result: met }, { result: askAt("findings") });
  assert.match(project.toTheEnd().stdout, /objective not reached: findings: handed back: already met/);
  assert.equal(project.launches().length, 2);
  const raw = `${project.local()}/raw`;
  assert.ok(existsSync(join(project.top, raw)));
  assert.match(project.runizer("start", "--run", "x").stdout, /^Run /);
  // Nothing of it is read any more, and it would pile up.
  assert.ok(!existsSync(join(project.top, raw)));
});

test("CG-42 CG-43 CG-45 CG-47 a serious finding on the objective: it is done again with what follows, and read again", (t) => {
  const project = new Project(t);
  const LEFT = '- {"severity":"noted","on":"N1","text":"A word is missing"}';
  const noted = { id: "F2", severity: "noted", text: "A word is missing", on: "N1" };
  project.agentsAnswer(
    ...all.slice(0, 2),
    ...[{ result: larger }, { result: solution }, rework({ id: "F3", on: "O1" }, { on: "C9" }, noted)],
    ...all.slice(2, 4),
    {
      result: {
        ...PASS,
        statements: [
          { ...F1, status: "closed" },
          { ...F1, id: "F3", status: "closed" },
          { ...F1, ...noted },
        ],
      },
    },
    ...[{ result: roadmap }, rework({ on: "r01" }), { result: roadmap }],
    { result: { ...PASS, statements: [{ ...F1, on: "r01", status: "closed" }] } },
    ...[STOP, { result: ASK }],
  );
  const { stdout } = project.wave();
  assert.match(stdout, /step 6, the runs/);
  assert.deepEqual(activities(project), [
    ...["findings 1", "cause 1", "objective 1", "solution 1", "review-analysis 1"],
    ...["objective 2", "solution 2", "review-analysis 2", "roadmap 1", "review-roadmap 1"],
    ...["roadmap 2", "review-roadmap 2", "needs 1", "diagnosis 1"],
  ]);
  assert.ok(moves(project).includes("analysing 3 rework"));
  assert.match(stdout, /step 3, objective, again: refused by its reader/);
  const [author = "", , reader = ""] = project
    .launches()
    .slice(5)
    .map((one) => one.brief);
  assert.match(author, /### Accepted: cause/);
  assert.doesNotMatch(author, /### Accepted: (objective|solution)/);
  assert.match(
    author,
    /What was found:\*\*\n\n- [^\n]*"id":"F3"[^\n]*\n- [^\n]*"id":"F1"[^\n]*\n- [^\n]*"id":"F2"[\s\S]*Your result:[\s\S]*"id":"C9"/,
  );
  assert.match(author, /given in the rounds before[^\n]*:\*\* D2, O1, O2/);
  assert.match(
    reader,
    /Found before:\*\*\n\n- [^\n]*"id":"F3"[\s\S]*taken out,\*\* statements then fields: C9$/m,
  );
  // What the reader left open goes on, without its name, at each round of the roadmap; nothing that is closed.
  const left = project
    .launches()
    .map((one) => one.brief.split("### Left open by the reader of the analysis")[1]);
  assert.deepEqual(
    left.map((one) => one?.match(/^- .*$/gm)?.[0]),
    [...Array(8).fill(undefined), ...Array(4).fill(LEFT), undefined, undefined],
  );
  assert.equal(left[8]?.match(/^- /gm)?.length, 1);
  const page = project.read(`${project.runs()[0]}/wave.md`);
  assert.match(page, /noted by the readers\n\n(.*\n)* {2}- F\d+, noted: A word is missing/);
});

test("WV-21 CG-A3 CG-C1 CG-C3 the script refuses what it sees before a reader is paid, and shows the rest to the reader", (t) => {
  const project = new Project(t);
  const [asked, ...others] = findings.statements;
  project.write(".runizer/local/notes.txt", "mine");
  const itself = { ...others[1], sources: [{ resource: "repo:./.runizer/local/notes.txt", quote: "mine" }] };
  const invented = { ...asked, sources: [{ resource: "human", quote: "let users import" }] };
  // Seen by a test that passes already.
  const already = { ...objective.statements.at(-1), see: { test: "test/total.test.js › total of nothing" } };
  const kept = { ...objective, statements: [...objective.statements.slice(0, -1), already] };
  project.agentsAnswer(
    { result: { ...findings, statements: [invented, others[0], itself, others[2]] } },
    ...[...all.slice(0, 2), { result: kept }, ...all.slice(3)],
  );
  assert.match(project.wave().stdout, /step 6, the runs/);
  const briefs = project.launches().map((one) => one.brief);
  assert.match(briefs[1] ?? "", /N1: sources: these words are not in the need: let users import/);
  assert.match(briefs[1] ?? "", /E1: sources: \.\/\.runizer\/local\/notes\.txt is not a text of the project/);
  assert.deepEqual(activities(project).slice(0, 3), ["findings 1", "findings 1", "cause 1"]);
  assert.doesNotMatch(briefs[7] ?? "for you to judge", /for you to judge/);
  assert.match(briefs[5] ?? "", /for you to judge\n\n- E1 is used by nothing/);
  assert.match(briefs[5] ?? "", /- C\d: its test already passes today/);
});

test("CG-50 CG-56 CG-61 what a step asks of the human is a question on the page of the wave, with its options", (t) => {
  const project = new Project(t);
  const met = { ...cause, outcome: "handed-back", reason: "no cause can be shown", statements: [] };
  project.agentsAnswer({ result: findings }, { result: met }, { result: askAt("findings") });
  const { stdout } = project.wave();
  assert.match(
    stdout,
    /waits for an answer, at the step 2, cause\.\n\nq-1: How many decimals\?\nWhy: cause: handed back: no cause/,
  );
  assert.match(
    project.answer("give-up", "too late").stdout,
    /not reached: cause: handed back.*q-1: too late/,
  );
  assert.match(project.launches()[2]?.brief ?? "", /^### Accepted: findings$/m);
  const page = project.read(`${project.runs()[0]}/wave.md`);
  assert.match(
    page,
    /- \*\*cause, L3: ask\.\*\*[\s\S]*q-1, asked to the human: [\s\S]*advised: .*\n.*answered: give-up\*\*, passed on by an assistant/,
  );
});
