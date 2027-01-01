// A pass of the tests that the change can break, and what it leaves to the next complete one (CG-A5, CG-A6).
import { join, relative } from "node:path";
import {
  linesOf,
  longest,
  nameOf,
  namesOfPass,
  newNames,
  passOfBefore,
  type Results,
  type Run,
  type State,
  type TestsSeen,
  together,
  touchedTests,
  whyCrashed,
  whyNotSeen,
  whyNotTouched,
  workOf,
} from "../domain/index.ts";
import { isFile } from "../files/index.ts";
import type { Journal } from "../journal/index.ts";
import { stopwatch } from "../process/index.ts";
import { runSuite, runTests, withFiles } from "../shell/index.ts";
import { textAt } from "../workspace/index.ts";

type Read = Pick<Journal, "raw" | "read">;
/** The last pass of all the tests that names some; the names that it gave, or one since; what failed in them. */
function lastWhole(journal: Read, { created, known }: State) {
  const { lines } = journal.read();
  const at = lines.findLastIndex(
    (one) => one.kind === "tests-ended" && one.samples !== undefined && one.passed > 0,
  );
  const found = lines[at];
  const pass = found?.kind === "tests-ended" ? found : passOfBefore(created);
  if (!pass) return null;
  const since = lines.slice(at + 1).flatMap((one) => (one.kind === "tests-ended" ? [one] : []));
  const all = [pass, ...since.filter((one) => one.passed + one.failed > 0)].map((one) =>
    namesOfPass(journal.raw(one.tests)),
  );
  return {
    names: [...new Set(all.flatMap((one) => [...one.passed, ...one.failed, ...one.skipped]))],
    slowest: all[0]?.slowest ?? [],
    samples: pass.samples ?? [],
    // Counted in each: a second red test of a name to repair is another test (CG-A9).
    failed: all.flatMap((one) => newNames(one.failed, known ?? { red: [], unstable: [] })),
  };
}
/** The names that an agent may give (CG-A5). */
export function namesKnown(journal: Read, state: State): string[] | undefined {
  return lastWhole(journal, state)?.names;
}

async function textsOf(top: string, { began, changed }: Run) {
  if (!began || !changed) return [];
  const { restore } = began;
  return Promise.all(
    changed.files.map(async ({ path, how }) => ({
      old: how === "added" ? "" : await textAt(top, restore, path),
      now: how === "removed" ? "" : await textAt(top, changed.after, path),
    })),
  );
}

type Touched = Awaited<ReturnType<typeof touchedBy>>;
/** What a partial pass will look for by name, and how long the work of the run, and the tests tried first, lasted. */
export async function touchedBy(
  { top, journal }: { readonly top: string; readonly journal: Read },
  run: Run,
  results: Results,
  checks: readonly string[],
) {
  const whole = lastWhole(journal, run);
  if (!whole) throw new Error("the tests that a change can break, and no pass of all of them");
  const { samples, failed, slowest } = whole;
  const names = touchedTests({
    checks,
    failed,
    // The project says it better, if it does for all its suites.
    planned: run.created.settings.test.every((one) => one.related)
      ? []
      : (workOf(results)?.fields.partial ?? []).map(nameOf),
    changed: await textsOf(top, run),
    names: whole.names,
    slowest,
  });
  const work_ms = linesOf(journal.read().lines, run).reduce(
    (sum, one) => sum + (one.kind === "launch-ended" ? one.figures.duration_ms : 0),
    0,
  );
  const tried_ms = slowest
    .filter((one) => run.sample?.names.includes(one.name))
    .reduce((sum, one) => sum + one.duration_ms, 0);
  return { names, samples, work_ms, tried_ms };
}

/**
 * One by one, the tests would last as long as all of them, that prove more (CG-A3): with what a command takes to start, as
 * the try of the way to run one test showed. How long `related` lasts, nobody knows before it.
 */
export function lastsAsLong({ whole, sample, created }: Run, { names, work_ms, tried_ms }: Touched): boolean {
  const { test } = created.settings;
  if (!whole || !sample || test.some((one) => one.related)) return false;
  // The try has looked for a name that does not exist too, in each suite.
  const commands = sample.names.filter(Boolean).length + test.length;
  const start_ms = Math.max(0, sample.ended.duration_ms - tried_ms) / commands;
  let all_ms = 0;
  for (const { lasts_ms, speakable, always } of names)
    if (always || (speakable && all_ms + lasts_ms <= work_ms)) all_ms += start_ms * test.length + lasts_ms;
  return all_ms >= whole.pass.duration_ms;
}

