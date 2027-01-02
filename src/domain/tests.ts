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
  /** The last one, on these files too, of the tests that the change can break only (CG-A5). */
  readonly partial: TestsEnded | null;
  readonly sample: { readonly names: readonly string[]; readonly ended: TestsEnded } | null;
  /** The tests that were not green before the work: red twice on the same files, or once only (CG-A7). `null`: not seen yet. */
  readonly known: Known | null;
  /** Newly red once, and green where the work began, or in a pass since: not looked at there again (CG-A9). */
  readonly green_before: readonly string[];
  /** The last complete pass that proved something, whatever changed since. */
  readonly whole: Whole | null;
  /** What each check, or each criterion of a wave, answered on the files as they are (CG-8B). */
  readonly checks: Readonly<Record<string, LineOf<"checked">["answer"]>>;
}
export type Known = NonNullable<LineOf<"tests-ended">["known"]>;
/** `known`: what is not green, those repaired since left out; `at_ms`: how long the agents had worked then (CG-A1). */
export interface Whole {
  readonly pass: TestsEnded;
  readonly known: Known;
  readonly at_ms: number;
}
export const UNTESTED: Tested = {
  passes: 0,
  tests: null,
  complete: null,
  partial: null,
  sample: null,
  known: null,
  green_before: [],
  whole: null,
  checks: {},
};

/** The name of the pass that a work before made, in this one. */
export const PASS_BEFORE = "P0";
export function passOfBefore({ tests }: Common["created"]): TestsEnded | null {
  if (!tests) return null;
  const { worked_ms: _, ...pass } = tests;
  return { ...{ kind: "tests-ended", tests: PASS_BEFORE, exit: 0, seen: [], problem: null }, ...pass };
}
/** It begins from what the last work knew; its pass holds only for the same files (CG-A3, CG-A4). */
export function testedBefore(created: Common["created"]): Tested {
  const pass = passOfBefore(created);
  if (!pass) return UNTESTED;
  const { known = null, files } = pass;
  const whole = known && { pass, known, at_ms: 0 };
  return { ...UNTESTED, known, whole, complete: files === created.files ? pass : null };
}

/** What is left of it after a pass: one that was repaired counts like any other from then on. */
export const stillKnown = (state: Pick<Tested, "known" | "complete" | "partial">): Known | null =>
  state.known && {
    ...state.known,
    red: state.known.red.filter((name) => !lastSeen(state)?.fixed?.includes(name)),
  };
/** What the tests say of the files as they are: all of them, or those that the change can break. */
export const lastSeen = ({ complete, partial }: Pick<Tested, "complete" | "partial">) => complete ?? partial;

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
  if (scope === "complete" || scope === "partial") {
    const { red = [], green = [] } = line.before ?? {};
    const known = line.known ?? (state.known && { ...state.known, red: [...state.known.red, ...red] });
    const green_before = [...state.green_before, ...green];
    const seen = scope === "partial" ? { partial: line } : { complete: line, partial: null };
    const now = { ...state, tests: null, known, green_before, ...seen };
    // One that broke at once says nothing of how long they take.
    const good = scope === "complete" && line.problem === null;
    const last = good ? { pass: line, at_ms: state.worked_ms } : state.whole;
    const left = stillKnown(now);
    return { ...now, whole: last && left && { ...last, known: left } };
  }
  if (scope === "sample") {
    const tried = { ...state, tests: null, sample: { names, ended: line } };
    if (isShown(tried) || !state.created.tests) return tried;
    // What was remembered does not hold here: all begins as if nothing was.
    const { tests: _, ...created } = state.created;
    return { ...state, ...UNTESTED, passes: state.passes, created };
  }
  return { ...state, tests: { ...state.tests, ended: line } };
}

/**
 * After a stop, the launch and the pass without an end were cut, and are done again (CG-90). After a cut, a launch is
 * done again if it was not compared either, ended or not (FM-52).
 */
export function goneOn<S extends Common & Tested>(
  state: S,
  { after, others, commits, limit }: LineOf<"resumed">,
): S {
  const { launch, tests } = state;
  return {
    ...state,
    ...(limit ? { limit: limit.total } : {}),
    launch: launch && {
      ...{
        ...launch,
        // The retry for a harness is Runizer's own, not a `start` (CG-16).
        silences: launch.ended?.ended === "unavailable" ? launch.silences : 0,
        cut: launch.cut || (!launch.changed && (!launch.ended || after === "cut")),
      },
      started: { ...launch.started, restore: others?.restore ?? launch.started.restore },
    },
    tests: tests && !tests.ended ? null : tests,
    // Nobody knows what they reach: the next pass is complete (CG-A3).
    ...(commits ? { stands_on: commits.to, whole: null } : {}),
  };
}

