// What only the human can say: the work stops, their answer sends it on (SC-05).
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { type TestContext, test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { Project } from "../tools/project.ts";
import { ALL_WELL, ASK, askAt, E, needs, STEPS_OF_WAVE, task, verdict } from "../tools/results.ts";
import { hasTold, setTell, told } from "../tools/told.ts";
import { END, ROADMAP, run, STOP } from "../tools/wave.ts";

const asking = (t: TestContext, ...then: Parameters<Project["agentsAnswer"]>) => {
  const project = new Project(t);
  project.agentsAnswer(STOP, { result: ASK }, ...then);
  project.runizer("start", "--run", "x");
  return project;
};
const page = (project: Project) => project.read(`${project.runs()[0]}/result.md`);

test("SC-05 CG-63 CG-64 a question stops the run; its answer is a source for the agents, and is on the page @common", (t) => {
  const none = { ...needs(), statements: [], fields: { operations: [], advice: ["Ask"] } };
  const project = asking(t, ...ALL_WELL, { result: none });
  assert.equal(project.git("rev-list", "--count", "main..HEAD"), "0");
  for (const command of ["status", "start"])
    assert.match(
      project.runizer(command).stdout,
      /waits for an answer[\s\S]*q-1: How many decimals\?/,
      command,
    );
  assert.equal(project.launches().length, 2);
  const { stdout, status } = project.answer("a", "two,", "but never for the yen");
  assert.equal(status, 0);
  assert.match(stdout, /q-1 is answered: a[\s\S]*Done\.\nOne commit/);
  // The author, then who learns.
  for (const at of [2, 5]) {
    const brief = project.launches()[at]?.brief ?? "";
    assert.match(brief, /How many decimals\?[\s\S]*two: as today[\s\S]*two, but never for the yen/);
    assert.match(brief, /human:q-1/);
  }
  assert.match(
    page(project),
    /answered: a\*\*, passed on by an assistant, with these words: “two, but never for the yen/,
  );
});

test("CG-23 CG-64 the words of an answer are quoted as a source, and a quote that is not there is refused", (t) => {
  const [N, ...others] = needs().statements;
  const from = (quote: string, resource = "human:q-1") => ({
    result: needs({ statements: [{ ...N, sources: [{ resource, quote }] }, ...others] }),
  });
  const project = asking(
    t,
    from("for the dollar", "human:q-2"),
    from("never for the yen"),
    ...ALL_WELL.slice(1),
  );
  // A file of this name is no answer.
  project.write("human:q-2", "for the dollar");
  assert.match(project.answer("a", "never for the yen").stdout, /Done\./);
  assert.match(
    project.launches()[3]?.brief ?? "",
    /these words are not in the answer human:q-2: for the dollar/,
  );
});

test("CG-75 the cost of each launch is recorded, a limit stops the run, and a new total makes it go on", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...ALL_WELL);
  assert.match(project.runizer("start", "--run", "--cost", "0.01", "x").stdout, /q-1: The limit of cost/);
  assert.match(project.answer("go-on", "0.01").stdout, /CG-64[\s\S]*above what is spent, 0\.01 \$/);
  assert.match(project.answer("go-on", "1").stdout, /Done\./);
  assert.match(
    page(project),
    /Cost: 0\.03 \$\. Limit: 0\.01 \$; changed to 1\.00 \$ by q-1, passed on by an assistant\./,
  );
});

test("CG-64 what does not answer the question is refused, and it still waits", (t) => {
  const project = asking(t, ...ALL_WELL);
  const before = project.journal().length;
  const wrong: [string[], RegExp][] = [
    [["q-2", "a"], /q-1/],
    [["q-1", "c"], /a, b, give-up/],
    [["q-1", "a", "x".repeat(10_001)], /longer than 10000/],
  ];
  for (const [said, why] of wrong) {
    const { status, stdout } = project.runizer("answer", ...said);
    assert.equal(status, 2, stdout);
    assert.match(stdout, /CG-64/);
    assert.match(stdout, why);
  }
  assert.equal(project.journal().length, before);
  assert.match(project.answer("a").stdout, /Done\./);
  assert.equal(project.runizer("answer", "q-1", "a").status, 2);
});

test("SC-05 WV-12 a question of a step of a wave: its answer goes to the step it names, and the steps go on", (t) => {
  const { findings, cause } = STEPS_OF_WAVE;
  const no = { ...cause, outcome: "handed-back", reason: "no cause can be shown", statements: [] };
  const project = new Project(t);
  const ask = { result: askAt("findings") };
  project.agentsAnswer({ result: findings }, { result: no }, ask, { result: findings }, { result: no }, ask);
  project.wave();
  // Unanswered, another start leaves the wave open.
  assert.match(project.runizer("start").stdout, /waits for an answer/);
  const { stdout } = project.answer("b", "three, since the law of May");
  assert.match(stdout, /step 1, findings[\s\S]*step 2, cause[\s\S]*q-2: How many decimals\?/);
  for (const at of [3, 4]) assert.match(project.launches()[at]?.brief ?? "", /three, since the law of May/);
});

