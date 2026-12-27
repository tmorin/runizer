// The state of a run, computed from the lines alone (CG-01).
import { type Line, type LineOf, mayChange, ofPhase, type PHASES, PLAN } from "../line.ts";
import { backTo, type Common, evolveLoop, impossible, isOfLoop, isOver, newly } from "../loop.ts";
import { isSearchedAgain, searchedAgain } from "../search.ts";
import type { Statement } from "../statements.ts";
import { evolveTests, isOfTests, type Tested, UNTESTED } from "../tests.ts";

export type Phase = (typeof PHASES)[number];

export interface Run extends Common, Tested {
  readonly what: "run";
  /** Of a wave: its name in the roadmap, the name of the wave, whose folder holds it, and what was there before it. */
  readonly within: {
    readonly wave: string;
    readonly run: string;
    readonly accepted: Common["accepted"];
    readonly replaced: Common["replaced"];
    readonly before: readonly Run[];
  } | null;
  readonly phase: Phase | null;
  /** Designed and planned before its code; never light again (RN-14). */
  readonly full: boolean;
  /** The task under way: how many times it was asked, and its checks that were not true, with the pass that says it. */
  readonly task: Task | null;
  /** What each task that has passed gave. */
  readonly tasks: Readonly<Record<string, LineOf<"accepted">>>;
  /** What the readers of the code said, each before what came after: what they left open goes to the tasks after. */
  readonly read: readonly LineOf<"accepted">[];
  /** The tasks made by the script, after the verification of the whole. */
  readonly added: readonly Statement<"T">[];
  /** The launch that began the code: what the run changes is what changed since. */
  readonly began: (Line & LineOf<"launch-started">) | null;
  /** The files that the code changed, all its tasks together. */
  readonly changed: LineOf<"changed"> | null;
  /** Its commit holds the journal, so it is made just after the line that ends the run (CG-03). */
  readonly committed: boolean;
  /** Why it was given up, in one word. */
  readonly why: string | null;
  /** What it left is put back: the project is as its last commit again. */
  readonly put_back: boolean;
  /** Where it is. */
  readonly kept_in: string | null;
  /** The complete pass made before the code. */
  readonly departure: string | null;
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

export const newRun = (created: LineOf<"created">, within: Run["within"] = null): Run => ({
  ...newly(created),
  ...UNTESTED,
  ...{ what: "run", within, phase: null, full: false, changed: null, committed: false },
  ...{ task: null, tasks: {}, read: [], added: [], began: null, departure: null, before: {} },
  ...{ why: null, put_back: false, kept_in: null },
});

/** What the state is after this line. A line that this state cannot take is a damaged journal (DR-03). */
export function evolve(run: Run, line: Line): Run {
  if (isOfLoop(line)) {
    if (line.kind === "launch-started" && run.state !== "running") throw impossible(run, line);
    return withFiles(run, evolveLoop(run, line), line);
  }
  if (isOfTests(line)) {
    if (run.state !== "running") throw impossible(run, line);
    const now = evolveTests(run, line);
    return { ...now, departure: now.departure ?? now.complete?.tests ?? null };
  }
  switch (line.kind) {
    case "created":
      throw impossible(run, line);
    case "state":
      return moved(run, line);
    case "foreign-change":
      return run;
    case "noted":
      return line.what === "put-back" ? { ...run, put_back: true, kept_in: line.kept ?? null } : run;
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

function moved(run: Run, line: LineOf<"state"> & Line): Run {
  if (isSearchedAgain(run, line)) return searchedAgain(run, line);
  if (line.of === "task") return movedTask(run, line);
  // The project refused the commit, or changed it.
  if (line.of === "run" && run.committed && line.from === "done" && line.to === "given-up")
    return {
      ...{ ...run, state: line.to, reason: line.subject ?? "", why: line.why },
      committed: line.why === "commit-changed",
    };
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
  const given_up = line.to === "given-up";
  const reason = given_up ? (line.subject ?? "") : null;
  const why = given_up ? line.why : null;
  // Nothing to change: no commit (RN-71).
  const committed = line.to === "done" && (run.changed?.count ?? 0) > 0;
  const now = { ...run, state: line.to, phase: line.phase ?? run.phase, full, reason, why, committed };
  if (line.phase === "code" && run.phase === "verification") {
    const { verification: said, ...accepted } = run.accepted;
    return { ...now, accepted, read: said ? [...run.read, said] : run.read };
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
  const { task: gave, "read-task": said, ...others } = accepted;
  if (from !== "running" || task?.id !== id || !gave) throw impossible(run, line);
  if (to === "running") return { ...backTo(run, "task"), task: { ...task, attempt: task.attempt + 1 } };
  if (to !== "passed") throw impossible(run, line);
  const read = said ? [...run.read, said] : run.read;
  return { ...run, accepted: others, earlier: {}, task: null, tasks: { ...tasks, [id]: gave }, read };
}

/** The last reading of the whole change, even when a repair was asked after it. */
export const lastReading = ({ accepted, read }: Run): LineOf<"accepted"> | undefined =>
  accepted.verification ?? readBefore({ read });
export const readBefore = ({ read }: Pick<Run, "read">): LineOf<"accepted"> | undefined =>
  read.findLast((one) => one.activity === "verification");

/** Files of its code are still in the project, and in no commit. */
export const leavesFiles = ({ state, began, put_back }: Run): boolean =>
  state === "given-up" && began !== null && !put_back;

/** Its branch is made just before its code: until then, the project is where it was. */
export const beforeCode = ({ phase }: Run): boolean => phase === null || ofPhase(phase);
