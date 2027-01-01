// What a run asked, chose and planned, each on its page (S-173); how it ended is on another one (page.ts).
import type { Around, Named, Needs, Results, Run, Statement, Statements } from "../domain/index.ts";
import { code, section, told, toldWhole } from "./words.ts";

/** The pages of a run, the one to read first before the others: none is made of nothing. */
export function documentsOf(run: Run, results: Results): Map<string, string[]> {
  // What a rework had not done again yet is shown as it was.
  const { needs, design, planning, work } = { ...results.earlier, ...results };
  const old = (part: Part) => (isOld(results, part) ? [OLD, ""] : []);
  const pages = new Map<string, string[]>();
  if (needs) pages.set("needs", [...old("needs"), ...needsPage(run, needs, results.within)]);
  if (design || work) pages.set("design", [...old("design"), ...designPage(run, results)]);
  if (planning || run.added.length > 0) pages.set("plan", [...old("planning"), ...planPage(run, planning)]);
  return pages;
}
const OLD = "Of the round before: the plan was refused, and this was not done again.";
type Part = "needs" | "design" | "planning";
const isOld = ({ earlier, ...now }: Results, part: Part): boolean => Boolean(earlier?.[part] && !now[part]);

/** What must be known before the page of the result is read: what is of a round refused, what nobody confirmed. */
export function warnings(run: Run, results: Results): string[] {
  const old = (["needs", "design", "planning"] as const).filter((part) => isOld(results, part));
  const each = chosenIn(run, results);
  return [
    ...(old.length > 0
      ? ["", `The plan was refused, and not wholly done again. Of the round before: ${old.join(", ")}.`]
      : []),
    ...(each.length > 0 ? ["", `Chosen without you, not confirmed: ${each.join(", ")}.`] : []),
  ];
}

/** How many choices nobody confirmed, and where they are; `folder`: that of the pages of the run. */
export function chosenIn(run: Run, results: Results, folder = ""): string[] {
  const { needs } = { ...results.earlier, ...results };
  const { design, coded } = choicesOf(run, results);
  const inDesign = design.length + coded.length;
  return [
    ...(needs?.statements.D.length ? [`${needs.statements.D.length} in [needs](${folder}needs.md)`] : []),
    ...(inDesign > 0 ? [`${inDesign} in [design](${folder}design.md)`] : []),
  ];
}

/** The choices of the design, then those made while coding, by task. */
function choicesOf(run: Run, results: Results) {
  const { design, work } = { ...results.earlier, ...results };
  return {
    design: (design ?? work)?.statements.D ?? [],
    coded: codedIn(run, results).flatMap(([, one]) => one.D),
  };
}
const codedIn = (run: Run, results: Results): (readonly [string, Statements])[] => [
  ...Object.entries(results.tasks ?? {}).map(([id, one]) => [id, one.statements] as const),
  ...(results.task && run.task ? [[run.task.id, results.task.statements] as const] : []),
];

const row = ({ id, text }: { id: string; text: string }): string => `- **${id}.** ${told(text)}`;
const under = (rows: readonly (string | null | undefined)[]): string =>
  rows.flatMap((one) => (one ? [`\n  - ${one}`] : [])).join("");
const from = (one: Named): string | null =>
  one.from.length > 0 ? `from ${told(one.from.join(", "))}` : null;
const seen = (see: Statement<"K">["see"]): string =>
  "command" in see
    ? `seen by a command, ${code(see.command)}`
    : "test" in see
      ? `seen by a test, ${code(see.test)}`
      : `seen by a reading of ${told(see.read)}: ${told(see.why)}`;

/** A program written on one line says little here: the journal holds it whole. */
const LONGEST_COMMAND = 100;
const placeOf = (resource: string): string =>
  resource.length > LONGEST_COMMAND ? `${resource.slice(0, LONGEST_COMMAND)}…` : resource;

/** Where a statement comes from, with the words found there. */
export const sourcesOf = ({ sources }: Statement<"N" | "E">): string =>
  sources
    .map(({ resource, quote }) =>
      [resource === "human" ? "" : told(placeOf(resource)), quote ? `“${told(quote)}”` : ""]
        .filter(Boolean)
        .join(" "),
    )
    .join(", ");
export const factsOf = (all: Statements["E"], by?: string) =>
  all.map((one) => row(one) + under([by && `by ${by}`, sourcesOf(one)]));

/** A choice, and what was set aside for it: nobody has confirmed it. */
export const choices = (all: Statements["D"], by?: string) =>
  all.map(
    (one) =>
      row(one) +
      under([by && `by ${by}`, from(one), ...one.set_aside.map((way) => `set aside: ${told(way)}`)]),
  );