test("SC-05 CG-54 the readers of the whole refuse to the end: the answer reaches the next one, from the code that is there", (t) => {
  const F = {
    ...{ type: "F", id: "F1", text: "A negative price is wrong", from: [], place: "src/total.js:1" },
    ...{ severity: "serious", status: "open" },
  };
  const refuses = { result: verdict({ outcome: "rework", statements: [F] }) };
  const again = [{ result: task() }, refuses];
  const project = new Project(t);
  project.agentsAnswer(...ALL_WELL.slice(0, 2), refuses, ...again, ...again, {
    result: askAt("verification", "F1"),
  });
  assert.match(project.runizer("start", "--run", "x").stdout, /q-1: How many decimals\?/);
  project.agentsAnswer({ result: verdict({ statements: [{ ...F, status: "closed" }] }) });
  assert.match(project.answer("a", "no price is negative").stdout, /Done\.\nOne commit/);
  assert.equal(project.launches().length, 1);
  assert.match(project.launches()[0]?.brief ?? "", /no price is negative/);
});

test("SC-05 CG-54 no diagnosis can be had: the script asks, and the words of the human are the direction", (t) => {
  const project = new Project(t);
  project.agentsAnswer(STOP, {}, {}, ...ALL_WELL);
  assert.match(project.runizer("start", "--run", "x").stdout, /q-1: How does this work go on\?/);
  assert.match(project.answer("go-on", "two decimals, as the bank").stdout, /Done\./);
  assert.match(project.launches()[3]?.brief ?? "", /two decimals, as the bank/);
});

test("SC-05 CG-64 in a wave, an answer given to a step reaches its runs, and that of a run the runs after it", (t) => {
  const { cause } = STEPS_OF_WAVE;
  const no = { ...cause, outcome: "handed-back", reason: "no cause can be shown", statements: [] };
  const [asked, ...others] = run("one");
  const { statements } = asked.result as { readonly statements: readonly object[] };
  const fact = { ...E, id: "E9", sources: [{ resource: "human:q-1", quote: "since the law of May" }] };
  const quoted = [...statements, fact];
  const project = new Project(t);
  project.agentsAnswer(
    ...[ROADMAP[0] ?? {}, { result: no }, { result: askAt("cause") }, ...ROADMAP.slice(1)],
    ...[STOP, { result: ASK }, { result: { ...Object(asked.result), statements: quoted } }, ...others],
    ...[...run("two"), ...run("three"), ...END],
  );
  project.wave();
  const { stdout } = project.answer("b", "three, since the law of May");
  assert.match(stdout, /give-up {2}give up: nothing more is tried for r01: .* go on/);
  assert.match(project.answer("a", "but two for the yen").stdout, /^Closed, objective /m);
  const briefs = project.launches().map((one) => one.brief);
  const holds = (words: string) => briefs.flatMap((one, index) => (one.includes(words) ? [index + 1] : []));
  // From the step to the last run; and from the run to those after it.
  assert.deepEqual([holds("the law of May")[0], holds("two for the yen")[0]], [4, 12]);
  assert.ok(holds("the law of May").includes(18) && holds("two for the yen").includes(18));
});

test("CG-6A CG-6B CG-6C CG-64 told of a question and of the end; the answer typed meanwhile is taken; a command that hangs or fails changes nothing", async (t) => {
  const project = new Project(t);
  setTell(project, "cat >> told; sleep 30");
  project.env["NODE_OPTIONS"] = `--import ${resolve("test/tools/soon.ts")}`;
  project.agentsAnswer(STOP, { result: ASK }, ...ALL_WELL);
  project.runizerLeft("start", "--run", "x");
  while (!hasTold(project)) await wait(20);
  assert.equal(told(project)[0]?.answer_with, "runizer answer q-1 <a|b|give-up>");
  setTell(project, "cat >> told; exit 3");
  assert.match(project.answer("a").stdout, /Done\./);
  // The folder is free before the end is told.
  while (
    !project.has(`${project.local()}/tell.txt`) ||
    !project.read(`${project.local()}/tell.txt`).includes("exit 3")
  )
    await wait(20);
  assert.deepEqual(
    told(project).map((one) => one.reason),
    ["question", "ended"],
  );
});

test("CG-75 a new limit is taken when a paused work goes on, and not while a question is open", (t) => {
  const project = new Project(t);
  const refused = { words: "", refused: [{ tool_name: "Bash", tool_input: { command: "make" } }] };
  project.agentsAnswer({ result: needs() }, refused);
  project.runizer("start", "--run", "x");
  // Stopped again at once, it is not lost, and is written once.
  project.git("switch", "-q", "--detach");
  assert.match(project.runizer("start", "--cost", "5").stdout, /To put right/);
  project.git("switch", "-q", "-");
  const lower = project.runizer("start", "--cost", "0.01").stdout;
  assert.match(lower, /goes on, after a pause, with a limit of 0\.01 \$[\s\S]*the limit is 0\.01 \$/);
  assert.match(project.runizer("start", "--cost", "5").stdout, /A question is open: it is answered first/);
  project.answer("give-up");
  const page = project.read(`${project.runs()[0]}/result.md`);
  assert.match(
    page,
    /Limit: none; changed to 5\.00 \$ at a start, passed on by an assistant, then to 0\.01 \$ at a start, passed on by an assistant/,
  );
});
