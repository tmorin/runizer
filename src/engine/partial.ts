// A pass of the tests that the change can break, and what it leaves to the next complete one (CG-A5, CG-A6).
import { relative } from "node:path";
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
  { top, journal }: { readonly top: string; readonly journal: Read },
  run: Run,
  results: Results,
  checks: readonly string[],
  mark: string,
) {
  const whole = lastWhole(journal, run);
  if (!whole) throw new Error("the tests that a change can break, and no pass of all of them");
  const { samples, failed, slowest } = whole;
  const suites = run.created.settings.test;
  const most_ms = longest(run);
  const paths = run.changed?.files.map((one) => one.path) ?? [];
  const names = touchedTests({
    checks,
    failed,
    // The project says it better, if it does for all its suites.
    planned: suites.every((one) => one.related) ? [] : (workOf(results)?.fields.partial ?? []).map(nameOf),
    changed: await textsOf(top, run),
    names: whole.names,
    slowest,
  });
  const work_ms = linesOf(journal.read().lines, run).reduce(
    (sum, one) => sum + (one.kind === "launch-ended" ? one.figures.duration_ms : 0),
    0,
  );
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
  // Nothing was seen: a project that is not built any more would say as little.
  const none = [...wholes, ...alone.flat()].every(
    (one) => !one || one.passed.length + one.failed.length === 0,
  );
  const lost: string[] = [];
  for (const name of none ? samples.filter(Boolean) : []) {
    await look(name);
    if (!suites.some((_, index) => isSeenIn(index, name))) lost.push(name);
  }
  const ran = suites.map((_, index) => joined(wholes[index] ?? null, alone[index] ?? []));
  const why = lost.length > 0 ? `no test is seen any more, not even: ${lost.join(", ")}` : null;
  return {
    ran,
    why,
    left,
    unnamed,
    samples,
    asked: names.map((one) => one.name).filter((one) => ![...left, ...unnamed].includes(one)),
  };
}
