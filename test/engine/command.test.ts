// A command that an agent wrote: run only once its reader has named it, and what it gives (CG-1A, RN-11). In memory:
// here a command gives what it announced once the file that it names is there.
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Played, played, type Told } from "../tools/player.ts";
import { E, FILES, K, N, PLAN_OF_RUN, STEPS_OF_WAVE, task, verdict } from "../tools/results.ts";
import { PASS } from "../tools/wave.ts";

const command = (line: string, more: object = {}) => ({
  ...{ ...K, id: "K2" },
  see: { command: line, expects: { exit: 0 }, harmless: true, ...more },
});
const asked = (line: string, more?: object): Told => ({
  result: { ...PLAN_OF_RUN.needs, statements: [N, E, K, command(line, more)] },
});
const design = { result: PLAN_OF_RUN.design };
const planning = { result: PLAN_OF_RUN.planning };
const read = (harmless: string[]): Told => ({
  result: { ...PLAN_OF_RUN["review-plan"], fields: { harmless } },
});
const done = { result: task() };
const made = { result: task(), files: { "src/rounded": "" } };
const CODE: readonly Told[] = [{ result: task(), files: FILES }, made, { result: verdict() }];

const ran = ({ lines }: Played) =>
  lines.flatMap((one) => (one.kind === "tests-started" && one.scope === "command" ? [one.names[0]] : []));
const answers = ({ lines }: Played) =>
  lines.flatMap((one) => (one.kind === "checked" && one.check === "K2" ? [one.answer] : []));

test("CG-1A a command that the reader has not named is not run, and its pass is refused", () => {
  const run = played({}, asked("cat src/rounded"), design, planning, read([]), read([]));
  assert.match(run.errors.join("\n"), /fields\.harmless: K2: its command is not named/);
  assert.deepEqual(ran(run), []);
});

test("RN-11 RN-42 a command is not yet, then does not give what was announced, then is yes", () => {
  const plan = [asked("cat src/rounded"), design, planning, read(["K2"])];
  const run = played({}, ...plan, { result: task(), files: FILES }, done, made, { result: verdict() });
  // Before the code, at the task twice, then on the whole.
  assert.deepEqual(answers(run), ["not-yet", "no", "yes", "yes"]);
  assert.match(run.said, /Done\./);
});

test("RN-11 a command that cannot run goes back to its author; one that lasts is not tried before the code", () => {
  const first = [asked("nothing here"), design, planning, read(["K2"])];
  const again = [asked("cat src/rounded", { lasts: true }), design, planning, read(["K2"])];
  const run = played({}, ...first, ...again, ...CODE);
  const back = run.lines.flatMap((one) =>
    one.kind === "state" && one.why === "rework" ? [one.subject] : [],
  );
  assert.match(back.join(), /^K2: this command cannot run here .*: nothing here$/);
  assert.deepEqual(answers(run), ["cannot-tell", "yes", "yes"]);
});

test("spec-02 the command of a fact that does not give what was announced sends its step back", () => {
  const { findings, cause, objective, solution } = STEPS_OF_WAVE;
  const source = { resource: "command:nothing to see", exit: 0, harmless: true };
  const statements = findings.statements.map((one) =>
    "id" in one && one.id === "E2" ? { ...one, sources: [source] } : one,
  );
  const told = [{ ...findings, statements }, cause, objective, solution].map((result) => ({ result }));
  const named = { result: { ...PASS, fields: { harmless: ["E2"] } } };
  const run = played({ what: "wave", need: "let users export their invoices" }, ...told, named);
  assert.deepEqual(ran(run), ["E2"]);
  const back = run.lines.flatMap((one) => (one.kind === "state" && one.why === "rework" ? [one] : []));
  assert.equal(back[0]?.step, 1);
  assert.match(back[0]?.subject ?? "", /^E2: this command does not give/);
});

test("RN-50 a change that breaks a test still has its commands tried, for one repair to hear of all", () => {
  const plan = [asked("cat src/rounded"), design, planning, read(["K2"])];
  const broken = { ...made, red: ["total of one price"] };
  const run = played(
    {},
    ...plan,
    { result: task(), files: FILES },
    broken,
    { result: task() },
    {
      result: verdict(),
    },
  );
  const repair = run.lines.findIndex((one) => one.kind === "statement-written");
  const last = run.lines.slice(0, repair).findLast((one) => one.kind === "tests-started");
  assert.equal(last?.kind === "tests-started" && last.scope, "command");
});