const MINUTE = 60_000;
/** A launch of an agent that completes no step for this long is stopped (CG-16). */
export const SILENT_MS = 30 * MINUTE;
/** One command of tests is stopped after this time (CG-AG): it would never end. One suite, or one test, takes no more than
 * a whole pass. */
export function longest({ whole }: Pick<Tested, "whole">): number {
  if (!whole) return 120 * MINUTE;
  const { duration_ms: lasted_ms } = whole.pass;
  if (lasted_ms * 3 < 10 * MINUTE) return 10 * MINUTE;
  return lasted_ms * 3;
}
/** While a tool of an agent runs: the limit of the tests, never less than that of a silence (CG-16). */
export function longestTool(state: Pick<Tested, "whole">): number {
  const tests_ms = longest(state);
  return tests_ms > SILENT_MS ? tests_ms : SILENT_MS;
}
export const wasStopped = (command: string, most_ms: number): string =>
  `stopped after ${(most_ms - (most_ms % MINUTE)) / MINUTE} min, as it did not end: ${command}`;

/** Without `share`, in the settings: a fifth of the time at most goes to complete passes. */
const SHARE = 20;
/** The clock, since the last complete pass that proved something (CG-A1), has come to `most`, or before it to what the settings say, or no duration is known: all the tests are run (CG-A3). */
export function isDue({ whole, worked_ms, created }: Common & Tested, most = CLOSING): boolean {
  if (!whole) return true;
  const [given = SHARE] = created.settings.test
    .flatMap((one) => one.share ?? [])
    .toSorted((one, other) => one - other);
  const limit = 100 / given - 1;
  return [limit, most].some((one) => worked_ms - whole.at_ms >= one * whole.pass.duration_ms);
}
/** At a closing, and for a change that reaches nobody knows where. */
const CLOSING = 1;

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

/** The tests can be believed, and one can be run alone: seen before any token is spent. */
export function beforeWork(state: Common & Tested): LoopAction | TestAction | null {
  const { complete, sample, known, created } = state;
  const stop = (why: string, subject: string) => write(stopped(state, why, subject));
  if (!complete && !known) return tests(state, "complete");
  if (complete?.problem) return stop("project-not-ready", `before any change, ${complete.problem}`);
  if (!sample) return tests(state, "sample", (complete ?? created.tests)?.samples);
  if (sample.ended.problem) return stop("one-test-not-run", sample.ended.problem);
  // One for each suite: each has its own way to run one test.
  if (isShown(state)) return null;
  const named = sample.names.filter(Boolean);
  const missing = named.filter((name) => !sample.ended.seen.includes(name));
  const tried = `test.one does not show the test it is asked for; tried with: ${(missing.length > 0 ? missing : named).join(", ")}`;
  return stop("one-test-not-seen", tried);
}

/** Nothing can be made here, and the command is not at fault. */
export const isNotReady = ({ complete }: Tested): boolean => complete?.problem?.startsWith(TOO_MANY) ?? false;

/** The command works here: its tests may be red. */
export const isTried = (state: Tested): boolean => isNotReady(state) || isShown(state);
export const isShown = ({ sample }: Tested): boolean =>
  sample !== null &&
  !sample.ended.problem &&
  // CG-AE: "" stands for a suite with no test that can be run alone.
  sample.ended.seen.length === sample.names.filter(Boolean).length;

/** What a complete pass says of one test: at the end of a wave, a red one of this name is enough to refuse it. */
export function saidBy(pass: unknown, name: string, at_the_end: boolean): LineOf<"checked">["answer"] {
  const passed = passedIn(pass);
  const seen = passed.includes(name);
  if (!at_the_end) return seen ? "already-true" : "not-yet";
  const { failed } = failedIn(pass);
  if (passed.length + failed.length === 0) return "cannot-tell";
  return seen && !failed.includes(name) ? "yes" : "no";
}

/** `vain`: at the end of a wave, nobody has accepted this proof (WV-90). */
export const answeredBy = (
  { id, test }: Check,
  answer: LineOf<"checked">["answer"],
  vain: boolean,
): LineOf<"checked"> => ({
  ...{ kind: "checked", check: id },
  ...(vain && answer === "yes"
    ? { answer: "cannot-tell", proof: "its test passes, but no run that promises it is done" }
    : { answer, proof: `test: ${test}` }),
});

/** What a test answers, with the name that the runner knows. */
export interface Check {
  readonly id: string;
  readonly test: string;
  readonly name: string;
}
export const seenByTest = (all: readonly (Named & { readonly see: See })[]): Check[] =>
  all.flatMap(({ id, see }) => ("test" in see ? [{ id, test: see.test, name: nameOf(see.test) }] : []));

/** The first that nothing was said of yet is looked for in the last complete pass; without one on these files, it is run alone (RN-11).
 * `isVain`: at a closing, that nothing blocks (WV-91). */
