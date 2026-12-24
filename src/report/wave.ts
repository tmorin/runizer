// The page of a wave (CG-02), and what is said of it when it ends.
import { type Line, type Results, STEPS, type Wave } from "../domain/index.ts";
import { figures, meanwhile, section } from "./page.ts";
import { code, told } from "./words.ts";

export function pageOfWave(lines: readonly Line[], wave: Wave, results: Results): string {
  const { created, reason } = wave;
  const { main } = created.repositories;
  const { noted, undone } = meanwhile(lines);
  const { findings, cause, objective, solution, roadmap } = results;
  // Once the project went elsewhere, nothing is put back (CG-14).
  const left = lines.flatMap((one) =>
    one.kind === "changed" && one.count > 0 && !one.undone
      ? [`- ${one.launch}: ${one.files.map((file) => code(file.path)).join(", ")}`]
      : [],
  );
  const row = ({ id, text }: { id: string; text: string }) => `- ${id}. ${told(text)}`;
  const choices = [...(objective?.statements.D ?? []), ...(solution?.statements.D ?? [])];
  const others = STEPS.flatMap((step) => results[step]?.fields.other_needs ?? []);
  return [
    `# ${told(created.title)}`,
    `**${NOT_REACHED}** ${told(reason ?? "")}`.trim(),
    `Wave \`${created.id}\`, profile ${created.settings.profile}, with ${created.harness}. It looked at ${code(main.origin)} at ${main.commit}. Runizer made no branch and no commit.`,
    ...section("What was asked", [`> ${told(created.need)}`]),
    ...section(
      "The runs, in order",
      (roadmap?.statements.r ?? []).map((run) => {
        const after = run.after.map((one) => `${told(one.run)}, ${told(one.why)}`).join("; ");
        const why = run.not_light ? ` (${told(run.not_light)})` : "";
        return `${row(run)}\n  For ${told(run.from.join(", ")) || "no criterion"}; ${run.run_form} form${why}${after ? `; after ${after}` : ""}`;
      }),
    ),
    ...section("What must be true at the end", (objective?.statements.C ?? []).map(row)),
    ...section("What is left out", (objective?.statements.X ?? []).map(row)),
    ...section("Why it is so today", (cause?.statements.U ?? []).map(row)),
    ...section("What was understood of the need", (findings?.statements.N ?? []).map(row)),
    ...section("Chosen without you, not confirmed", choices.map(row)),
    ...section(
      "Met on the way, not done",
      others.map((one) => `- ${told(one.title)}: ${told(one.text)}`),
    ),
    ...section("Left by an agent", left),
    ...section("Put back after an agent that had to change nothing", undone),
    ...section("Also", noted),
    ...section("Time and tokens", figures(lines)),
    ...section("What this version does not do", [
      "No other agent has read these steps. The runs are not done.",
    ]),
  ].join("\n");
}

export const NOT_REACHED = "Closed, objective not reached:";
