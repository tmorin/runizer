// What is to be done now (EN-01): decided again at each line, never kept.
import { afterReading, type Rounds } from "../document.ts";
import { isAgainst } from "../form.ts";
import { type LineContent, type LineOf, ofPhase, type PLAN } from "../line.ts";
import { afterLaunch, isOver, type LoopAction, launch, write } from "../loop.ts";
import { isDelicate } from "../model.ts";
import type { Statements } from "../statements.ts";
import type { Work } from "./code.ts";
import type { Returned } from "./judge.ts";
import { type Check, checksByTest, MOST_FILES, type Needs, whyNotLight } from "./needs.ts";
import type { Phase, Run } from "./state.ts";
import { checksOfTask, TRIES } from "./tasks.ts";
import { checksByReading, type Verdict } from "./verdict.ts";

type Results = Returned & Rounds<Returned>;
type Scope = LineOf<"tests-started">["scope"];

export type Action =
  | LoopAction
  | { readonly do: "test"; readonly tests: string; readonly scope: Scope; readonly names: readonly string[] }
  /** Says if the test of a check was among those that passed before the code: none is run for it (RN-11). */
  | { readonly do: "look-up"; readonly check: Check; readonly tests: string }
  /** Makes the branch of the run and goes on it, then writes the line that begins the code. */
  | { readonly do: "branch"; readonly line: LineContent }
  /** Writes the measures, commits what was verified, then writes the line. */
  | { readonly do: "commit" };

/** The next action, or nothing: the run is over. `results` holds the results accepted so far. */
export function decide(run: Run, results: Results): Action | null {
  const { needs, work, verdict } = results;
  if (isOver(run)) return null;
  if (run.state === "not-started") return write(begins("not-started", "needs", "launch-accepted"));
  if (run.launch) return afterLaunch(run, run.launch);
  if (run.phase && ofPhase(run.phase)) return beforeWork(run) ?? plan(run, run.phase, results);
  if (run.phase === "code") {
    if (run.full) return tasks(run, results);
    return work ? afterCode(run, work) : launch(run, "light-work");
  }
  if (!needs) throw new Error("the code is written, and the needs are not known");
  if (run.phase === "verification")
    return (
      seenByTests(run, needs, results) ??
      (verdict ? afterVerdict(run, needs, verdict) : launch(run, "verification"))
    );
  // Nothing to change: no commit (RN-71).
  if (run.changed?.count && !run.committed) return { do: "commit" };
  return write({ kind: "state", of: "run", from: "running", to: "done", why: "verified" });
}

/** The tests are green, and one can be run alone: seen before any token is spent. */
function beforeWork({ complete, sample, passes }: Run): Action | null {
  if (!complete) return tests(passes, "complete", []);
  if (complete.problem) return givenUp("tests-not-green", `before any change, ${complete.problem}`);
  if (!sample) return tests(passes, "sample", [complete.sample ?? ""]);
  if (sample.ended.problem) return givenUp("one-test-not-run", sample.ended.problem);
  if (sample.ended.seen.length > 0) return null;
  const tried = `test.one does not show the test it is asked for; tried with: ${sample.name}`;
  return givenUp("one-test-not-seen", tried);
}

/** The needs, then for a run that is not light its design and its planning, and one reader for the three. */
function plan(run: Run, phase: (typeof PLAN)[number], results: Results): Action {
  const { needs } = results;
  if (!results[phase]) return launch(run, phase, run.readings + 1);
  if (phase === "needs" && needs) {
    const next = checksByTest(needs).find((one) => !run.checks[one.id]);
    if (next && run.complete) return { do: "look-up", check: next, tests: run.complete.tests };
    return run.full || whyNotLight(needs)
      ? write(begins("running", "design", "checks-known"))
      : { do: "branch", line: begins("running", "code", "checks-known") };
  }
  if (phase === "design") return write(begins("running", "planning", "result-accepted"));
  if (!results["review-plan"]) return launch(run, "review-plan", run.readings + 1);
  const said = afterReading(run, results, "review-plan");
  if (!said) return { do: "branch", line: begins("running", "code", "plan-accepted") };
  if ("refused" in said) return givenUp("not-verified", `the plan was ${said.refused}`);
  return write(begins("running", said.again as Phase, "rework"));
}

/** The first task that has not passed: its work, its check by the script, its reader if it is delicate (RN-40 to RN-43). */
function tasks(run: Run, { needs, planning, task, "read-task": read }: Results): Action {
  if (!needs || !planning) throw new Error("the code of a plan that is not known");
  // Each waits only for tasks listed before it (RN-30): their order is enough.
  const next = planning.statements.T.find((one) => !run.tasks[one.id]);
  if (!next) return write(begins("running", "verification", "tasks-passed"));
  const { id, work } = next;
  if (!run.task) return write(taskMoves(id, "pending", "running", "next"));
  const { attempt } = run.task;
  if (!task) return launch(run, "task", attempt);
  const stopped = afterFiles(run);
  if (stopped) return stopped;
  const asked = checksOfTask(next, needs);
  const check = asked.find((one) => !run.checks[one.id]);
  if (check) return seenAlone(run, check);
  const no = asked.filter((one) => run.checks[one.id] === "no").map((one) => `${one.id} (${one.test}): no`);
  if (no.length === 0 && isDelicate(work) && !read) return launch(run, "read-task", attempt);
  const against = [...no, ...(read?.statements.F ?? []).filter(isAgainst).map(foundIn)];
  if (against.length === 0) return write(taskMoves(id, "running", "passed", "check-passed"));
  if (attempt < TRIES[run.created.settings.profile])
    return write(taskMoves(id, "running", "running", "rework"));
  return givenUp("task-failed", `${id}, done ${attempt} times, is still refused: ${against.join("; ")}`);
}

