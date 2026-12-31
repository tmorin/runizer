// What the human is told of the test command that they did not give (CG-A0).
import {
  isOver,
  isTried,
  type Line,
  type LineOf,
  linesOf,
  owed,
  PASS_BEFORE,
  passOfBefore,
  type Results,
  type Run,
  type State,
} from "../domain/index.ts";
import { code, seconds, section, shown, told } from "./words.ts";

/** How to give it, when the search found nothing that works. */
export function toSettle(work: State): string[] {
  const given = work.created.settings.test.length > 0 && !work.accepted["test-command"];
  if (given || isTried(work) || !isOver(work)) return [];
  return [
    "Without a test command that works, no work begins. To give it yourself, in `.runizer/settings.yaml`:",
    "",
    "    repos:",
    "      main:",
    "        path: .",
    "        test:",
    '          - run: "the command of all the tests"',
    '            one: "the command of one test, with {test} in the place of its name"',
    '            in: "."',
    '            report: "build/junit.xml"',
  ];
}

const listed = (names: readonly string[]) => [...new Set(names)].map((one) => `- ${code(one)}`);
/** On the page: the names that count against nobody, all of them; of a wave that is over, those still so (CG-A8). */
export const alreadySo = (
  { known, sample, complete, created }: State,
  left: readonly string[] = [],
): string[] => [
  ...section(
    "Suites with no test that can be run alone: they count only as a whole (CG-AE)",
    created.settings.test
      .filter((_, index) => (complete?.samples ?? sample?.names)?.[index] === "")
      .map((suite) => `- ${code(suite.run)}, in ${code(suite.in)}`),
  ),
  ...section(
    "Tests already red before the work, and that no run answers for",
    listed((known?.red ?? []).filter((one) => !left.includes(one))),
  ),
  ...section("Tests that a finished run broke, and that no run repaired", listed(left)),
  ...section("Unstable tests: red, then green, on the same files", listed(known?.unstable ?? [])),
];

/** Before all the rest (S-49, CG-AH). */
export function debtSaid(work: State): string[] {
  const whole = owed(work);
  if (!whole) return [];
  const { pass, at_ms } = whole;
  const heir = work.what === "run" && work.within ? "The runs that follow inherit" : "The next work inherits";
  return [
    `**A complete pass of the tests is owed:** on what is there now, only some of them were run. The last one took ${seconds(pass.duration_ms)}, and the agents have worked ${seconds(work.worked_ms - at_ms)} since. ${heir} it.`,
    "",
  ];
}
/** Counted, and nothing is deduced from it for the next runs (CG-AB). */
export function missedSaid(lines: readonly Line[]): string[] {
  const all = lines.flatMap((one) => (one.kind === "tests-ended" ? (one.missed ?? []) : []));
  const count = all.reduce((sum, one) => sum + one.count, 0);
  const each = listed(all.flatMap((one) => one.names));
  return section(`Missed by the partial passes, and found by a complete one (${count})`, each);
}

/** Said as soon as they are seen. */
export const notGreen = ({ known, before, fixed = [], missed }: LineOf<"tests-ended">): string =>
  Object.entries({
    "already red": known?.red ?? [],
    "already red where the work began": (before?.red ?? []).filter((one) => !before?.earlier?.includes(one)),
    "broken by a run done before": before?.earlier ?? [],
    unstable: known?.unstable ?? [],
    "red before, green now": fixed,
    "missed by the partial passes": missed?.names ?? [],
  })
    .filter(([, names]) => names.length > 0)
    .map(
      ([what, names]) =>
        `\n    ${what} (${names.length}): ${shown(names.slice(0, 10).join(", "))}${names.length > 10 ? "…" : ""}`,
    )
    .join("");

/** The names of the passes of all the tests. */
export const completePasses = (lines: readonly Line[]): string[] =>
  lines.flatMap((one) => (one.kind === "tests-started" && one.scope === "complete" ? [one.tests] : []));

/** The ends of the passes, the first being that of the work before, if it was remembered (FM-55). */
export const passesIn = (lines: readonly Line[]): LineOf<"tests-ended">[] =>
  lines.flatMap((one) =>
    one.kind === "created" ? (passOfBefore(one) ?? []) : one.kind === "tests-ended" ? [one] : [],
  );

/** The complete passes that proved something: all of them, or those of this run. */
function goodPasses(lines: readonly Line[], run?: Run) {
  const complete = [PASS_BEFORE, ...completePasses(lines)];
  const own = run && passesIn(linesOf(lines, run));
  return passesIn(lines).flatMap((one) =>
    one.problem === null &&
    complete.includes(one.tests) &&
    (!own || one.tests === run.departure || own.includes(one))
      ? [one]
      : [],
  );
}

/** `kept`: the pass that a wave keeps, as one made later may be on work that was put back. */
const lastOf = (good: readonly LineOf<"tests-ended">[], kept?: string) =>
  good.find((one) => one.tests === kept) ?? good.at(-1);

/** The tests that a human may want to make quicker (CG-AH). */
export function slowestSaid(lines: readonly Line[], run?: Run, kept?: string): string | null {
  const all = lastOf(goodPasses(lines, run), kept)?.slowest ?? [];
  const named = all.map((one) => `${code(one.name)}, ${seconds(one.duration_ms)}`);
  return named.length > 0 ? `Slowest tests: ${named.join("; ")}.` : null;
}

/** All the tests, from the start of the work, or of this run, to the last good complete pass (CG-AH). */
export function timeSaid(lines: readonly Line[], run?: Run, kept?: string): string | null {
  const good = goodPasses(lines, run);
  // A pass that sets the list is the first of a test command: two commands are not compared.
  const first = good.findLast((one) => one.known) ?? good[0];
  const last = lastOf(good, kept);
  if (!first || !last || first === last) return null;
  // Its duration is that of two runs, for the suites that had red tests (CG-A7).
  const twice = (first.known?.red.length ?? 0) + (first.known?.unstable.length ?? 0) > 0;
  const time = twice
    ? `${seconds(last.duration_ms)} now`
    : `about ${seconds(first.duration_ms)} before, ${seconds(last.duration_ms)} now`;
  const more = last.passed + last.failed - first.passed - first.failed;
  const count = more < 0 ? -more : more;
  const many = count === 1 ? "name" : "names";
  const names = more === 0 ? "as many names" : `${count} ${many} ${more > 0 ? "more" : "fewer"}`;
  return `All the tests: ${time}; ${names}.`;
}

/** On the page: where it comes from, and what no test of it will ever see. */
export function searchOf(work: State, results: Results): string[] {
  const found = results["test-command"]?.fields;
  const rows = toSettle(work);
  if (!found) return section("The test command", rows);
  return section("The test command, found by an agent and judged by another", [
    ...found.suites.map((one) => `- ${code(one.run)}, in ${code(one.in)}`),
    ...(found.prepare
      ? [`- A copy is made ready by ${code(found.prepare.run)}, in ${code(found.prepare.in)}`]
      : []),
    `- Found in: ${told(found.from)}`,
    ...found.left_out.map((one) => `- **Left out:** ${told(one.suite)}. ${told(one.why)}`),
    ...found.tried.map((one) => `- Tried by its author: ${told(one)}`),
    ...(rows.length > 0 ? ["", ...rows] : []),
  ]);
}
