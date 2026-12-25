// The state of a run, computed from the lines alone (CG-01).
import { type Line, type LineOf, mayChange, ofPhase, type PHASES, PLAN } from "../line.ts";
import { backTo, type Common, evolveLoop, impossible, isOfLoop, isOver, newly } from "../loop.ts";
import type { Statement } from "../statements.ts";

export type Phase = (typeof PHASES)[number];
type TestsStarted = LineOf<"tests-started">;
type TestsEnded = LineOf<"tests-ended">;

export interface Run extends Common {
  readonly what: "run";
  readonly phase: Phase | null;
  /** Designed and planned before its code; never light again (RN-14). */
  readonly full: boolean;
  /** How many passes of tests there were. */
  readonly passes: number;
  readonly tests: { readonly started: TestsStarted; readonly ended: TestsEnded | null } | null;
  /** The task under way: how many times it was asked, and its checks that were not true, with the pass that says it. */
  readonly task: Task | null;
  /** What each task that has passed gave. */
  readonly tasks: Readonly<Record<string, LineOf<"accepted">>>;
  /** The tasks made by the script, after the verification of the whole. */
  readonly added: readonly Statement<"T">[];
  /** The launch that began the code: what the run changes is what changed since. */
  readonly began: (Line & LineOf<"launch-started">) | null;
  /** The files that the code changed, all its tasks together. */
  readonly changed: LineOf<"changed"> | null;
  /** Its commit holds the journal, so it is made just after the line that ends the run (CG-03). */
  readonly committed: boolean;
  /** The complete pass made before the code. */
  readonly departure: string | null;
  /** The last complete pass on the files as they are, and the try of the way to run one test. */
  readonly complete: TestsEnded | null;
  readonly sample: { readonly name: string; readonly ended: TestsEnded } | null;
  /** What each check answered, on the files as they are (CG-8B). */
  readonly checks: Readonly<Record<string, LineOf<"checked">["answer"]>>;
  /** What they answered before the code. */
  readonly before: Run["checks"];
}

export interface Task {
  readonly id: string;
  readonly attempt: number;
  readonly failed: readonly { readonly check: string; readonly tests: string }[];
  /** The state of the files that it found, if it is not the first one. */
  readonly found: string | null;
}

export const newRun = (created: LineOf<"created">): Run => ({
  ...newly(created),
  ...{ what: "run", phase: null, full: false, changed: null, committed: false },
  ...{ passes: 0, tests: null, complete: null, sample: null, checks: {}, before: {} },
  ...{ task: null, tasks: {}, added: [], began: null, departure: null },
});

/** What the state is after this line. A line that this state cannot take is a damaged journal (DR-03). */
export function evolve(run: Run, line: Line): Run {
  if (isOfLoop(line)) {
    if (line.kind === "launch-started" && run.state !== "running") throw impossible(run, line);
    return withFiles(run, evolveLoop(run, line), line);
  }
  switch (line.kind) {
    case "created":
      throw impossible(run, line);
    case "state":
      return moved(run, line);
    case "foreign-change":
    case "noted":
      return run;
    case "tests-started":
      if (run.tests || run.launch || run.state !== "running" || line.tests !== `P${run.passes + 1}`)
        throw impossible(run, line);
      return { ...run, passes: run.passes + 1, tests: { started: line, ended: null } };
    case "tests-ended":
      return testsEnded(run, line);
    case "checked":
      return checked(run, line);
    case "statement-written":
      if (run.phase !== "verification" || run.launch || run.tests || run.state !== "running")
        throw impossible(run, line);
      return { ...run, added: [...run.added, line.statement] };
  }
}

/** What a launch says of the files, beyond what it does in a wave too. */
function withFiles(before: Run, run: Run, line: Line): Run {
  if (line.kind === "launch-started")
    return mayChange(line.activity) && !run.began ? { ...run, began: line } : run;
  const code = before.launch !== null && mayChange(before.launch.started.activity);
  // Whatever comes of this launch, the human must know the files that it leaves.
  if (code && line.kind === "changed") {
    // The reader of the whole is told what every task left, unless a later one named it.
    const all = new Set([...(run.changed?.taken_out ?? []), ...(line.taken_out ?? [])]);
    const taken_out = [...all].filter((path) => !line.files.some((one) => one.path === path));
    return { ...run, changed: taken_out.length > 0 ? { ...line, taken_out } : line };
  }
  // Once the code is written, what the tests said before says nothing any more.
  if (code && line.kind === "accepted")
    return { ...run, complete: null, checks: {}, task: run.task && { ...run.task, failed: [] } };
  return run;
}

