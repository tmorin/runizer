// What is to be done now (EN-01): decided again at each line, never kept.
import type { Activity, LineContent, LineOf } from "../line.ts";
import type { Work } from "./code.ts";
import type { Returned } from "./judge.ts";
import { type Check, checksByTest, MOST_FILES, type Needs, whyNotLight } from "./needs.ts";
import { isOver, type Launch, type Phase, type Run } from "./state.ts";
import { checksByReading, type Verdict } from "./verdict.ts";

type Scope = LineOf<"tests-started">["scope"];

export type Action =
  | { readonly do: "write"; readonly line: LineContent }
  | { readonly do: "test"; readonly tests: string; readonly scope: Scope; readonly names: readonly string[] }
  /** Makes the branch of the run and goes on it, then writes the line that begins the code. */
  | { readonly do: "branch"; readonly line: LineContent }
  | {
      readonly do: "launch";
      readonly launch: string;
      readonly activity: Activity;
      readonly why: LineOf<"launch-started">["why"];
    }
  /** Writes the measures, commits what was verified, then writes the line. */
  | { readonly do: "commit" }
  /** Finds the files that a launch changed. */
  | {
      readonly do: "compare";
      readonly launch: string;
      readonly since: string;
      readonly restore: string;
      readonly undo: boolean;
    }
  /** Reads what a launch gave back, then writes if it is accepted. */
  | { readonly do: "judge"; readonly launch: string; readonly activity: Activity };

