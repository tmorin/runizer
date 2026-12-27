// What the human is told of the test command that they did not give (CG-A0).
import { isOver, isTried, type LineOf, type Results, type State, type Suite } from "../domain/index.ts";
import { code, section, shown, told } from "./words.ts";

/** Any text in quotes of JSON is the same text in YAML. */
const linesFor = (suites: readonly Suite[]): string[] => [
  ...["repos:", "  main:", "    path: .", "    test:"],
  ...suites.flatMap((one) =>
    (["run", "one", "in", "report"] as const).map(
      (key, index) => `      ${index === 0 ? "-" : " "} ${key}: ${JSON.stringify(one[key])}`,
    ),
  ),
];
const TO_FILL: Suite = {
  run: "the command of all the tests",
  one: "the command of one test, with {test} in the place of its name",
  in: ".",
  report: "build/junit.xml",
};

/** The lines of the settings that spare the next work this search, or that end it when it found nothing. */
export function toSettle(work: State): string[] {
  const { settings } = work.created;
  if (settings.test.length > 0 && !work.accepted["test-command"]) return [];
  const tried = isTried(work);
  if (!tried && !isOver(work)) return [];
  return [
    tried
      ? `Nobody has to look for the test command again once these lines are in \`.runizer/settings.yaml\`; if it has \`repos:\`, add only what is missing under it.${work.sample ? "" : " The way to run one test was not tried: tests are red."}`
      : "Without a test command that works, no work begins. To give it yourself, in `.runizer/settings.yaml`:",
    "",
    ...linesFor(tried ? settings.test : [TO_FILL]).map((one) => `    ${one}`),
  ];
}

const listed = (names: readonly string[]) => [...new Set(names)].map((one) => `- ${code(one)}`);
/** On the page: the names that count against nobody, all of them; of a wave that is over, those still so (CG-A8). */
export const alreadySo = ({ known }: State): string[] => [
  ...section("Tests already red before the work, and that no run answers for", listed(known?.red ?? [])),
  ...section("Unstable tests: red, then green, on the same files", listed(known?.unstable ?? [])),
];

/** Said as soon as they are seen. */
export const notGreen = ({ known, fixed = [] }: LineOf<"tests-ended">): string =>
  Object.entries({
    "already red": known?.red ?? [],
    unstable: known?.unstable ?? [],
    "red before, green now": fixed,
  })
    .filter(([, names]) => names.length > 0)
    .map(
      ([what, names]) =>
        `\n    ${what} (${names.length}): ${shown(names.slice(0, 10).join(", "))}${names.length > 10 ? "…" : ""}`,
    )
    .join("");

/** On the page: where it comes from, and what no test of it will ever see. */
export function searchOf(work: State, results: Results): string[] {
  const found = results["test-command"]?.fields;
  const rows = toSettle(work);
  if (!found) return section("The test command", rows);
  return section("The test command, found by an agent and judged by another", [
    ...found.suites.map((one) => `- ${code(one.run)}, in ${code(one.in)}`),
    `- Found in: ${told(found.from)}`,
    ...found.left_out.map((one) => `- **Left out:** ${told(one.suite)}. ${told(one.why)}`),
    ...found.tried.map((one) => `- Tried by its author: ${told(one)}`),
    ...(rows.length > 0 ? ["", ...rows] : []),
  ]);
}