/** What the change meets and that nobody asked for (CG-C9). */
export const aroundOf = (all: Around) => all.map(({ what, by }) => `- ${told(what)}: ${told(by.join(", "))}`);

function needsPage({ created }: Run, { statements, fields }: Needs, within: Results["within"]): string[] {
  const { N, E, U, FR, NFR, K, X, D } = statements;
  return [
    `> ${told(created.need)}`,
    ...section(
      "What is asked",
      N.map(
        (one) =>
          row(one) +
          under([
            sourcesOf(one),
            one.for_whom && `for whom: ${told(one.for_whom)}`,
            one.what_for && `what for: ${told(one.what_for)}`,
          ]),
      ),
    ),
    ...section(
      "What this run does of it",
      within
        ? [
            told(within.line.text),
            "",
            ...within.promised.map((one) => row(one) + under([from(one), seen(one.see)])),
          ]
        : [],
    ),
    ...section(
      "Functional requirements",
      FR.length > 0
        ? FR.map((one) => row(one) + under([from(one)]))
        : ["None is written beyond the demands."],
    ),
    ...section(
      "Non-functional requirements",
      NFR.length > 0 ? NFR.map((one) => row(one) + under([from(one)])) : ["None is written."],
    ),
    ...section("Around the change, asked by nobody", aroundOf(fields.around)),
    ...section(
      "Checks",
      K.map((one) => row(one) + under([from(one), seen(one.see)])),
    ),
    ...section(
      "Left out",
      X.map((one) => row(one) + under([told(one.why)])),
    ),
    ...section("Chosen, not confirmed", choices(D)),
    ...section("Why it is so today", U.map(row)),
    ...section("Facts", factsOf(E)),
    ...section(
      "Changed on purpose",
      (fields.changed_on_purpose ?? []).map((one) => `- ${told(one)}`),
    ),
  ];
}

function designPage(run: Run, results: Results): string[] {
  const { design, work } = { ...results.earlier, ...results };
  const coded = codedIn(run, results);
  const { answers = [], rejected = [], architecture_document = null } = design?.fields ?? {};
  return [
    toldWhole(design?.fields.approach ?? work?.fields.design ?? ""),
    ...section(
      "How each check is answered",
      answers.map((one) => `- **${told(one.check)}.** ${told(one.how)}`),
    ),
    ...section("Chosen, not confirmed", choices(choicesOf(run, results).design)),
    ...section(
      "Ways set aside",
      rejected.map((one) => `- ${told(one.way)}${under([told(one.why)])}`),
    ),
    ...section(
      "Chosen while coding, not confirmed",
      coded.flatMap(([id, one]) => choices(one.D, id)),
    ),
    ...section("Facts", [
      ...factsOf((design ?? work)?.statements.E ?? []),
      ...coded.flatMap(([id, one]) => factsOf(one.E, id)),
    ]),
    ...section(
      "Architecture",
      architecture_document ? [`Written in ${code(architecture_document)}, in the project.`] : [],
    ),
  ];
}

function planPage(run: Run, planning: Results["planning"]): string[] {
  const tasks = [...(planning?.statements.T ?? []), ...run.added];
  return [
    "One after the other.",
    ...section(
      "Tasks",
      tasks.map(
        (one) =>
          `- **${one.id}, ${run.tasks[one.id] ? "done" : "not done"}.** ${toldWhole(one.text, "  ")}` +
          under([
            "length" in one.check ? `makes true ${told(one.check.join(", "))}` : seen(one.check),
            one.after.length > 0 ? `after ${told(one.after.join(", "))}` : null,
            `work: ${one.work}`,
            `files: ${one.files.map(code).join(", ")}`,
          ]),
      ),
    ),
    ...section(
      "What cannot be undone, after all the tasks",
      (planning?.statements.I ?? []).map(
        (one) =>
          row(one) +
          under([
            `${code(one.command)}, in ${code(one.in)}`,
            `on ${told(one.target)}`,
            from(one),
            `no other way: ${told(one.other_way)}`,
          ]),
      ),
    ),
    ...section(
      "Tests that must stay",
      (planning?.fields.protected_tests ?? []).map((one) => `- ${code(one)}`),
    ),
    ...section(
      "Tests that the change can break",
      planning
        ? [
            `Its effect: ${planning.fields.effect}.`,
            "",
            ...planning.fields.partial.map((one) => `- ${code(one)}`),
          ]
        : [],
    ),
  ];
}