/** The next action, or nothing: the run is over. `returned` holds the results accepted so far. */
export function decide(run: Run, { needs, work, verdict }: Returned): Action | null {
  if (isOver(run)) return null;
  if (run.state === "not-started") return write(begins("not-started", "needs", "launch-accepted"));
  if (run.launch) return afterLaunch(run, run.launch);
  if (run.phase === "needs")
    return beforeWork(run) ?? (needs ? beforeCode(run, needs) : launch(run, "needs"));
  if (!work) return launch(run, "light-work");
  if (run.phase === "code") return afterCode(run, work);
  if (!needs) throw new Error("the code is written, and the needs are not known");
  if (run.phase === "verification")
    return (
      seenByTests(run, needs) ?? (verdict ? afterReading(run, needs, verdict) : launch(run, "verification"))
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

/** The checks tried on the project as it is (RN-90, RN-11), then the branch. */
function beforeCode(run: Run, needs: Needs): Action {
  const notLight = whyNotLight(needs);
  if (notLight) return givenUp("not-light", `a run in the full form is not delivered yet: ${notLight}`);
  const next = checksByTest(needs).find((one) => !run.checks[one.id]);
  return next ? tried(run, next) : { do: "branch", line: begins("running", "code", "checks-tried") };
}

function tried({ tests: pass, passes }: Run, { id, test, name }: Check): Action {
  if (!pass) return tests(passes, "check", [name]);
  if (!pass.ended) throw cut(pass.started.tests);
  if (pass.ended.problem) return givenUp("check-cannot-run", `${id}: ${pass.ended.problem}`);
  const already = pass.ended.exit === 0 && pass.ended.seen.includes(name);
  return write(checked(id, already ? "already-true" : "not-yet", test));
}

/** What the script sees of the change, before anybody reads it (RN-94). */
function afterCode({ changed }: Run, work: Work): Action {
  const notLight = work.fields.not_light;
  if (notLight) return givenUp("not-light", `the full form is not delivered yet: ${notLight}`);
  if (!changed) throw new Error("nobody has looked at what the code changed");
  if (changed.count > MOST_FILES) {
    const most = `${changed.count} files are changed, ${MOST_FILES} at most in a light run`;
    return givenUp("not-light", `the full form is not delivered yet: ${most}`);
  }
  // What follows reads the names: none may be missing.
  if (changed.files.length < changed.count)
    return givenUp("not-light", "the names of the files changed are too long to be listed");
  const { yours } = changed;
  if (yours.length > 0) {
    const kept = `as they were in ${changed.saved}`;
    return givenUp(
      "foreign-changed",
      `files that held your work, not committed, changed: ${yours.join(", ")}; ${kept}`,
    );
  }
  return write(begins("running", "verification", "code-written"));
}

/** All the tests on the change; each check that is a test is answered by its name (CG-C2). */
function seenByTests({ complete, passes, checks, before, changed }: Run, needs: Needs): Action | null {
  const asked = checksByTest(needs);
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

/** The answers of the reader, then its verdict: without a "yes" everywhere, no commit (RN-53, RN-54). */
function afterReading({ checks }: Run, needs: Needs, { passed, answers, findings }: Verdict): Action {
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
    ...findings
      .filter((one) => one.severity === "serious")
      .map((one) => `${one.id}: ${one.text} (${one.place})`),
  ];
  return givenUp("not-verified", `the reader of the change refuses it: ${against.join("; ")}`);
}

/** A wrong form is asked once more (CG-15). No diagnosis: another failure ends the run, and says why. */
function afterLaunch(run: Run, { started, ended, changed, judged }: Launch): Action {
  const { launch, activity, restore } = started;
  if (!ended) throw cut(launch);
  // Whatever the launch says of itself, the files are looked at first.
  if (!changed) {
    const since = (run.refused ?? { started }).started.at;
    return { do: "compare", launch, since, restore, undo: activity !== "light-work" };
  }
  if (changed.moved) return givenUp("git-moved", `${activity}: ${changed.moved}`);
  // Before any other launch, where they would take effect (CG-14).
  const ours = changed.files.map((one) => one.path).filter((path) => path.startsWith(".runizer/"));
  if (ours.length > 0 && !changed.undone)
    return givenUp("settings-changed", `no agent may change ${ours.join(", ")}`);
  if (ended.ended === "unavailable")
    return givenUp("harness-unavailable", `the harness is unavailable: ${ended.words ?? ""}`);
  if (ended.ended === "no-result")
    return rightMissing(ended) ?? onceMore(run, activity, "no-result", `no result: ${ended.words ?? ""}`);
  if (!judged) return { do: "judge", launch, activity };
  if (judged.passed)
    return (
      rightMissing(ended, `; ${activity}: ${judged.instead ?? ""}`) ??
      givenUp("handed-back", `${activity}: ${judged.instead ?? ""}`)
    );
  return onceMore(run, activity, "malformed", `a wrong result: ${judged.errors.join("; ")}`);
}

const onceMore = (run: Run, activity: Activity, why: string, gave: string): Action =>
  run.refused
    ? givenUp(why, `${activity}, asked twice, gave ${gave}`)
    : { ...launch(run, activity), why: "malformed" };

/** The agent did not end its work, and the harness stopped it (CG-B9): its words say what to type. */
function rightMissing({ tools_refused, words }: LineOf<"launch-ended">, more = ""): Action | null {
  const what = tools_refused.filter((one) => one.to !== "other").map((one) => `${one.to} (${one.what})`);
  if (what.length === 0) return null;
  const subject = `the harness does not let an agent ${what.join(", ")}: ${words ?? "allow it in its settings"}${more}`;
  return givenUp("right-missing", subject);
}

const cut = (name: string): Error => new Error(`${name} was cut: to go on after a stop is not delivered yet`);

const tests = (passes: number, scope: Scope, names: readonly string[]): Action => ({
  do: "test",
  tests: `T${passes + 1}`,
  scope,
  names,
});

const launch = (run: Run, activity: Activity): Extract<Action, { do: "launch" }> => ({
  do: "launch",
  launch: `L${run.launches + 1}`,
  activity,
  why: "first",
});

const checked = (check: string, answer: LineOf<"checked">["answer"], test: string): LineContent => ({
  kind: "checked",
  check,
  answer,
  proof: `test: ${test}`,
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
const givenUp = (why: string, subject: string): Action =>
  write({ kind: "state", of: "run", from: "running", to: "given-up", why, subject });

const write = (line: LineContent): Action => ({ do: "write", line });
