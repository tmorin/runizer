// What a pass of the tests says (CG-A0): a test is seen only if its name is among those that passed.
import { failedIn, passedIn } from "./json.ts";
import type { Line, LineOf } from "./line.ts";
import { type Common, impossible, type LoopAction, stopped, write } from "./loop.ts";
import type { Named, See } from "./statements.ts";

type TestsEnded = LineOf<"tests-ended">;
/** The part of the state that says what the tests showed, for a run and for a wave. */
export interface Tested {
  /** How many passes of tests there were. */
  readonly passes: number;
  readonly tests: { readonly started: LineOf<"tests-started">; readonly ended: TestsEnded | null } | null;
  /** The last complete pass on the files as they are, and the try of the way to run one test. */
  readonly complete: TestsEnded | null;
  readonly sample: { readonly names: readonly string[]; readonly ended: TestsEnded } | null;
  /** How long the last complete pass that proved something took, whatever changed since. */
  readonly lasted_ms: number | null;
  /** What each check, or each criterion of a wave, answered on the files as they are (CG-8B). */
  readonly checks: Readonly<Record<string, LineOf<"checked">["answer"]>>;
}
export const UNTESTED: Tested = {
  passes: 0,
  tests: null,
  complete: null,
  sample: null,
  lasted_ms: null,
  checks: {},
};

const TEST_KINDS = ["tests-started", "tests-ended"] as const;
type TestsLine = Extract<Line, { kind: (typeof TEST_KINDS)[number] }>;
export const isOfTests = (line: Line): line is TestsLine => TEST_KINDS.some((kind) => kind === line.kind);

/** The pass of a check waits for the line that says what it answers. */
export function evolveTests<S extends Common & Tested>(state: S, line: TestsLine): S {
  if (line.kind === "tests-started") {
    if (state.tests || state.launch || line.tests !== `P${state.passes + 1}`) throw impossible(state, line);
    return { ...state, passes: state.passes + 1, tests: { started: line, ended: null } };
  }
  if (state.tests?.started.tests !== line.tests || state.tests.ended) throw impossible(state, line);
  const { scope, names } = state.tests.started;
  if (scope === "complete") {
    // One that broke at once says nothing of how long they take.
    const lasted_ms = line.problem === null ? line.duration_ms : state.lasted_ms;
    return { ...state, tests: null, complete: line, lasted_ms };
  }
  if (scope === "sample") return { ...state, tests: null, sample: { names, ended: line } };
  return { ...state, tests: { ...state.tests, ended: line } };
}

const MINUTE = 60_000;
/** One command of tests is stopped after this time (CG-AG): it would never end. One suite, or one test, takes no more than
 * a whole pass. */
export function longest({ lasted_ms }: Pick<Tested, "lasted_ms">): number {
  if (lasted_ms === null) return 120 * MINUTE;
  if (lasted_ms * 3 < 10 * MINUTE) return 10 * MINUTE;
  return lasted_ms * 3;
}
export const wasStopped = (command: string, most_ms: number): string =>
  `stopped after ${(most_ms - (most_ms % MINUTE)) / MINUTE} min, as it did not end: ${command}`;

export type TestAction =
  | {
      readonly do: "test";
      readonly tests: string;
      readonly scope: LineOf<"tests-started">["scope"];
      readonly names: readonly string[];
    }
  /** Says if the test of a check was among those that passed in this complete pass: none is run for it (RN-11). */
  | { readonly do: "look-up"; readonly check: Check; readonly tests: string };

export const tests = (
  { passes }: Tested,
  scope: LineOf<"tests-started">["scope"],
  names: readonly string[] = [],
): TestAction => ({ do: "test", tests: `P${passes + 1}`, scope, names });

/** The tests are green, and one can be run alone: seen before any token is spent. */
export function beforeWork(state: Common & Tested): LoopAction | TestAction | null {
  const { complete, sample } = state;
  const stop = (why: string, subject: string) => write(stopped(state, why, subject));
  if (!complete) return tests(state, "complete");
  if (complete.problem) return stop("tests-not-green", `before any change, ${complete.problem}`);
  if (!sample) return tests(state, "sample", complete.samples);
  if (sample.ended.problem) return stop("one-test-not-run", sample.ended.problem);
  // One for each suite: each has its own way to run one test.
  if (isTried(state)) return null;
  const missing = sample.names.filter((name) => !sample.ended.seen.includes(name));
  const tried = `test.one does not show the test it is asked for; tried with: ${(missing.length > 0 ? missing : sample.names).join(", ")}`;
  return stop("one-test-not-seen", tried);
}

