// The page of a run (RN-70), the message of its commit, and the lines to keep or to drop it (CG-B8).
import {
  beforeCode,
  checksByReading,
  type Line,
  type LineOf,
  type Needs,
  nameOf,
  plannedFiles,
  type Results,
  type Run,
  type Statement,
  type Statements,
  type Work,
  workOf,
} from "../domain/index.ts";
import { code, seconds, shown, told } from "./words.ts";

export function pageOf(lines: readonly Line[], run: Run, results: Results): string {
  // What a rework had not done again yet is shown as it was.
  const all: Results = { ...results.earlier, ...results };
  const { needs, design, planning, verdict } = all;
  const work = workOf(all);
  const { created, changed, committed, reason } = run;
  const { main } = created.repositories;
  const files =
    changed?.files.map(
      (one) =>
        `- ${code(one.path)}, ${one.how}${plannedFiles(all).includes(one.path) ? "" : ", outside the plan"}`,
    ) ?? [];
  const old = (part: "needs" | "design" | "planning" | "review-plan") =>
    results.earlier?.[part] && !results[part]
      ? ["Of the round before: the plan was refused, and this was not done again.", ""]
      : [];
  const authors = [needs, design, planning, work];
  const choices = authors.flatMap((one) => one?.statements.D ?? []);
  const { noted, undone } = meanwhile(lines);
  const { foreign, foreign_count } = main;
  const theirs =
    foreign_count > 0
      ? [
          `- Your files unknown to git were there at the start, and for the tests (${foreign_count}): ${foreign.map(code).join(", ")}`,
        ]
      : [];
  const found =
    verdict?.findings.map((one) => `- ${one.severity}: ${told(one.text)} (${code(one.place)})`) ?? [];
  const other = authors
    .flatMap((one) => one?.fields.other_needs ?? [])
    .map((one) => `- ${told(one.title)}: ${told(one.text)}`);
  return [
    `# ${told(created.title)}`,
    `**${stateOf(run)}** ${reason === null ? "" : told(reason)}`.trim(),
    `Run \`${created.id}\`, ${run.full ? "full" : "light"} form, profile ${created.settings.profile}, with ${created.harness}. It started from ${code(main.origin)} at ${main.commit}: the initial state of every file is there.`,
    ...section("What was asked", [`> ${told(created.need)}`]),
    ...section("What changed", [
      ...(work ? [`The author says: ${told(work.fields.did)}`, ""] : []),
      ...(files.length > 0 ? files : ["No file."]),
      ...(committed
        ? ["", `One commit: ${committed.commit}`]
        : files.length > 0
          ? ["", "Nothing is committed."]
          : []),
    ]),
    ...section("Checks", needs ? [...old("needs"), ...checksOf(lines, run, needs)] : ["None was written."]),
    ...section("How it would be built", [
      ...old("design"),
      ...(design ? [told(design.fields.approach)] : []),
    ]),
    ...section("The tasks, in order", [
      ...old("planning"),
      ...(planning?.statements.T ?? []).map((one) => taskOf(one, run)),
    ]),
    ...section("Found by another agent who read the plan, and still open", [
      ...old("review-plan"),
      ...leftBy(all["review-plan"]),
    ]),
    ...section("Found by the reader", found),
    ...section(
      "Chosen without you, not confirmed",
      choices.map((one) => `- ${told(one.text)}`),
    ),
    ...section("Met on the way, not done", other),
    ...section("Put back after an agent that had to change nothing", undone),
    ...section("Also", [...theirs, ...noted]),
    ...section("Time and tokens", figures(lines)),
    ...section("What this version does not do", [
      "No retrospective, no knowledge, no second try after the reading of the whole change. An agent that gives no result, or a wrong form, is asked once more. All the tests are run each time. Tests removed or made weaker are not looked for by the script: the reader judges them, as well as a change of what the test command runs. Files that git ignores are neither put back nor committed.",
    ]),
    ...section(
      run.state === "done" ? "To keep the work, or to drop it" : "To drop the work",
      afterwards(run),
    ),
  ].join("\n");
}

function taskOf({ id, text, check, files, after }: Statement<"T">, { tasks }: Run): string {
  const own =
    "test" in check
      ? `a test of its own, ${code(check.test)}`
      : "read" in check
        ? `reading ${code(check.read)}`
        : told(check.join(", "));
  return [
    `- ${id}, ${tasks[id] ? "**done**" : "**not done**"}. ${told(text)}`,
    `seen by: ${own}`,
    `files: ${files.map(code).join(", ")}`,
    ...(after.length > 0 ? [`after ${told(after.join(", "))}`] : []),
  ].join("\n  - ");
}

