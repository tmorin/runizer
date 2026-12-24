// The state of a run, computed from the lines alone (CG-01).
import type { Activity, Line, LineOf, PHASES } from "../line.ts";

export type Phase = (typeof PHASES)[number];
type StateLine = LineOf<"state">;
type TestsStarted = LineOf<"tests-started">;
type TestsEnded = LineOf<"tests-ended">;

/** A launch whose result is not accepted yet. */
export interface Launch {
  readonly started: Line & LineOf<"launch-started">;
  readonly ended: LineOf<"launch-ended"> | null;
  readonly changed: LineOf<"changed"> | null;
  readonly judged: LineOf<"judged"> | null;
}

export interface Run {
  readonly created: LineOf<"created">;
  readonly state: StateLine["to"];
  readonly phase: Phase | null;
  /** Why it is `given-up`. */
  readonly reason: string | null;
  /** The working process that writes, until it says that it ends. */
  readonly worker: LineOf<"worker-started"> | null;
  /** How many launches there were: it gives the name of the next one. */
  readonly launches: number;
  readonly launch: Launch | null;
  /** The launch that this one does once more: it gave no result, or a wrong form (CG-15). */
  readonly refused: Launch | null;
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
  /** The launch whose result was accepted, by activity, with the hash of the result. */
  readonly accepted: Readonly<Partial<Record<Activity, LineOf<"accepted">>>>;
}

export const isOver = (run: Run): boolean => run.state === "done" || run.state === "given-up";

/** What the state is after this line. A line that this state cannot take is a damaged journal (DR-03). */
export function evolve(run: Run | null, line: Line): Run {
  if (line.kind === "created") {
    if (run) throw impossible(run, line);
    return {
      ...{ created: line, state: "not-started", phase: null, reason: null, worker: null },
      ...{ launches: 0, launch: null, refused: null, changed: null, committed: null, accepted: {} },
      ...{ passes: 0, tests: null, complete: null, sample: null, checks: {}, before: {} },
    };
  }
  if (!run) throw new Error(`line ${line.n}: ${line.kind} before the journal is created`);
  switch (line.kind) {
    case "worker-started":
      return { ...run, worker: line };
    case "worker-ended":
      if (!run.worker) throw impossible(run, line);
      return { ...run, worker: null };
    case "state":
      return moved(run, line, line);
    case "foreign-change":
    case "noted":
      return run;
    case "launch-started":
      if (run.state !== "running" || line.launch !== `L${run.launches + 1}` || !mayStart(run, line))
        throw impossible(run, line);
      return {
        ...run,
        launches: run.launches + 1,
        refused: run.launch,
        launch: { started: line, ended: null, changed: null, judged: null },
      };
    case "launch-ended":
      if (run.launch?.started.launch !== line.launch || run.launch.ended) throw impossible(run, line);
      return { ...run, launch: { ...run.launch, ended: line } };
    case "changed":
      if (run.launch?.started.launch !== line.launch || !run.launch.ended || run.launch.changed)
        throw impossible(run, line);
      return {
        ...{ ...run, launch: { ...run.launch, changed: line } },
        // Whatever comes of this launch, the human must know the files that it leaves.
        changed: run.launch.started.activity === "light-work" ? line : run.changed,
      };
    case "judged":
      if (run.launch?.ended?.ended !== "answered" || run.launch.judged) throw impossible(run, line);
      return { ...run, launch: { ...run.launch, judged: line } };
    case "accepted":
      if (run.launch?.started.launch !== line.launch || !run.launch.judged?.passed)
        throw impossible(run, line);
      return accepted(run, line);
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

/** A launch follows another only to do it once more, and once only. */
function mayStart({ launch, refused }: Run, { why, activity }: LineOf<"launch-started">): boolean {
  if (!launch) return why === "first";
  return why === "malformed" && !refused && activity === launch.started.activity;
}

/** Once the code is written, what the tests said before says nothing any more. */
function accepted(run: Run, line: LineOf<"accepted">): Run {
  const now = { ...run, launch: null, refused: null, accepted: { ...run.accepted, [line.activity]: line } };
  if (line.activity !== "light-work") return now;
  return { ...now, complete: null, checks: {}, before: run.checks };
}

/** The pass of a check waits for the line that says what it answers. */
function testsEnded(run: Run, line: TestsEnded & Line): Run {
  if (run.tests?.started.tests !== line.tests || run.tests.ended) throw impossible(run, line);
  const { scope, names } = run.tests.started;
  if (scope === "complete") return { ...run, tests: null, complete: line };
  if (scope === "sample") return { ...run, tests: null, sample: { name: names[0] ?? "", ended: line } };
  return { ...run, tests: { ...run.tests, ended: line } };
}

export function stateAfter(lines: readonly Line[]): Run | null {
  return lines.reduce<Run | null>((run, line) => evolve(run, line), null);
}

function moved(run: Run, change: StateLine, line: Line): Run {
  if (change.from !== run.state || isOver(run)) throw impossible(run, line);
  const reason = change.to === "given-up" ? (change.subject ?? "") : null;
  return { ...run, state: change.to, phase: change.phase ?? run.phase, reason };
}

const impossible = (run: Run, line: Line): Error =>
  new Error(
    `line ${line.n}: ${line.kind} is impossible while the run is ${run.state}, ${run.phase ?? "no phase"}`,
  );
