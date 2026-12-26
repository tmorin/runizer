// The page of a wave (CG-02), and what is said of it when it ends.
import {
  everyOne,
  type Line,
  type Named,
  type Results,
  reached,
  STEPS,
  type Statement,
  type Wave,
} from "../domain/index.ts";
import { aroundOf, sourcesOf } from "./documents.ts";
import { figures, leftBy, meanwhile } from "./page.ts";
import { code, section, told } from "./words.ts";

export function pageOfWave(lines: readonly Line[], wave: Wave, results: Results): string {
  const { created } = wave;
  const { main } = created.repositories;
  const { noted, undone } = meanwhile(lines);
  // What a rework had not done again yet is shown as it was.
  const all: Results = { ...results.earlier, ...results };
  const { findings, cause, objective, solution, roadmap } = all;
  // Once the project went elsewhere, nothing is put back (CG-14).
  const left = lines.flatMap((one) =>
    one.kind === "changed" && one.count > 0 && !one.undone
      ? [`- ${one.launch}: ${one.files.map((file) => code(file.path)).join(", ")}`]
      : [],
  );
  const found = [...leftBy(all["review-analysis"]), ...leftBy(all["review-roadmap"])];
  const row = ({ id, text }: { id: string; text: string }) => `- ${id}. ${told(text)}`;
  const choices = [...(objective?.statements.D ?? []), ...(solution?.statements.D ?? [])];
  const others = STEPS.flatMap((step) => all[step]?.fields.other_needs ?? []);
  const [end, why] = endOf(wave);
  return [
    `# ${told(created.title)}`,
    `**${end}** ${told(why)}`,
    "",
    `Wave \`${created.id}\`, profile ${created.settings.profile}, with ${created.harness}. It looked at ${code(main.origin)} at ${main.commit}. Runizer made no branch and no commit.`,
    ...section("What was asked", [`> ${told(created.need)}`]),
    ...section("Why it is so today", (cause?.statements.U ?? []).map(row)),
    ...section(
      "The way chosen",
      (solution?.statements.O ?? []).map(
        (one) =>
          `- ${one.id}, ${one.id === solution?.fields.chosen ? "**chosen**" : "set aside"}. ${told(one.text)}`,
      ),
    ),
    ...section("The runs, in order", runs(roadmap?.statements.r ?? [])),
    ...section(
      "What must be true at the end",
      (objective?.statements.C ?? []).map((one) => {
        const seen = "test" in one.see ? `a test, ${code(one.see.test)}` : `reading ${code(one.see.read)}`;
        return `${row(one)}\n  - ${askedBy(one, all)}\n  - seen by: ${seen}\n  - today: ${told(one.today)}${TODAY[wave.checks[one.id] ?? ""] ?? ""}`;
      }),
    ),
    ...section(
      "Around the change, asked by nobody",
      aroundOf(
        objective?.fields.around ?? [],
        [findings, cause, objective].flatMap((one) => one?.statements.E ?? []),
      ),
    ),
    ...section("Found by another agent who read all this, and left", found),
    ...section("Chosen without you, not confirmed", choices.map(row)),
    ...section(
      "Left out",
      (objective?.statements.X ?? []).map((one) => `${row(one)}: ${told(one.why)}`),
    ),
    ...section(
      "Met on the way, not done",
      others.map((one) => `- ${told(one.title)}: ${told(one.text)}`),
    ),
    // Before the objective, nothing else says what was understood; after it, each criterion gives the words asked.
    ...section("What was understood of the need", objective ? [] : (findings?.statements.N ?? []).map(row)),
    ...section(
      "Not seen, and why",
      (findings?.fields.not_observed ?? []).map((one) => `- ${told(one)}`),
    ),
    ...section("Left by an agent", left),
    ...section("Put back after an agent that had to change nothing", undone),
    ...section("Also", noted),
    ...section("Time and tokens", figures(lines)),
  ].join("\n");
}

/** What the tests passed at the start said of a criterion. */
const TODAY: Record<string, string> = {
  "already-true": "; **already true**, the script saw this test pass",
  "not-yet": "; not yet, the script saw no test of this name pass",
};

/** How it ended, then why. */
export const endOf = ({ ready, reason }: Wave): [string, string] => [
  ready ? "The roadmap is ready." : "Closed, objective not reached:",
  reason ?? "",
];

function runs(all: readonly Statement<"r">[]): string[] {
  const each = all.map((run) => {
    const after = run.after.map((one) => `\n  - after ${told(one.run)}: ${told(one.why)}`);
    const why = run.not_light ? `: ${told(run.not_light)}` : "";
    return `- ${run.id}. ${told(run.text)}\n  - for ${told(run.from.join(", ")) || "no criterion"}\n  - ${run.run_form}${why}${after.join("")}`;
  });
  if (each.length === 0) return [];
  return [
    "A run is one piece of work, whose result can be checked on its own. A light one is coded at once; a full one is designed and cut into tasks first. C1, C2… are in the next part.",
    "",
    ...each,
  ];
}

/** The words that a criterion comes from: of its own demands, or else of those behind its choices, which it names. */
function askedBy({ from }: Named, all: Results): string {
  const { N = [] } = all.findings?.statements ?? {};
  const words = (demands: typeof N) => demands.map((one) => `${one.id} ${sourcesOf(one)}`).join("; ");
  const own = N.filter((one) => from.includes(one.id));
  if (own.length > 0) return `asked by: ${words(own)}`;
  const every = STEPS.flatMap((step) => everyOne(all[step]?.statements));
  const behind = reached(from, (name) => every.find((one) => one.id === name)?.from ?? []);
  const through = words(N.filter((one) => behind.has(one.id)));
  return `not asked straight, but through ${told(from.join(", ")) || "nothing"}${through ? `: ${through}` : ""}`;
}