function checked(run: Run, { check, answer }: LineOf<"checked">): Run {
  const { task, tests } = run;
  const no = task && tests && answer === "no" ? [{ check, tests: tests.started.tests }] : [];
  return {
    ...run,
    ...{ tests: null, checks: { ...run.checks, [check]: answer } },
    task: task && { ...task, failed: [...task.failed, ...no] },
  };
}

/** The pass of a check waits for the line that says what it answers. */
function testsEnded(run: Run, line: TestsEnded & Line): Run {
  if (run.tests?.started.tests !== line.tests || run.tests.ended) throw impossible(run, line);
  const { scope, names } = run.tests.started;
  if (scope === "complete")
    return { ...run, tests: null, complete: line, departure: run.departure ?? line.tests };
  if (scope === "sample") return { ...run, tests: null, sample: { name: names[0] ?? "", ended: line } };
  return { ...run, tests: { ...run.tests, ended: line } };
}

function moved(run: Run, line: LineOf<"state"> & Line): Run {
  if (line.of === "task") return movedTask(run, line);
  // The project refused the commit, or changed it.
  if (line.of === "run" && run.committed && line.from === "done" && line.to === "given-up")
    return { ...run, state: line.to, reason: line.subject ?? "", committed: line.why === "commit-changed" };
  if (line.of !== "run" || line.from !== run.state || isOver(run)) throw impossible(run, line);
  const back = PLAN.find(
    (one, index) => one === line.phase && PLAN.slice(index).some((now) => now === run.phase),
  );
  if (back) {
    // Only its reader sends a plan back. What is asked may change: the checks are looked for again.
    if (run.launch || !run.accepted["review-plan"]) throw impossible(run, line);
    return { ...backTo(run, back), phase: back, checks: back === "needs" ? {} : run.checks };
  }
  const full = run.full || line.phase === "design";
  const reason = line.to === "given-up" ? (line.subject ?? "") : null;
  // Nothing to change: no commit (RN-71).
  const committed = line.to === "done" && (run.changed?.count ?? 0) > 0;
  const now = { ...run, state: line.to, phase: line.phase ?? run.phase, full, reason, committed };
  if (line.phase === "code" && run.phase === "verification") {
    const { verification: _, ...accepted } = run.accepted;
    return { ...now, accepted };
  }
  if (line.phase === "code") return { ...now, before: run.checks };
  // What was seen task by task is seen again on the whole; without any code, what was seen at the start holds.
  return line.phase === "verification" && run.began ? { ...now, checks: {} } : now;
}

/** One task at a time: begun, done again after a failure, passed (spec-03, section 5). */
function movedTask(run: Run, line: LineOf<"state"> & Line): Run {
  const { task, tasks, accepted, launch, tests } = run;
  const { from, to, task: id } = line;
  if (run.phase !== "code" || run.state !== "running" || launch || tests || !id) throw impossible(run, line);
  if (from === "pending" && to === "running" && !task && !tasks[id]) {
    const found = run.changed?.after ?? null;
    return { ...run, ...{ readings: 0, earlier: {} }, task: { id, attempt: 1, failed: [], found } };
  }
  const { task: gave, "read-task": _, ...others } = accepted;
  if (from !== "running" || task?.id !== id || !gave) throw impossible(run, line);
  if (to === "running") return { ...backTo(run, "task"), task: { ...task, attempt: task.attempt + 1 } };
  if (to !== "passed") throw impossible(run, line);
  return { ...run, accepted: others, earlier: {}, task: null, tasks: { ...tasks, [id]: gave } };
}

/** Its branch is made just before its code: until then, the project is where it was. */
export const beforeCode = ({ phase }: Run): boolean => phase === null || ofPhase(phase);
