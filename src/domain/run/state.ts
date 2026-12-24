// The state of a run, computed from the lines alone (CG-01).
import type { Line, LineOf, PHASES } from "../line.ts";
import { type Common, evolveLoop, impossible, isOfLoop, isOver, newly } from "../loop.ts";

export type Phase = (typeof PHASES)[number];
type TestsStarted = LineOf<"tests-started">;
type TestsEnded = LineOf<"tests-ended">;

export interface Run extends Common {
  readonly what: "run";
  readonly phase: Phase | null;
  /** How many passes of tests there were. */
  readonly passes: number;
  readonly tests: { readonly started: TestsStarted; readonly ended: TestsEnded | null } | null;
  /** The files that the code changed. */
  readonly changed: LineOf<"changed"> | null;
  readonly committed: LineOf<"committed"> | null;
  /** The last complete pass on the files as they are, and the try of the way to run one test. */
  readonly complete: TestsEnded | null;
  readonly sample: { readonly name: string; readonly ended: TestsEnded } | null;
  /** What each check answered, on the files as they are (CG-8B). */
  readonly checks: Readonly<Record<string, LineOf<"checked">["answer"]>>;
  /** What they answered before the code. */
  readonly before: Run["checks"];
}

export const newRun = (created: LineOf<"created">): Run => ({
  ...newly(created),
  ...{ what: "run", phase: null, changed: null, committed: null },
  ...{ passes: 0, tests: null, complete: null, sample: null, checks: {}, before: {} },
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
      if (run.tests || run.launch || run.state !== "running" || line.tests !== `T${run.passes + 1}`)
        throw impossible(run, line);
      return { ...run, passes: run.passes + 1, tests: { started: line, ended: null } };
    case "tests-ended":
      return testsEnded(run, line);
    case "checked":
      return { ...run, tests: null, checks: { ...run.checks, [line.check]: line.answer } };
    case "committed":
      if (run.phase !== "closing" || run.committed || run.state !== "running") throw impossible(run, line);
      return { ...run, committed: line };
  }
}

/** What a launch says of the files, beyond what it does in a wave too. */
function withFiles(before: Run, run: Run, line: Line): Run {
  const code = before.launch?.started.activity === "light-work";
  // Whatever comes of this launch, the human must know the files that it leaves.
  if (code && line.kind === "changed") return { ...run, changed: line };
  // Once the code is written, what the tests said before says nothing any more.
  if (code && line.kind === "accepted") return { ...run, complete: null, checks: {}, before: run.checks };
  return run;
}

/** The pass of a check waits for the line that says what it answers. */
function testsEnded(run: Run, line: TestsEnded & Line): Run {
  if (run.tests?.started.tests !== line.tests || run.tests.ended) throw impossible(run, line);
  const { scope, names } = run.tests.started;
  if (scope === "complete") return { ...run, tests: null, complete: line };
  if (scope === "sample") return { ...run, tests: null, sample: { name: names[0] ?? "", ended: line } };
  return { ...run, tests: { ...run.tests, ended: line } };
}

function moved(run: Run, line: LineOf<"state"> & Line): Run {
  if (line.of !== "run" || line.from !== run.state || isOver(run)) throw impossible(run, line);
  const reason = line.to === "given-up" ? (line.subject ?? "") : null;
  return { ...run, state: line.to, phase: line.phase ?? run.phase, reason };
}