type Part = TestsSeen & { readonly why: string | null };
/** What the commands of one suite showed: a name that several of them ran is red once. */
function joined(whole: Part | null, alone: readonly Part[]): Part {
  const all = [...(whole ? [whole] : []), ...alone];
  const red = whole?.failed ?? [];
  const more = new Set(alone.flatMap((one) => one.failed).filter((name) => !red.includes(name)));
  const bad = all.find((one) => one.why) ?? all.find((one) => one.failed.length > 0);
  return {
    ...together([...all.map((one) => ({ ...one, failed: [] })), { passed: [], failed: [...red, ...more] }]),
    ...{ exit: bad ? bad.exit : 0, reported: true, words: bad?.words ?? "", why: bad?.why ?? null },
    ...(bad?.stopped ? { stopped: bad.stopped } : {}),
  };
}

/**
 * For each suite, `related` whole; without it, `fast`, then each test by its name. Once the pass has lasted as long as the
 * work of the run, the slowest are left, but those of its checks. `samples`: a test of each suite that was green before.
 */
export async function runTouched(
  { top }: { readonly top: string },
  run: Run,
  { names, samples, work_ms }: Touched,
  mark: string,
) {
  const suites = run.created.settings.test;
  const most_ms = longest(run);
  const paths = run.changed?.files.map((one) => one.path) ?? [];
  const elapsed = stopwatch();
  const wholes: (Part | null)[] = [];
  for (const suite of suites) {
    const files = paths.map((path) => relative(suite.in, path));
    const command = suite.related ? files.length > 0 && withFiles(suite.related, files) : suite.fast;
    const seen = command ? await runSuite(top, suite, command, mark, most_ms) : null;
    wholes.push(seen && { ...seen, why: whyNotTouched(seen) });
  }
  const alone: Part[][] = suites.map(() => []);
  // Each suite may have its own test of this name, and one of them be red (CG-A9).
  const isSeenIn = (index: number, name: string) =>
    [wholes[index], ...(alone[index] ?? [])].some(
      (one) => one?.passed.includes(name) || one?.failed.includes(name),
    );
  const look = async (name: string) => {
    for (const [index, suite] of suites.entries()) {
      if (isSeenIn(index, name)) continue;
      const seen = await runTests(top, suite, name, mark, most_ms);
      // Some runners say that all the others are left aside.
      const skipped = seen.skipped?.filter((one) => one === name) ?? [];
      alone[index]?.push({ ...seen, skipped, why: whyNotSeen(seen) ?? whyCrashed(seen) });
    }
  };
  const left: string[] = [];
  const unnamed: string[] = [];
  for (const { name, lasts_ms, speakable, always } of names) {
    if (suites.every((_, index) => isSeenIn(index, name))) continue;
    if (!speakable && !always) unnamed.push(name);
    else if (!always && elapsed() + lasts_ms > work_ms) left.push(name);
    else await look(name);
  }
  // Asked for one name, some runners show each file without it as a test passed. A check of the run is a test.
  const checks = names.filter((one) => one.always).map((one) => one.name);
  const isOnlyFile = (index: number, name: string) =>
    !checks.includes(name) && isFile(join(top, suites[index]?.in ?? "", name));
  // Nothing looked for was seen: a project that is not built any more would say as little, or show its files only.
  const none =
    wholes.every((one) => !one || one.passed.length + one.failed.length === 0) &&
    !names.some(({ name }) => suites.some((_, index) => isSeenIn(index, name) && !isOnlyFile(index, name)));
  const lost: string[] = [];
  for (const name of none ? samples.filter(Boolean) : []) {
    await look(name);
    if (!suites.some((_, index) => isSeenIn(index, name))) lost.push(name);
  }
  const ran = suites.map((_, index) => joined(wholes[index] ?? null, alone[index] ?? []));
  const beside = suites.flatMap((suite, index) =>
    [...new Set(alone[index]?.flatMap((one) => one.passed))]
      .filter((name) => !wholes[index]?.passed.includes(name) && isOnlyFile(index, name))
      .map((name) => ({ name, file: join(suite.in, name) })),
  );
  const why = lost.length > 0 ? `no test is seen any more, not even: ${lost.join(", ")}` : null;
  return {
    ran,
    why,
    left,
    unnamed,
    beside,
    samples,
    asked: names.map((one) => one.name).filter((one) => ![...left, ...unnamed].includes(one)),
  };
}