export function lookUp(
  state: Common & Tested,
  all: readonly Check[],
  isVain?: (id: string) => boolean,
): LoopAction | TestAction | null {
  const { complete, checks, tests: now } = state;
  const next = all.find((one) => !checks[one.id]);
  if (!next) return null;
  if (complete) return { do: "look-up", check: next, tests: complete.tests };
  if (!now?.ended) return tests(state, "check", [next.name]);
  const { problem, seen } = now.ended;
  const there = seen.includes(next.name);
  if (isVain) return write(answeredBy(next, problem ? "cannot-tell" : there ? "yes" : "no", isVain(next.id)));
  if (problem) return write(stopped(state, "check-not-run", `${next.id}: ${problem}`));
  return write(answeredBy(next, there ? "already-true" : "not-yet", false));
}

export interface TestsSeen {
  /** `null`: stopped, or never started. */
  readonly exit: number | null;
  readonly passed: readonly string[];
  readonly failed: readonly string[];
  /** Left aside by the runner: neither passed nor failed. */
  readonly skipped?: readonly string[];
  /** The durations that the report gives (CG-AH). */
  readonly slowest?: readonly Timed[];
  /** The report was written. */
  readonly reported: boolean;
  /** It did not end: said in words, with its command. */
  readonly stopped?: string;
  /** The end of the output, for the human. */
  readonly words: string;
}

/** What several files, or several suites, say of the tests: a name that is red in one of them did not pass, and is there as
 * many times as it is red. */
export function together(all: readonly Pick<TestsSeen, "passed" | "failed" | "skipped" | "slowest">[]) {
  const failed = all.flatMap((one) => one.failed);
  const red = new Set(failed);
  const passed = new Set(all.flatMap((one) => one.passed));
  const slowest = slowestOf(all.flatMap((one) => one.slowest ?? []));
  const skipped = [...new Set(all.flatMap((one) => one.skipped ?? []))];
  return {
    passed: [...passed].filter((name) => !red.has(name)),
    failed,
    ...(skipped.length > 0 ? { skipped } : {}),
    ...(slowest.length > 0 ? { slowest } : {}),
  };
}

type Timed = NonNullable<LineOf<"tests-ended">["slowest"]>[number];
/** Each name once, with its longest. */
function slowestOf(all: readonly Timed[]): Timed[] {
  const found = new Map<string, number>();
  for (const { name, duration_ms } of all.toSorted((one, other) => other.duration_ms - one.duration_ms)) {
    if (!found.has(name)) found.set(name, duration_ms);
  }
  return [...found].map(([name, duration_ms]) => ({ name, duration_ms }));
}

/** A few, that a human can act on. Cut as they go in the journal, only once its places are hidden: a path cut in two is no longer seen. By whole characters. */
export const shortNames = (slowest: readonly Timed[] | undefined): Timed[] | undefined =>
  slowest?.slice(0, 3).map(({ name, duration_ms }) => ({
    name: shortName(name),
    duration_ms,
  }));

const shortName = (name: string): string => [...name].slice(0, 200).join("").toWellFormed();

/** `see.test` is "<file> › <name>": the runner knows the name (spec-06, section 8). */
export function nameOf(test: string): string {
  const [first = "", ...rest] = test.split(" › ");
  return rest.length === 0 ? first : rest.join(" › ");
}