/** What happened during the work, beside it: the human must know what is left. */
export function meanwhile(lines: readonly Line[]): { noted: string[]; undone: string[] } {
  const writers = lines.flatMap((one) =>
    one.kind === "launch-started" && one.may_change ? [one.launch] : [],
  );
  // What is looked at after a launch that may write holds what those before it left.
  const last = lines.findLast((one) => one.kind === "changed" && writers.includes(one.launch));
  const noted = lines.flatMap((one) => {
    if (one.kind === "foreign-change" && one.put_back)
      return [
        `- Changed by the tests, and put back: ${one.files.map(code).join(", ")}${one.saved ? `. What the tests wrote: ${code(one.saved)}` : ""}`,
      ];
    if (one.kind === "foreign-change")
      return [
        `- Changed by somebody else during the work, or by the tests; left alone: ${one.files.map(code).join(", ")}${one.saved ? `. What they held before: ${code(one.saved)}` : ""}`,
      ];
    if (one.kind === "changed" && one.ignored_count > 0 && (one === last || !writers.includes(one.launch)))
      return [
        `- ${one.launch}: ${one.ignored_count} files that git ignores were written meanwhile. They are not in the commit, and have no copy: ${one.ignored.map(code).join(", ")}`,
      ];
    return one.kind === "noted" ? [`- ${told(one.text)}`] : [];
  });
  const undone = lines.flatMap((one) =>
    one.kind === "changed" && one.undone
      ? [
          `- ${one.launch}: ${one.files.map((file) => code(file.path)).join(", ")}${one.saved ? `; a copy is in ${code(one.saved)}` : ""}`,
        ]
      : [],
  );
  return { noted, undone };
}

export const section = (title: string, rows: readonly string[]): string[] =>
  rows.length === 0 ? [] : ["", `## ${title}`, "", ...rows];

export function stateOf({ state, committed }: Run): string {
  if (state === "done") return committed ? "Done." : "Done: nothing had to change.";
  return state === "given-up" ? "Given up:" : `Stopped while it was ${state}.`;
}

/** Each check, its last answer, and what proves it (CG-C2). */
function checksOf(lines: readonly Line[], run: Run, { statements }: Needs): string[] {
  const last = new Map<string, LineOf<"checked">>();
  for (const line of lines) if (line.kind === "checked") last.set(line.check, line);
  return statements.K.map(({ id, text, see }) => {
    const answered = run.checks[id];
    const line = last.get(id);
    if (!answered || !line) return `- ${id}. ${told(text)}\n  **Not answered**`;
    const answer = `**${answered.replace("-", " ")}**${run.before[id] === "already-true" ? `, ${answered === "yes" ? "and" : "but"} it was before the change` : ""}`;
    // The script knows the name of a test, not its file nor what it is worth.
    const how =
      "test" in see
        ? `the script ${answered === "yes" || answered === "already-true" ? "saw" : "did not see"} a test pass that has this name: ${code(nameOf(see.test))}`
        : `judged by an agent (${run.accepted.verification?.launch}), who read ${code(line.proof.replace(/^read: /, ""))}`;
    return `- ${id}. ${told(text)}\n  ${answer}, ${how}`;
  });
}

export function figures(lines: readonly Line[]): string[] {
  const activity = new Map(
    lines.flatMap((one) => (one.kind === "launch-started" ? [[one.launch, one.activity]] : [])),
  );
  const read: (number | null)[] = [];
  const written: (number | null)[] = [];
  const rows = lines.flatMap((line) => {
    if (line.kind === "tests-ended")
      return [
        `| ${line.tests} | tests: ${line.passed} passed, ${line.failed} failed | ${seconds(line.duration_ms)} | | |`,
      ];
    if (line.kind !== "launch-ended") return [];
    const { duration_ms, tokens } = line.figures;
    const each = Object.values(tokens);
    const got = total(each.flatMap((one) => [one.input, one.cache_read, one.cache_write]));
    const given = total(each.map((one) => one.output));
    read.push(got);
    written.push(given);
    return [
      `| ${line.launch} | ${activity.get(line.launch)} | ${seconds(duration_ms)} | ${tokensSaid(got)} | ${tokensSaid(given)} |`,
    ];
  });
  if (rows.length === 0) return ["No agent, no test."];
  const each = lines.map((one) => {
    if (one.kind === "tests-ended") return one.duration_ms;
    return one.kind === "launch-ended" ? one.figures.duration_ms : 0;
  });
  const all = each.reduce((sum, one) => sum + one, 0);
  const spent =
    read.length > 0 ? `; ${tokensSaid(total(read))} tokens read, ${tokensSaid(total(written))} written` : "";
  return [
    "| | What | Time | Tokens read | Tokens written |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
    "",
    `In all: ${seconds(all)}${spent}.`,
  ];
}
/** Unknown is never zero (CG-72). */
export function total(each: readonly (number | null)[]): number | null {
  if (each.length === 0) return null;
  return each.reduce((sum, one) => (sum === null || one === null ? null : sum + one), 0);
}
export const tokensSaid = (count: number | null | undefined): string =>
  count?.toString().replace(/\B(?=(\d{3})+$)/g, ",") ?? "unknown";

