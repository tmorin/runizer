// What was refused during a run, by the script or by a reader, and what its readers left (CG-29).
import { type Line, readingOf, reads } from "../domain/index.ts";
import { told } from "./words.ts";

export const isTrue = (answer: string | undefined) => answer === "yes" || answer === "already-true";

/** In order, whatever came of it: a task closed keeps what its reader noted. */
export function readingsIn(lines: readonly Line[]): string[] {
  const of = new Map<string, string>();
  let task = "";
  /** What the checks of the task under way last said. */
  let no: string[] = [];
  return lines.flatMap((line) => {
    if (line.kind === "checked" && !isTrue(line.answer)) no.push(line.check);
    if (line.kind === "launch-started") no = [];
    // The work has left the tasks.
    if (line.kind === "state" && line.phase) task = "";
    if (line.kind === "state" && line.task) {
      task = line.to === "running" ? `${line.task}, ` : "";
      const refused = line.why === "rework" ? no : [];
      no = [];
      return refused.length > 0
        ? [`- ${line.task}: **refused** by the script, and done again: ${refused.join(", ")} not true`]
        : [];
    }
    if (line.kind === "launch-started") of.set(line.launch, `${line.launch}, ${task}${line.activity}`);
    if (line.kind === "judged" && !line.passed)
      return line.launches.map(
        (one) =>
          `- ${of.get(one)}: refused by the script${line.errors.map((error) => `\n  - ${told(error)}`).join("")}`,
      );
    if (line.kind !== "accepted" || !reads(line.activity)) return [];
    const { outcome, statements } = readingOf(line.result);
    const open = statements.filter((one) => one.status === "open");
    return [
      `- ${of.get(line.launch)}: ${outcome === "pass" ? "passed" : "**refused**"}${open
        .map((one) => `\n  - ${one.id}, ${one.severity}: ${told(one.text)} (${told(one.place)})`)
        .join("")}`,
    ];
  });
}