/** The names of the first list that are not in the second, each counted: a second test of the same name is another test. */
const beyond = (names: readonly string[], others: readonly string[]): string[] => {
  const left = [...others];
  return names.filter((name) => {
    const at = left.indexOf(name);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
};

/** What two passes on the same files say, the second made because the first had red ones (CG-A7). */
export function twice(first: TestsSeen, second: TestsSeen): TestsSeen & { readonly known: Known } {
  if (whyNotGreen(second) !== null) return { ...second, known: { red: [], unstable: [] } };
  const once = beyond(first.failed, second.failed);
  const red = beyond(first.failed, once);
  const unstable = [...once, ...beyond(second.failed, first.failed)];
  const failed = [...red, ...unstable];
  const passed = [...new Set([...first.passed, ...second.passed])].filter((name) => !failed.includes(name));
  return { ...first, passed, failed, known: { red, unstable } };
}

/** The project or the machine is not ready, and the command is not at fault. */
const TOO_MANY = "too many tests are red";
const firstOnes = (names: readonly string[]): string => [...new Set(names)].slice(0, 5).join(", ");
/** Beyond, nobody would read their names. */
const MOST_KNOWN = 1000;
export const tooMany = ({ red, unstable }: Known): string | null =>
  red.length + unstable.length > MOST_KNOWN
    ? `${TOO_MANY}: ${red.length}, and ${unstable.length} unstable, ${MOST_KNOWN} in all at most: ${firstOnes([...red, ...unstable])}…`
    : null;

/** Of all the suites: what was not green before the work does not count (CG-A9). */
export const newNames = (failed: readonly string[], { red, unstable }: Known): string[] =>
  beyond(failed, [...red, ...unstable]);
/** Those of `names` that are red as well where the work began, and not already on the list; then the others. */
export function apart(names: readonly string[], there: readonly string[], known: Known) {
  const green = beyond(names, newNames(there, known));
  return { red: beyond(names, green), green };
}
export function newlyRed(failed: readonly string[], known: Known) {
  const names = newNames(failed, known);
  if (names.length === 0) return null;
  return { why: `tests are red: ${firstOnes(names)}`, newly: someNames(names) };
}
/** Ten names of tests at most, then how many more: `raw/` has them all. */
export const someNames = (names: readonly string[]): string[] => [
  ...names.slice(0, 10).map(shortName),
  ...(names.length > 10 ? [`and ${names.length - 10} more`] : []),
];

/** Of all of them, never of the first ones only: they are counted (CG-AB). */
export const missedSeen = (names: readonly string[]): Pick<TestsEnded, "missed"> =>
  names.length > 0 ? { missed: { count: names.length, names: someNames(names) } } : {};

/** What a partial pass did not look for: nobody knows how these tests are, nor if they are still there. */
export function leftSaid(
  { left = [], unnamed = [] }: Pick<TestsEnded, "left" | "unnamed">,
  shown: (name: string) => string,
): string {
  const each = [
    ...(left.length > 0 ? [`too slow for this pass: ${left.map(shown).join(", ")}`] : []),
    ...(unnamed.length > 0
      ? [`with a name that no command may be given: ${unnamed.map(shown).join(", ")}`]
      : []),
  ];
  return each.length > 0
    ? ` Not looked for in every suite, and left to the next complete pass, so they may be red, skipped or gone: ${each.join("; ")}.`
    : "";
}

/** Why a complete pass of one suite proves nothing, or nothing; its red tests are looked at apart. The words of the command
 * stay on the machine (FM-09). */
export function whyNotGreen(seen: TestsSeen): string | null {
  const { exit, passed, failed, reported } = seen;
  const not_run = whyNotRun(seen);
  if (not_run) return not_run;
  if (!reported) return "the test command wrote no report";
  if (passed.length === 0 && failed.length > 0) return `${TOO_MANY}: none passes, ${firstOnes(failed)}`;
  if (exit !== 0 && failed.length === 0) return brokeDown(exit);
  return whyCrashed(seen) ?? (passed.length === 0 ? "the report names no test" : null);
}
const whyNotRun = ({ exit, stopped }: TestsSeen): string | null =>
  stopped ?? (exit === null || exit === 126 || exit === 127 ? "the test command cannot run" : null);
const brokeDown = (exit: number | null) => `the test command ends with ${exit}, and no red test says why`;
/** From 128, it broke down: red tests do not explain it. */
export const whyCrashed = ({ exit }: TestsSeen): string | null =>
  exit !== null && exit >= 128 ? brokeDown(exit) : null;
/** The same of a command that runs some of the tests: all may be red, and none may be touched. */
export const whyNotTouched = (seen: TestsSeen): string | null =>
  whyNotRun(seen) ??
  whyCrashed(seen) ??
  (seen.exit !== 0 && seen.failed.length === 0 ? brokeDown(seen.exit) : null) ??
  (seen.reported ? null : "`related` or `fast` wrote no report");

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

/** An unstable test proves nothing, whatever it says at the end (CG-A7). */
export const namesUnstable = (
  all: readonly (Named & { readonly see: See })[],
  known: Known | null,
): string[] =>
  all.flatMap(({ id, see }) =>
    "test" in see && known?.unstable.includes(nameOf(see.test))
      ? [
          `${id}: see.test: ${JSON.stringify(nameOf(see.test))} is red, then green, on the same files: it proves nothing. Name another test, or a reading`,
        ]
      : [],
  );

/** The tests named by a criterion or a check that no command may be given. */
export const namesRefused = (all: readonly (Named & { readonly see: See })[]): string[] =>
  all
    .filter(({ see }) => "test" in see && !SPEAKABLE.test(nameOf(see.test)))
    .map(
      ({ id }) =>
        `${id}: see.test: a name starts with a letter or a figure, and holds only letters, figures, spaces and _ . , : / = @ % -`,
    );

/** One known test, by which the way to run one test is tried: a name of plain words, if there is one; "" if none may be given. */
export const sampleOf = (passed: readonly string[]): string =>
  passed.find((name) => /^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u.test(name)) ??
  passed.find((name) => SPEAKABLE.test(name)) ??
  "";