/** The lines to type. Runizer types none of them. */
export function afterwards(run: Run): string[] {
  const { id, repositories } = run.created;
  const { origin, branch } = repositories.main;
  // Without its journal, a run is over for the next start; its page and its copies stay (CG-85).
  const folder = `.runizer/local/waves/${id}`;
  const journal = `rm ${typed(`${folder}/journal.jsonl`)}`;
  const go = `git switch ${typed(origin)}`;
  if (run.state === "done" && !run.committed)
    return [
      "Nothing to keep nor to drop, but the branch:",
      "",
      `    ${go} && git branch -d ${typed(branch)}`,
    ];
  const drop = `${go} && git branch -D ${typed(branch)}`;
  if (run.state === "done")
    return [
      `To keep it:`,
      "",
      `    ${go} && git merge --no-edit ${typed(branch)}`,
      "",
      "To drop it:",
      "",
      `    ${drop}`,
    ];
  // Before the code there is no branch, and nothing to drop.
  if (beforeCode(run)) return [];
  const { files = [], count = 0, saved = null, yours = [] } = run.changed ?? {};
  // A line to type must work: git refuses a file that is nowhere, and a name must be one that can be typed.
  const left = files
    .filter((one) => one.how !== "removed" || !(run.committed || yours.includes(one.path)))
    .map((one) => one.path);
  if (count > files.length || [...left, ...yours].some((path) => path !== shown(path)))
    return [
      `The files are left on the branch ${code(branch)}. They are too many, or the name of one of them cannot be typed: drop them by hand.`,
    ];
  // By the index: given names, `stash` stumbles on a file that is new, or that is not there any more.
  const names = left.map(typed).join(" ");
  const aside = `git --literal-pathspecs add -A -- ${names} && git stash push --staged && `;
  return [
    `The project is on the branch ${code(branch)}, with what the run left there. No other run starts in this folder before it is dropped. What is not committed, git keeps aside (\`git stash list\`):`,
    "",
    `    ${left.length > 0 ? aside : ""}${drop} && ${journal}`,
    ...(saved
      ? [
          "",
          "Then, to take back your files that are not there any more; those that are there stay so:",
          "",
          `    (cd ${typed(saved)} && cp -an --parents -- ${yours.map(typed).join(" ")} "$OLDPWD")`,
        ]
      : []),
  ];
}
/** One word of a line to type. */
const typed = (text: string): string =>
  /^[\w./@+-]+$/.test(text) ? text : `'${text.replaceAll("'", `'\\''`)}'`;

/** By this line, git finds the commit of a run (CG-84). */
export const runMark = ({ id }: LineOf<"created">): string => `Runizer: ${id} run`;

/** The subject comes from the author; the last lines are read by git and by Runizer (FM-30, CG-84). */
export function commitMessage(created: LineOf<"created">, needs: Needs, work: Work): string {
  const read = checksByReading(needs).map(
    (one) => `${one.id} is read by an agent, not by a test: ${shown(one.text)}`,
  );
  return [
    shown(work.fields.subject),
    ...(read.length > 0 ? [`Not proven: ${read.join("\n")}`] : []),
    [...(created.settings.commit_trailer ? [created.settings.commit_trailer] : []), runMark(created)].join(
      "\n",
    ),
  ].join("\n\n");
}

/** What a reader found and nobody has closed. */
export const leftBy = (review: { readonly statements: Statements } | undefined): string[] =>
  (review?.statements.F ?? [])
    .filter((one) => one.status === "open")
    .map((one) => `- ${one.severity}: ${told(one.text)} (${told(one.place)})`);