/** The command works here: its tests may be red. */
export const isTried = ({ complete, sample }: Tested): boolean =>
  (complete?.failed ?? 0) > 0 ||
  (sample !== null && !sample.ended.problem && sample.ended.seen.length === sample.names.length);

/** What a complete pass says of one test: at the end of a wave, a red one of this name is enough to refuse it. */
export function saidBy(pass: unknown, name: string, at_the_end: boolean): LineOf<"checked">["answer"] {
  const passed = passedIn(pass);
  const seen = passed.includes(name);
  if (!at_the_end) return seen ? "already-true" : "not-yet";
  const { failed } = failedIn(pass);
  if (passed.length + failed.length === 0) return "cannot-tell";
  return seen && !failed.includes(name) ? "yes" : "no";
}

/** What a test answers, with the name that the runner knows. */
export interface Check {
  readonly id: string;
  readonly test: string;
  readonly name: string;
}
export const seenByTest = (all: readonly (Named & { readonly see: See })[]): Check[] =>
  all.flatMap(({ id, see }) => ("test" in see ? [{ id, test: see.test, name: nameOf(see.test) }] : []));

/** The first that nothing was said of yet is looked for in the last complete pass. */
export function lookUp({ complete, checks }: Tested, all: readonly Check[]): TestAction | null {
  const next = all.find((one) => !checks[one.id]);
  return next && complete ? { do: "look-up", check: next, tests: complete.tests } : null;
}

export interface TestsSeen {
  /** `null`: stopped, or never started. */
  readonly exit: number | null;
  readonly passed: readonly string[];
  readonly failed: readonly string[];
  /** The report was written. */
  readonly reported: boolean;
  /** It did not end: said in words, with its command. */
  readonly stopped?: string;
  /** The end of the output, for the human. */
  readonly words: string;
}

/** What several files, or several suites, say of the tests: a name that is red in one of them did not pass. */
export function together(all: readonly Pick<TestsSeen, "passed" | "failed">[]) {
  const failed = new Set(all.flatMap((one) => one.failed));
  const passed = new Set(all.flatMap((one) => one.passed));
  return { passed: [...passed].filter((name) => !failed.has(name)), failed: [...failed] };
}

/** `see.test` is "<file> › <name>": the runner knows the name (spec-06, section 8). */
export function nameOf(test: string): string {
  const [first = "", ...rest] = test.split(" › ");
  return rest.length === 0 ? first : rest.join(" › ");
}

/** The words of the command stay on the machine (FM-09). Why all the tests cannot be the departure of a run, or nothing. */
export function whyNotGreen({ exit, passed, failed, reported, stopped }: TestsSeen): string | null {
  if (stopped) return stopped;
  if (exit === null || exit === 126 || exit === 127) return "the test command cannot run";
  if (!reported) return "the test command wrote no report";
  if (failed.length > 0) return `tests are red: ${failed.slice(0, 5).join(", ")}`;
  if (exit !== 0) return `the test command ends with ${exit}, and no test failed`;
  return passed.length === 0 ? "the report names no test" : null;
}

/** A name that no project has. */
export const ABSENT = "runizer looks for a test that does not exist";
/** Some runners say that a name they do not know has passed: a check would be proved before the work is done. */
export const whyNotAbsent = ({ passed, stopped }: TestsSeen): string | null =>
  stopped ??
  (passed.includes(ABSENT)
    ? "the command for one test says that a test that does not exist has passed"
    : null);

/** Why one named test could not be looked for, or nothing. That it is absent, or fails, is an answer. */
export function whyNotSeen({ exit, stopped }: TestsSeen): string | null {
  if (stopped) return stopped;
  return exit === null || exit === 126 || exit === 127 ? "the command for one test cannot run" : null;
}

/**
 * A name that may be given to a command: an agent wrote it. Quotes protect it from the shell, but not from
 * what the shell starts, which may read it a second time, as a pattern for `+`; and a hyphen in front would make it an option.
 */
export const SPEAKABLE = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} _.,:/=@%›-]*$/u;

/** The tests named by a criterion or a check that no command may be given. */
export const namesRefused = (all: readonly (Named & { readonly see: See })[]): string[] =>
  all
    .filter(({ see }) => "test" in see && !SPEAKABLE.test(nameOf(see.test)))
    .map(
      ({ id }) =>
        `${id}: see.test: a name starts with a letter or a figure, and holds only letters, figures, spaces and _ . , : / = @ % -`,
    );

/** One known test, by which the way to run one test is tried: a name of plain words, if there is one. */
export const sampleOf = (passed: readonly string[]): string =>
  passed.find((name) => /^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u.test(name)) ??
  passed.find((name) => SPEAKABLE.test(name)) ??
  "";