/** The test of one check, run alone; then what it answers. */
function seenAlone({ tests: now, passes }: Run, { id, test, name }: Check): Action {
  if (!now?.ended) return tests(passes, "check", [name]);
  if (now.ended.problem) return givenUp("check-not-run", `${id}: ${now.ended.problem}`);
  return write(checked(id, now.ended.seen.includes(name) ? "yes" : "no", test));
}

/** What the script sees of the change, before anybody reads it (RN-94). */
function afterCode({ changed }: Run, work: Work): Action {
  const notLight = work.fields.not_light;
  if (notLight) return givenUp("not-light", `the work is not light after all: ${notLight}`);
  if (!changed) throw new Error("nobody has looked at what the code changed");
  if (changed.count > MOST_FILES) {
    const most = `${changed.count} files are changed, ${MOST_FILES} at most in a light run`;
    return givenUp("not-light", `the work is not light after all: ${most}`);
  }
  return afterFiles({ changed }) ?? write(begins("running", "verification", "code-written"));
}

function afterFiles({ changed }: Pick<Run, "changed">): Action | null {
  if (!changed) throw new Error("nobody has looked at what the code changed");
  // What follows reads the names: none may be missing.
  if (changed.files.length < changed.count)
    return givenUp("too-many-files", "the names of the files changed are too long to be listed");
  const { yours, saved } = changed;
  if (yours.length === 0) return null;
  const kept = `as they were in ${saved}`;
  return givenUp(
    "foreign-changed",
    `files that held your work, not committed, changed: ${yours.join(", ")}; ${kept}`,
  );
}

/** All the tests on the change; each check that is a test is answered by its name (CG-C2), those of the tasks too. */
function seenByTests(
  { complete, passes, checks, before, changed }: Run,
  needs: Needs,
  { planning }: Results,
): Action | null {
  const own = planning?.statements.T.filter((one) => !("length" in one.check)) ?? [];
  const asked = [...checksByTest(needs), ...own.flatMap((one) => checksOfTask(one, needs))];
  if (!complete)
    return tests(
      passes,
      "complete",
      asked.map((one) => one.name),
    );
  if (complete.problem) return givenUp("tests-not-green", `after the change, ${complete.problem}`);
  const next = asked.find((one) => !checks[one.id]);
  if (next) return write(checked(next.id, complete.seen.includes(next.name) ? "yes" : "no", next.test));
  const missing = asked.filter((one) => checks[one.id] === "no");
  const strange = changed?.count === 0 ? asked.filter((one) => before[one.id] === "not-yet") : [];
  if (missing.length === 0 && strange.length === 0) return null;
  if (missing.length === 0) {
    const ids = strange.map((one) => one.id).join(", ");
    return givenUp(
      "change-not-seen",
      `${ids}: true now and not before, though no file that git would keep changed`,
    );
  }
  const names = missing.map((one) => `${one.id} (${one.test})`).join(", ");
  return givenUp("check-not-seen", `no test that passes has the name of these checks: ${names}`);
}

/** The answers of the reader of the change, then its verdict: without a "yes" everywhere, no commit (RN-53, RN-54). */
function afterVerdict({ checks }: Run, needs: Needs, { passed, answers, findings }: Verdict): Action {
  const next = checksByReading(needs).find((one) => !checks[one.id]);
  const answer = answers.find((one) => one.check === next?.id);
  if (next && answer) {
    const proof = `read: ${answer.place}`;
    return write({ kind: "checked", check: next.id, answer: answer.answer === "yes" ? "yes" : "no", proof });
  }
  if (passed) return write(begins("running", "closing", "verified"));
  const against = [
    ...answers
      .filter((one) => one.answer !== "yes")
      .map((one) => `${one.check}: ${one.answer}, ${one.place}`),
    ...findings.filter(isAgainst).map(foundIn),
  ];
  return givenUp("not-verified", `the reader of the change refuses it: ${against.join("; ")}`);
}

const foundIn = ({ id, text, place }: Statements["F"][number]): string => `${id}: ${text} (${place})`;

const tests = (passes: number, scope: Scope, names: readonly string[]): Action => ({
  do: "test",
  tests: `P${passes + 1}`,
  scope,
  names,
});

const checked = (check: string, answer: LineOf<"checked">["answer"], test: string): LineContent => ({
  kind: "checked",
  check,
  answer,
  proof: `test: ${test}`,
});

type State = LineOf<"state">["to"];
const taskMoves = (task: string, from: State, to: State, why: string): LineContent => ({
  ...{ kind: "state", of: "task" },
  ...{ task, from, to, why },
});

const begins = (from: "not-started" | "running", phase: Phase, why: string): LineContent => ({
  kind: "state",
  of: "run",
  from,
  to: "running",
  phase,
  why,
});

/** No question can be asked yet: what would be asked is said on the page (roadmap, section 3). */
const givenUp = (why: string, subject: string): LoopAction =>
  write({ kind: "state", of: "run", from: "running", to: "given-up", why, subject });
