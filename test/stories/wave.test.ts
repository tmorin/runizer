import assert from "node:assert/strict";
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
    [...page.matchAll(/^## (.+)$/gm)].map((one) => one[1]),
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
      "Time and tokens",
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
  assert.match(page, /tokens read, [\d,]+ written\. Stopped once before the end, then gone on\.$/m);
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
  assert.match(page, /L1: 1 files that git ignores were written.*junit\.xml\.d\/a/);
  assert.match(page, /L1: `src\/total\.js`; a copy is in/);
  assert.match(page, /- L2: `src\/x\.js`; a copy is in/);
  assert.doesNotMatch(page, /local\/lock/);
  for (const text of [page, stdout]) {
    assert.doesNotMatch(text, /[Nn]othing is changed|changed nothing/);
  }
});

test("CG-A3 a criterion whose test already passes is on the page, and its reader is told", (t) => {
  const project = new Project(t);
  const already = { ...C9, see: { test: "test/total.test.js › total of nothing" } };
  const kept = { ...objective, statements: [already, ...objective.statements] };
  // The one that stays, C4, is seen by a test that passes already.
  const last = objective.statements.map((one) =>
    "id" in one && one.id === "C4" ? { ...already, id: "C4" } : one,
  );
  project.agentsAnswer(
    ...all.slice(0, 2),
    ...[{ result: kept }, { result: solution }, rework({ on: "objective" })],
    ...[{ result: { ...objective, statements: last } }, { result: solution }],
    { result: { ...PASS, statements: [{ ...F1, on: "objective", status: "closed" }] } },
    { result: { ...objective, outcome: "handed-back", reason: "enough", statements: [] } },
  );
  const { stdout } = project.toTheEnd();
  assert.match(stdout, /P1: 2 passed, 0 failed[\s\S]*C9: already true[\s\S]*C1: not yet/);
  const [, , , , first = "", , , second = ""] = project.launches().map((one) => one.brief);
  assert.match(first, /for you to judge\n\n[^#]*- C9: its test already passes today/);
  assert.doesNotMatch(first, /C1: its test/);
  assert.match(second, /- C4: its test already passes today/);
  assert.doesNotMatch(second, /C9: its test/);
  // Of what the rework took out, nothing is left; what stays is looked for again.
  const checked = project.journal().flatMap((one) => (one.kind === "checked" ? [one["check"]] : []));
  assert.deepEqual(checked, ["C9", "C1", "C4", "C1", "C4"]);
  const page = project.read(`${project.runs()[0]}/wave.md`);
  assert.match(
    page,
    /^- C1, .*\n.*\n.*\n {2}- before: .*; not yet, the script saw no test of this name pass$/m,
  );
  assert.match(page, /^- C4, .*\n.*\n.*\n {2}- before: .*; \*\*already true\*\*, the script saw this/m);
});

test("CG-06 a wave that closed leaves the folder free", (t) => {
  const project = new Project(t);
  const met = { ...findings, outcome: "handed-back", reason: "already met", statements: [] };
  project.agentsAnswer({ result: met }, { result: askAt("findings") });
  assert.match(project.toTheEnd().stdout, /objective not reached: findings: handed back: already met/);
  assert.equal(project.launches().length, 2);
  assert.match(project.runizer("start", "--run", "x").stdout, /^Run /);
});

test("CG-14 CG-15 a step asked twice stops the wave, and what it wrote is put back", (t) => {
  const project = new Project(t);
  const badly = { result: { ...cause, statements: [], outcome: "ok" }, files: { "src/total.js": "broken" } };
  project.agentsAnswer({ result: findings }, badly, badly);
  assert.match(project.toTheEnd().stdout, /not reached: cause, asked twice, gave a wrong result: outcome/);
  assert.equal(project.status(), "");
  assert.deepEqual(moves(project).slice(-2), ["closing malformed", "closed closed"]);
  assert.match(
    project.read(`${project.runs()[0]}/wave.md`),
    /^## What was understood of the need\n\n- N1\. /m,
  );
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

test("CG-40 S-166 the maximum: read three times and still refused, the wave closes and says why", (t) => {
  const project = new Project(t);
  project.agentsAnswer(
    ...all.slice(0, 6),
    rework({}, { id: "F2" }),
    ...[{ result: roadmap }, rework({}, { id: "F2" })],
    ...[{ result: roadmap }, rework({}, { id: "F2", status: "closed" })],
  );
  const { stdout } = project.toTheEnd();
  assert.match(stdout, /not reached: read 3 times, and still refused: F1: Nothing says/);
  // Said once, on the last line as on the page.
  const last = stdout.split("not reached:")[1] ?? "";
  assert.equal(last.match(/read 3 times/g)?.length, 1);
  assert.deepEqual(activities(project).slice(5), [
    "roadmap 1",
    "review-roadmap 1",
    "roadmap 2",
    "review-roadmap 2",
    "roadmap 3",
    "review-roadmap 3",
    // It gave nothing, twice: what stopped the work is what is said.
    ...["diagnosis 1", "diagnosis 1"],
  ]);
  assert.match(
    project.read(`${project.runs()[0]}/wave.md`),
    /- r03\. .*[\s\S]*- F\d+, serious: Nothing says/,
  );
  const [author = "", reader = ""] = project
    .launches()
    .map((one) => one.brief)
    .slice(7);
  assert.match(author, /What was found:\*\*\n\n- [^\n]*"id":"F1"/);
  assert.match(reader, /Found before:\*\*\n\n- [^\n]*"id":"F1"[^\n]*\n- [^\n]*"id":"F2"/);
});

test("CG-13 CG-42 a reader that does not say what to do again, or makes light of a finding, is asked once more", (t) => {
  const project = new Project(t);
  const closed = ["F1", "F2"].map((id) => ({ ...F1, id, status: "closed" }));
  project.agentsAnswer(
    ...all.slice(0, 4),
    ...[
      rework({ on: "roadmap" }),
      rework({ on: "solution" }, { id: "F2", severity: "noted" }),
      { result: solution },
    ],
    ...[
      { result: { ...PASS, statements: [{ ...F1, severity: "noted" }] } },
      { result: { ...PASS, statements: closed } },
    ],
    ...all.slice(5),
  );
  assert.match(project.wave().stdout, /step 6, the runs/);
  const briefs = project.launches().map((one) => one.brief);
  assert.match(briefs[5] ?? "", /F1: on: roadmap; the name of a statement read, or one of: findings, cause/);
  assert.match(briefs[8] ?? "", /F1: severity: it was serious[\s\S]*F2: a finding of the reading before/);
  assert.deepEqual(activities(project).slice(4, 9), [
    ...["review-analysis 1", "review-analysis 1", "solution 2", "review-analysis 2", "review-analysis 2"],
  ]);
});

test("CG-40 CG-42 still refused on a statement that the rework took out: the wave closes and says why", (t) => {
  const project = new Project(t);
  const refused = rework({ on: "C9" });
  const first = [...all.slice(0, 2), { result: larger }, { result: solution }];
  // Two rounds later, nobody holds C9 any more: the reader names the step, as it is told to.
  const last = [refused, rework({ on: "objective" })];
  project.agentsAnswer(...first, refused, ...all.slice(2, 4), refused, ...all.slice(2, 4), ...last);
  assert.match(project.toTheEnd().stdout, /not reached: read 3 times, and still refused: F1/);
  const [told = "", again = ""] = project
    .launches()
    .slice(-4, -2)
    .map((one) => one.brief);
  assert.match(told, /if the statement it is on was taken out, `on` names its step or its phase/);
  assert.match(again, /F1: on: C9; the name of a statement read, or one of: findings, cause/);
});

test("WV-21 CG-C1 CG-C3 the script refuses what it sees before a reader is paid, and shows the rest to the reader", (t) => {
  const project = new Project(t);
  const [asked, ...others] = findings.statements;
  project.write(".runizer/local/notes.txt", "mine");
  const itself = { ...others[1], sources: [{ resource: "repo:./.runizer/local/notes.txt", quote: "mine" }] };
  const invented = { ...asked, sources: [{ resource: "human", quote: "let users import" }] };
  project.agentsAnswer(
    { result: { ...findings, statements: [invented, others[0], itself, others[2]] } },
    ...all,
  );
  assert.match(project.wave().stdout, /step 6, the runs/);
  const briefs = project.launches().map((one) => one.brief);
  assert.match(briefs[1] ?? "", /N1: sources: these words are not in the need: let users import/);
  assert.match(briefs[1] ?? "", /E1: sources: \.\/\.runizer\/local\/notes\.txt is not a text of the project/);
  assert.deepEqual(activities(project).slice(0, 3), ["findings 1", "findings 1", "cause 1"]);
  assert.doesNotMatch(briefs[7] ?? "for you to judge", /for you to judge/);
  assert.match(briefs[5] ?? "", /for you to judge\n\n- E1 is used by nothing/);
});

test("CG-08 CG-30 CG-40 in HIGH: the larger model; three rounds, and a name taken out is never given again", (t) => {
  const project = new Project(t);
  const settings = project.read(".runizer/settings.yaml");
  project.write(".runizer/settings.yaml", `profile: HIGH\n${settings}`);
  project.commit();
  const refused = rework({ on: "C9" });
  const last = { result: { ...PASS, statements: [{ ...F1, status: "closed" }] } };
  project.agentsAnswer(
    ...all.slice(0, 2),
    ...[{ result: larger }, { result: solution }, refused],
    ...[{ result: objective }, { result: solution }, refused],
    ...[{ result: larger }, { result: objective }, { result: solution }, last],
    ...all.slice(5),
  );
  const { stdout } = project.wave();
  assert.match(stdout, /profile HIGH: the model opus, with a medium effort/);
  assert.match(stdout, /step 6, the runs/);
  assert.deepEqual(activities(project).slice(8, 12), [
    ...["objective 3", "objective 3", "solution 3", "review-analysis 3"],
  ]);
  const launches = project.launches();
  assert.match(launches[8]?.brief ?? "", /given in the rounds before[^\n]*\bC9\b/);
  assert.match(launches[9]?.brief ?? "", /C9: this name was given to something else in a round before/);
  assert.deepEqual(launches[0]?.args.slice(-4), ["--model", "opus", "--effort", "medium"]);
  assert.match(
    project.read(`${project.runs()[0]}/journal.jsonl`),
    /"size_wanted":"large","size":"large","effort":"medium","model_asked":"opus"/,
  );
});

test("CG-32 CG-50 CG-53 CG-54 a roadmap refused three times is made again from the solution, and keeps its names", (t) => {
  const project = new Project(t);
  const no = rework({ on: "r01" });
  const closed = { ...F1, status: "closed", on: "r01" };
  const back = {
    ...{ ...ASK.fields, direction: "retry", question: null, goes_on_at: "solution" },
    ...{ different: "the file first", settled: [{ finding: "F1", how: "upheld", why: "it is so" }] },
  };
  project.agentsAnswer(
    ...[...all.slice(0, 6), no, { result: roadmap }, no, { result: roadmap }, no],
    ...[{ result: { ...ASK, fields: back } }, { result: solution }, { result: PASS }, { result: roadmap }],
    ...[{ result: { ...PASS, statements: [closed] } }, STOP, { result: ASK }],
  );
  const { stdout } = project.wave();
  assert.match(stdout, /step 4, solution, again: the diagnosis says so/);
  assert.match(stdout, /step 6, the runs/);
  assert.deepEqual(activities(project).slice(10, 16), [
    ...[
      "review-roadmap 3",
      "diagnosis 1",
      "solution 1",
      "review-analysis 1",
      "roadmap 1",
      "review-roadmap 1",
    ],
  ]);
  const launches = project.launches();
  const told = launches[11]?.brief ?? "";
  assert.match(
    told,
    /It may go on at:\*\* `findings`, `cause`, `objective`, `solution`, `roadmap`\. `replan` is not/,
  );
  assert.match(told, /upheld or closed:\*\*\n\n- [^\n]*"id":"F1"/);
  assert.match(told, /^### Accepted: roadmap$/m);
  for (const one of launches.slice(12, 16)) assert.match(one.brief, /the file first/);
  // What was found, and the names given, are not lost on the way.
  assert.match(launches[14]?.brief ?? "", /"id":"F1"[^\n]*"status":"open"/);
  const models = launches.slice(11, 16).map((one) => one.args.at(-3));
  assert.deepEqual(models, ["sonnet", "opus", "sonnet", "sonnet", "sonnet"]);
  const page = project.read(`${project.runs()[0]}/wave.md`);
  assert.match(page, /direction taken\n\n- \*\*roadmap, L12: retry, at solution\.\*\* read 3 times/);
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
