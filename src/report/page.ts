// How a run ended (RN-70), with its other pages, the message of its commit, and the lines to keep or to drop it (CG-B8).
import {
  actionsOfPlan,
  amountIn,
  answersIn,
  becameOf,
  beforeCode,
  type Deed,
  DROPPED,
  directionOf,
  dollars,
  type Filed,
  faultText,
  filedOfRun,
  isOfLimit,
  isOver,
  itemsOf,
  type Line,
  type LineOf,
  LOCAL,
  lastReading,
  lastSeen,
  leadsTo,
  leavesFiles,
  leavesNothing,
  leftSaid,
  linesOf,
  type Named,
  type Needs,
  nameOf,
  notRun,
  PASS_BEFORE,
  plannedFiles,
  type Question,
  type Results,
  type Run,
  type State,
  type Statement,
  stateAfter,
  WAVES,
  type Wave,
  type Work,
  workOf,
} from "../domain/index.ts";
import { documentsOf, warnings } from "./documents.ts";
import { isTrue, readingsIn } from "./readings.ts";
import { alreadySo, debtSaid, missedSaid, passesIn, searchOf, slowestSaid, timeSaid } from "./suites.ts";
import { code, seconds, section, shown, told } from "./words.ts";

/** All the pages of a run, by their names: they are made from its journal, and from nothing else (CG-02). */
export function pagesOf(lines: readonly Line[], run: Run, results: Results): Map<string, string> {
  const pages = new Map([["result", resultOf(lines, run, results)], ...documentsOf(run, results)]);
  const { id, title } = run.created;
  return new Map(
    [...pages].map(([name, rows]) => {
      const others = [...pages.keys()].filter((one) => one !== name).map((one) => `[${one}](${one}.md)`);
      const of = run.within ? `, of a [wave](../../wave.md)` : "";
      const head = [
        `# ${told(title)}: ${name}`,
        "",
        `Run \`${id}\`${of}${others.length > 0 ? `. Also: ${others.join(", ")}` : ""}.`,
        "",
      ];
      return [`${name}.md`, `${[...head, ...rows].join("\n")}\n`];
    }),
  );
}

/** `every`: of the whole wave, as the tests before the change may be those of the run before. */
function resultOf(every: readonly Line[], run: Run, results: Results): string[] {
  const lines = linesOf(every, run);
  // What a rework had not done again yet is shown as it was.
  const all: Results = { ...results.earlier, ...results };
  const { needs, planning } = all;
  const work = workOf(all);
  const tasks = [...(planning?.statements.T ?? []), ...run.added];
  const { created, changed, committed, reason } = run;
  const { main } = created.repositories;
  const files =
    changed?.files.map(
      (one) =>
        `- ${code(one.path)}, ${one.how}${plannedFiles(all).includes(one.path) ? plannedBy(one.path, planning?.statements.T ?? []) : ", outside the plan"}`,
    ) ?? [];
  const { noted, undone } = meanwhile(lines);
  const { foreign, foreign_count } = main;
  const theirs =
    foreign_count > 0
      ? [
          `- Your files unknown to git were there at the start, and for the tests (${foreign_count}): ${foreign.map(code).join(", ")}`,
        ]
      : [];
  const other = filedOfRun(run, results).map((one) => filedRow(one));
  return [
    `**${stateOf(run)}** ${reason === null ? "" : told(reason)}`.trim(),
    "",
    ...notUndone(run, all),
    ...debtSaid(run),
    `${run.full ? "Full" : "Light"} form, profile ${created.settings.profile}, with ${created.harness}. It started from ${code(main.origin)} at ${main.commit}: the initial state of every file is there.`,
    ...(run.state === "given-up"
      ? [
          "",
          `If a program is the cause, its words are on the machine that ran it: ${code(`${LOCAL}/waves/${folderOf(run)}/words.txt`)}.`,
        ]
      : []),
    ...warnings(run, results),
    ...section(
      "Not proven",
      unproven(run, needs).map((one) => `- ${told(one)}`),
    ),
    ...section(
      "Each demand, and its proof",
      needs ? demandsOf(lines, run, needs, tasks, results.within?.promised) : ["No check was written."],
    ),
    ...section("Tests", testsRun(every, run)),
    // Those of a wave are on its own page.
    ...(run.within ? [] : [...missedSaid(lines), ...alreadySo(run)]),
    ...searchOf(run, all),
    ...section("What changed", [
      ...(work ? ["In the words of its authors:", "", ...saidBy(work), "", "Seen by the script:", ""] : []),
      ...(files.length > 0 ? files : ["No file."]),
      ...(committed
        ? [
            "",
            `One commit, on the branch ${code(main.branch)}; its last line is \`${markOf(created, "run")}\`.`,
          ]
        : files.length > 0
          ? ["", "Nothing is committed."]
          : []),
    ]),
    ...section("Where it did not pass, and the direction taken", directionsOf(run)),
    ...section("Refused on the way, and noted by the readers", readingsIn(lines)),
    ...section("Knowledge", knowledgeSaid(lines, run, all)),
    ...section("Met on the way, not done when it was said", other),
    ...section("Put back after an agent that had to change nothing, or was stopped", undone),
    ...section("Also", [...theirs, ...noted]),
    ...section("Time and tokens", figures(lines)),
    ...section("What this version does not do", [
      "An agent that gives no result, or a wrong form, is asked once more. Tests made weaker are not looked for by the script: the reader judges them, as well as a change of what the test command runs. Files that git ignores are neither put back nor committed.",
    ]),
    ...section(
      run.state === "done" ? "To keep the work, or to drop it" : "To drop the work",
      // Those of a wave are on its own page.
      run.within ? [] : afterwards(run, every),
    ),
  ];
}

/** A need filed, with the line that starts a work from it (CG-09). */
export const filedRow = ({ name, title, text }: Filed, who = ""): string =>
  `- ${who}${told(title)}: ${told(text).replaceAll("\n", " ")} (${code(`runizer start needs/${name}.md`)})`;

/** What was written of knowledge and what was not, with what is only shown (RN-70, KN-33, KN-36, KN-37). */
export function knowledgeSaid(
  lines: readonly Line[],
  { learnt }: Pick<Run, "learnt">,
  { retrospective, design }: Results,
): string[] {
  const fields = retrospective?.fields;
  // Named false by the design, and answered by nothing though asked twice: it is still given (RN-60).
  const answered = [
    ...(fields?.operations ?? []).flatMap(itemsOf),
    ...(fields?.still_true ?? []),
    ...(fields?.reported ?? []).map((one) => one.item),
  ];
  const unanswered = retrospective
    ? (design?.fields.items_false ?? []).filter((id) => !answered.includes(id))
    : [];
  const each = (title: string, rows: readonly string[] | undefined) =>
    (rows ?? []).map((one) => `- ${title}: ${told(one)}`);
  const written = {
    ...{ add: "added", correct: "corrected", check: "seen again", remove: "removed" },
    ...{ shorten: "shortened", merge: "merged", move: "moved", link: "its links corrected" },
    "correct-document": "corrected",
  };
  const why = lines.flatMap((one) => {
    if (one.kind === "noted") return one.what === DROPPED ? [one.text] : [];
    return one.kind === "state" && one.why === DROPPED ? [one.subject ?? ""] : [];
  });
  return [
    ...why.map((one) => `- Nothing is learnt: ${told(one)}`),
    ...(learnt?.applied ?? []).map(
      (one) => `- ${code(one.item)}: ${written[one.do]}${one.why ? `, ${told(one.why)}` : ""}`,
    ),
    ...(learnt?.dropped ?? []).map((one) => `- ${code(one.item)}: not written, ${told(one.why)}`),
    ...unanswered.map((id) => `- ${code(id)}: said false by the design, and left as it is`),
    ...each("A rule proposed", fields?.rules),
    ...each("A decision proposed", fields?.decisions),
    ...each(
      "Reported",
      fields?.reported?.map((one) => `${one.item ? `${one.item}: ` : ""}${one.text}`),
    ),
    ...each("Advice for what comes next", fields?.advice),
  ];
}

/** What stopped the work, and what a fresh agent said of it (CG-50): followed, or asked to the human. */
export function directionsOf({ directions, stuck, accepted, question }: State): string[] {
  const now = stuck ? [{ stuck, given: accepted.diagnosis ?? null, asked: question, refused: false }] : [];
  return [...directions, ...now].flatMap(({ stuck, given, asked, refused }) => {
    if (!given) return [`- **${stuck.phase}.** ${told(stuck.reason)}`, ...answerTo(asked)];
    const { direction, goes_on_at, different, shown_by, learnt, settled, check_wrong, run_at_fault } =
      directionOf(given);
    return [
      `- **${stuck.phase}, ${given.launch}: ${direction}${goes_on_at ? `, at ${goes_on_at}` : ""}.** ${told(stuck.reason)}`,
      `  - what shows it: ${told(shown_by)}`,
      `  - learnt: ${told(learnt)}`,
      ...(different ? [`  - different: ${told(different)}`] : []),
      ...settled.map((one) => `  - ${told(one.finding)}, **${one.how}** by it: ${told(one.why)}`),
      ...(check_wrong
        ? [
            `  - ${told(check_wrong.check)} is wrong: ${told(check_wrong.what)}. Right: ${told(check_wrong.right)}`,
          ]
        : []),
      ...(run_at_fault ?? []).map(
        (one) =>
          `  - ${refused ? "refused by its reader, " : ""}a finished run at fault: ${told(faultText(one))}`,
      ),
      ...answerTo(asked),
    ];
  });
}
/** What the human was asked, and what they said, in person or by an assistant (CG-64). */
function answerTo(asked: Question | null): string[] {
  if (!asked?.closed) return [];
  const { opened, closed } = asked;
  const { question, asks, options, advice } = opened;
  return [
    `  - **${question}, asked to the human: ${told(asks)}**`,
    ...options.map((one) => `    - ${one.id}, ${told(one.option)}: ${told(one.follows)}`),
    `  - advised: ${told(advice)}`,
    `  - **answered: ${closed.option}**, ${closed.by === "typed" ? "typed in a terminal" : "passed on by an assistant"}${closed.words ? `, with these words: “${told(closed.words)}”` : ""}`,
  ];
}

/** What cannot be undone comes first: once done, the project goes back, and the rest of the world does not. */
function notUndone(run: Run, results: Results): string[] {
  const never = actionsOfPlan(run, results).filter((one) => !one.deed);
  const idle = notRun(run);
  const others = run.deeds.filter((one) => !idle.some(({ deed }) => deed === one));
  const rows = [
    ...idle.flatMap(({ deed: { action, asked }, why }) => [
      `- **Allowed by the human, and not run: ${why}.** On ${told(action.target)}: ${code(action.command)}`,
      ...answerTo(asked),
    ]),
    ...others.flatMap((one) => [deedSaid(one), ...answerTo(one.asked)]),
    ...(run.state === "given-up" ? never : []).map(
      (one) =>
        `- **Not done, as far as is known.** ${one.id}, ${told(one.text)}, on ${told(one.target)}: ${code(one.command)}`,
    ),
  ];
  return rows.length > 0 ? [...rows, ""] : [];
}
export const deedSaid = (deed: Deed): string =>
  `- **${deedWords(deed)}.** on ${told(deed.action.target)}: ${code(deed.action.command)}`;
/** Who did it, when, and what became of it: never what it printed (FM-09). */
export function deedWords(deed: Deed): string {
  const { how, started } = deed;
  if (how === "allowed") return "Allowed by the human, for one time";
  if (!started) return "Done, as the human says, and not to be undone";
  const at = `${started.at.slice(0, 16).replace("T", " ")} UTC`;
  const by = started.in_advance ? ", without a question, allowed by the settings" : "";
  return `Run by the script at ${at}${by}, and not to be undone: ${becameOf(deed)}`;
}

/** Why a file changed: no name of a statement is written in the code (CG-C8). The plan says it, and nobody saw which task did it. */
function plannedBy(path: string, tasks: readonly Statement<"T">[]): string {
  const each = tasks.filter((one) => one.files.includes(path)).map((one) => one.id);
  return each.length > 0 ? `, planned for ${each.join(", ")}` : "";
}

/** A test that this command does not reach proves nothing here: the count says it. */
function testsRun(lines: readonly Line[], run: Run): string[] {
  const { created, departure, complete, partial } = run;
  const fixed = lastSeen(run)?.fixed ?? [];
  const first = passesIn(lines).find((one) => one.tests === departure);
  if (!first) return [];
  const said = ({ passed, failed }: LineOf<"tests-ended">) => `${passed} passed, ${failed} failed`;
  const last = complete && complete.tests !== departure ? `; on the change: ${said(complete)}` : "";
  const some = complete ? null : partial;
  const time = timeSaid(lines, run);
  const slowest = slowestSaid(lines, run);
  return [
    `Before the change${departure === PASS_BEFORE ? ", from the last work" : ""}: ${said(first)}${last}. Run by ${created.settings.test.map((one) => code(one.run)).join(", then ")}: a test that is not among them was seen by nobody.`,
    ...(some
      ? [
          "",
          `**On the change, not all the tests were run,** but those that it can break: ${said(some)}.${leftSaid(some, code)}`,
        ]
      : []),
    ...(time ? ["", time] : []),
    ...(slowest ? ["", slowest] : []),
    ...(fixed.length > 0 ? ["", `Red before, and green now: ${fixed.map(code).join(", ")}.`] : []),
  ];
}

/** Where the work of a run that waits is, and what is there of somebody else (WV-51, CG-88). */
export const setAsideSaid = ({ run, kept, others = [] }: LineOf<"set-aside">): string =>
  `${run} waits for a run added${kept ? `; what it made is kept in ${kept}` : ""}${others.length > 0 ? `, with what somebody else had changed since in ${others.join(", ")}, which does not come back with it` : ""}`;

/** What was cut and is undone (CG-90), and what somebody else changed during a stop (CG-89). */
export function duringStop(line: LineOf<"resumed"> | LineOf<"paused">): string[] {
  const { saved, undone } = line;
  const { others, commits } = line.kind === "resumed" ? line : {};
  return [
    ...(commits ? [`committed by somebody else on this branch, and taken as it is: ${commits.said}`] : []),
    ...(undone ? [`what was cut is undone: ${undone}${saved ? `; a copy is in ${saved}` : ""}`] : []),
    ...(others?.taken ? [`changed during the stop, and taken in the work: ${others.taken}`] : []),
    ...(others?.left ? [`changed during the stop, and left alone: ${others.left}`] : []),
  ];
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
        `- Changed by the tests or a command, and put back: ${one.files.map(code).join(", ")}${one.saved ? `. What was written: ${code(one.saved)}` : ""}`,
      ];
    if (one.kind === "foreign-change")
      return [
        `- Changed by somebody else during the work, by the tests or by a command; left alone: ${one.files.map(code).join(", ")}${one.saved ? `. What they held before: ${code(one.saved)}` : ""}`,
      ];
    if (one.kind === "set-aside") return [`- ${told(setAsideSaid(one))}`];
    if (one.kind === "resumed" || one.kind === "paused")
      return duringStop(one).map((text) => `- ${text.charAt(0).toUpperCase()}${told(text.slice(1))}`);
    if (one.kind === "changed")
      return [
        ...(one.taken_out
          ? [
              `- ${one.launch}: changed, named by nobody, and put back: ${one.taken_out.map(code).join(", ")}${one.saved ? `; a copy is in ${code(one.taken_out_saved ?? one.saved)}` : ""}`,
            ]
          : []),
        ...(one.ignored_count > 0 && (one === last || !writers.includes(one.launch))
          ? [
              `- ${one.launch}: ${one.ignored_count} files that git ignores were written meanwhile. They are not in the commit, and have no copy: ${one.ignored.slice(0, 3).map(code).join(", ")}${one.ignored_count > 3 ? "…" : ""}`,
            ]
          : []),
      ];
    // That of the origin is with the lines that keep the work.
    return one.kind === "noted" && one.what !== "origin" ? [`- ${told(one.text)}`] : [];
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

const saidBy = ({ fields }: Work) =>
  fields.did.split(/\n\s*(?:[-*] )?/).flatMap((one) => (one.trim() ? [`- ${told(one)}`] : []));

export function stateOf({ state, committed, deeds }: Run): string {
  if (state === "done")
    return committed || deeds.some((one) => one.how !== "allowed") ? "Done." : "Done: nothing had to change.";
  if (state === "waiting") return "Waits for a run added.";
  if (state === "split") return "Cut in parts, before any code.";
  return state === "given-up" ? "Given up:" : `Stopped while it was ${state}.`;
}

/** What no test has shown (RN-70): the page says it first, and the commit repeats it. */
export const unproven = (run: Run, needs: Needs | undefined): string[] =>
  notShown(run, needs).map(({ said, text }) => `${said}: ${text}`);
function notShown({ checks }: Run, needs: Needs | undefined): { said: string; text: string }[] {
  return (needs?.statements.K ?? []).flatMap(({ id, see, text }) => {
    if (!isTrue(checks[id]))
      return [{ said: `${id} ${checks[id] ? "is not true" : "was not answered"}`, text }];
    return "read" in see ? [{ said: `${id} is read by an agent, not by a test`, text }] : [];
  });
}

/** From each demand to its proof: its requirements, its checks, the tasks that made them (CG-C1, CG-C2). */
function demandsOf(
  lines: readonly Line[],
  run: Run,
  { statements }: Needs,
  tasks: readonly Statement<"T">[],
  /** Of a wave: its criteria are the demands of this run. */
  promised: readonly Statement<"C">[] = [],
): string[] {
  const { N, FR, NFR, X, D, K } = statements;
  const last = new Map<string, LineOf<"checked">>();
  for (const line of lines) if (line.kind === "checked") last.set(line.check, line);
  const told_once = new Set<string>();
  /** A statement under all that asks for it, and written in full once. */
  const row = (
    one: Named,
    before: string,
    text: () => string,
    under: () => string[] = () => [],
  ): string[] => {
    if (told_once.has(one.id)) return [`${before}- ${one.id}, above`];
    told_once.add(one.id);
    return [`${before}- ${text()}`, ...under()];
  };
  const checks = (which: readonly Statement<"K">[], before: string) =>
    which.flatMap((one) =>
      row(one, before, () => {
        const by = tasks.filter(({ check }) => "length" in check && check.includes(one.id));
        const task = by.length > 0 ? ` (${by.map(({ id }) => id).join(", ")})` : "";
        return `${one.id}. ${told(one.text)} ${proofOf(one, run, last.get(one.id))}${task}`;
      }),
    );
  const requires = (which: readonly Statement<"FR" | "NFR">[]) =>
    which.flatMap((one) =>
      row(
        one,
        "  ",
        () => `${one.id}, required: ${told(one.text)}`,
        () =>
          checks(
            K.filter(({ from }) => from.includes(one.id)),
            "    ",
          ),
      ),
    );
  const excluded = (which: readonly Statement<"X">[]) =>
    which.flatMap((one) =>
      row(one, "  ", () => `${one.id}, **left out**: ${told(one.text)} (${told(one.why)})`),
    );
  const required = [...FR, ...NFR];
  const demands = [...N, ...promised].flatMap(({ id, text }) => {
    const asks = (one: Named) => leadsTo(one, [{ id, from: [] }], [...required, ...D, ...K]);
    const mine = required.filter(asks);
    const straight = K.filter((one) => asks(one) && !mine.some((other) => one.from.includes(other.id)));
    return [
      `- **${id}. ${told(text)}**`,
      ...requires(mine),
      ...checks(straight, "  "),
      ...excluded(X.filter(asks)),
    ];
  });
  const left = <T extends Named>(which: readonly T[]) => which.filter((one) => !told_once.has(one.id));
  const others = [...requires(left(required)), ...checks(left(K), "  "), ...excluded(left(X))];
  return [
    ...demands,
    ...(others.length > 0
      ? [`- **Tied to no ${promised.length > 0 ? "criterion that this run promises" : "demand"}**`, ...others]
      : []),
  ];
}

function proofOf({ id, see }: Statement<"K">, run: Run, line: LineOf<"checked"> | undefined): string {
  const answered = run.checks[id];
  if (!answered || !line) return "**Not answered**";
  const was = run.before[id] === "already-true" && answered !== "already-true";
  const answer = `**${answered.replace("-", " ")}**${was ? `, ${answered === "yes" ? "and" : "but"} it was before the change` : ""}`;
  // The script knows the name of a test, not its file nor what it is worth.
  const how =
    "command" in see
      ? `the script ${isTrue(answered) ? "saw" : "did not see"} this command give what was announced: ${code(see.command)}`
      : "test" in see
        ? `the script ${isTrue(answered) ? "saw" : "did not see"} a test pass that has this name: ${code(nameOf(see.test))}`
        : `judged by an agent (${lastReading(run)?.launch}), who read ${code(line.proof.replace(/^read: /, ""))}`;
  return `${answer}, ${how}`;
}

/** How many passed says nothing of one test: a runner may count each file that it opened. */
const saidOf = (ended: LineOf<"tests-ended">, started: LineOf<"tests-started"> | undefined): string =>
  started?.scope === "command"
    ? `the command of ${started.names.join(", ")}, ${ended.seen.length > 0 ? "" : "not "}as announced`
    : started?.scope === "check"
      ? started.names
          .map((one) => `${code(one)}, ${ended.seen.includes(one) ? "" : "not "}seen to pass`)
          .join("; ")
      : `${started?.scope === "sample" ? "one test, to try" : started?.scope === "partial" ? "those that the change can break" : "all the tests"}: ${ended.passed} passed, ${ended.failed} failed`;

/**
 * Of all that was launched, what each task took: its author, its reader, its tests. Of a wave, what each run took: the
 * rest is on its own page.
 */
export function figures(lines: readonly Line[], of: "task" | "run" = "task"): string[] {
  const activity = new Map(
    lines.flatMap((one) => (one.kind === "launch-started" ? [[one.launch, one.activity]] : [])),
  );
  const byTask = new Map<string, Spent>();
  let task: string | null = null;
  const started = new Map<string, LineOf<"tests-started">>();
  const rows = lines.flatMap((line) => {
    if (of === "task" && line.kind === "state" && (line.task || line.phase))
      task = line.to === "running" ? (line.task ?? null) : null;
    if (of === "run" && line.kind === "state") task = line.run ?? (line.of === "wave" ? null : task);
    if (of === "run" && line.kind === "set-aside") task = null;
    if (of === "run" && line.kind === "taken-again") task = line.run;
    const mine = task ? (byTask.get(task) ?? { ms: 0, read: [], written: [] }) : null;
    if (task && mine) byTask.set(task, mine);
    const who = task ? `${task}, ` : "";
    if (line.kind === "tests-started") started.set(line.tests, line);
    if (line.kind === "tests-ended") {
      if (mine) mine.ms += line.duration_ms;
      if (of === "run" && task) return [];
      return [
        `| ${line.tests} | ${who}${saidOf(line, started.get(line.tests))} | ${seconds(line.duration_ms)} | | |`,
      ];
    }
    if (line.kind !== "launch-ended") return [];
    const { duration_ms } = line.figures;
    const { got, given } = tokensOf(line);
    if (mine) {
      mine.ms += duration_ms;
      mine.read.push(got);
      mine.written.push(given);
    }
    if (of === "run" && task) return [];
    return [
      `| ${line.launch} | ${who}${activity.get(line.launch)} | ${seconds(duration_ms)} | ${tokensSaid(got)} | ${tokensSaid(given)} |`,
    ];
  });
  if (rows.length + byTask.size === 0) return ["No agent, no test."];
  return [
    "L: an agent. P: tests, run by the script.",
    "",
    "| | What | Time | Tokens read | Tokens written |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
    "",
    ...[...byTask].map(([id, one]) => `- ${of === "run" ? toRun(id) : id}: ${spentSaid(one)}`),
    ...(byTask.size > 0 ? [""] : []),
    inAll(lines),
  ];
}
interface Spent {
  ms: number;
  readonly read: (number | null)[];
  readonly written: (number | null)[];
}
const spentSaid = ({ ms, read, written }: Spent): string =>
  seconds(ms) +
  (read.length > 0 ? `; ${tokensSaid(total(read))} tokens read, ${tokensSaid(total(written))} written` : "");
function tokensOf({ figures }: LineOf<"launch-ended">) {
  const each = Object.values(figures.tokens);
  return {
    got: total(each.flatMap((one) => [one.input, one.cache_read, one.cache_write])),
    given: total(each.map((one) => one.output)),
  };
}
export function inAll(lines: readonly Line[], moving = false): string {
  const spent: Spent = { ms: 0, read: [], written: [] };
  for (const line of lines) {
    if (line.kind === "tests-ended") spent.ms += line.duration_ms;
    if (line.kind !== "launch-ended") continue;
    spent.ms += line.figures.duration_ms;
    spent.read.push(tokensOf(line).got);
    spent.written.push(tokensOf(line).given);
  }
  return `In all: ${spentSaid(spent)}.${cutIn(lines)}${costIn(lines, moving)}`;
}
/**
 * Unknown is never zero: a sum that lacks one is said as such (FM-21). The limit, and who raised it (CG-75). Nothing
 * of a run of a wave alone: its wave says it. `moving`: a launch has no end yet, and is not one of unknown cost.
 */
function costIn(lines: readonly Line[], moving: boolean): string {
  const state = lines[0]?.kind === "created" ? stateAfter(lines) : null;
  if (!state) return "";
  const { spent, limit, launches, priced, created } = state;
  const unknown = launches - priced - (moving ? 1 : 0);
  const lacks = `unknown for ${unknown} launches`;
  const sum = priced === 0 ? lacks : `${dollars(spent)}${unknown > 0 ? `, ${lacks} more` : ""}`;
  const said = priced + unknown > 0 ? ` Cost: ${sum}.` : "";
  const first = created.settings.cost;
  if (limit === null) return said;
  const who = (by: string) => (by === "typed" ? "typed in a terminal" : "passed on by an assistant");
  const answered = answersIn(lines).filter((one) => isOfLimit(one) && one.closed?.option === "go-on");
  const given = lines.flatMap((line) => {
    if ((line.kind === "resumed" || line.kind === "paused") && line.limit)
      return [`${dollars(line.limit.total)} at a start, ${who(line.limit.by)}`];
    if (line.kind !== "question-closed" || !answered.some((one) => one.closed === line)) return [];
    return [`${dollars(amountIn(line.words))} by ${line.question}, ${who(line.by)}`];
  });
  const over = spent > limit ? `, passed by ${dollars(spent - limit)}` : "";
  const to = given.length > 0 ? `; changed to ${given.join(", then to ")}` : "";
  return `${said} Limit: ${first === null ? "none" : dollars(first)}${to}${over}.`;
}
/** What a stop has cut has no figure: it is said, and not counted as nothing (CG-72). */
function cutIn(lines: readonly Line[]): string {
  const stops = lines.filter((one) => one.kind === "resumed").length;
  const ended = lines.flatMap((one) => (one.kind === "launch-ended" ? [one.launch] : []));
  const cut = lines.flatMap((one) =>
    one.kind === "launch-started" && !ended.includes(one.launch) ? [one.launch] : [],
  );
  if (stops === 0) return "";
  const lost = cut.length > 0 ? ` What ${cut.join(" and ")} had used is not known.` : "";
  return ` Stopped ${stops === 1 ? "once" : `${stops} times`} before the end, then gone on.${lost}`;
}
/** To the page of a run, from that of its wave. */
export const toRun = (id: string): string => `[${id}](runs/${id}/result.md)`;

/** Unknown is never zero (CG-72). */
export function total(each: readonly (number | null)[]): number | null {
  if (each.length === 0) return null;
  return each.reduce((sum, one) => (sum === null || one === null ? null : sum + one), 0);
}
export const tokensSaid = (count: number | null | undefined): string =>
  count?.toString().replace(/\B(?=(\d{3})+$)/g, ",") ?? "unknown";

/** The folder that holds a run: its own, or that of its wave. */
const folderOf = ({ created, within }: Run): string => within?.wave ?? created.id;

type Main = LineOf<"created">["repositories"]["main"];
const goingBack = ({ origin }: Main) => `git switch ${typed(origin)}`;
/** Without a commit of ours, `-d`: git refuses to drop one of somebody else (CG-91). */
const dropping = (main: Main, ours: boolean) =>
  `${goingBack(main)} && git branch ${ours ? "-D" : "-d"} ${typed(main.branch)}`;
/** What a work that is done leaves on its branch. */
const toKeep = (main: Main, committed: boolean): string[] =>
  committed
    ? [
        "To keep it:",
        "",
        `    ${goingBack(main)} && git merge --no-edit ${typed(main.branch)}`,
        "",
        "To drop it, with all that was committed there:",
        "",
        `    ${dropping(main, true)}`,
      ]
    : ["Nothing to keep nor to drop, but the branch:", "", `    ${dropping(main, false)}`];

/** What the origin holds that the work lacks, when it ends (WV-47): nothing is fetched. */
export function originSaid({ created }: State, count: number, remote: string | null): string {
  const { origin } = created.repositories.main;
  const known = `Origin ${code(origin)}, as known on this machine:`;
  if (count === 0) return `${known} no commit that this work lacks.`;
  const lacks = `${known} ${count} ${count === 1 ? "commit" : "commits"} that this work lacks.`;
  const first = remote ? ` Merge ${code(remote)} too: it holds commits that ${code(origin)} lacks.` : "";
  const tests = created.settings.test.map(
    (one) => `${code(one.run)}${one.in === "." ? "" : ` (in ${code(one.in)})`}`,
  );
  if (tests.length === 0) return `${lacks}${first}`;
  return `${lacks}${first} Its tests ran without them; after the merge, run them again: ${tests.join(", ")}.`;
}

/** A URL may carry a login or a token: neither is shown. All that stands before an `@` goes, whatever it holds. */
const masked = (text: string): string =>
  text.replace(/(:\/\/)[^\n]*@/g, "$1***@").replace(/(:\/\/[^\s'"?]*)\?[^\s'"]*/g, "$1?***");

const toPush = (remote: string, branch: string): string =>
  `git push ${typed(masked(shown(remote)))} ${typed(`refs/heads/${branch}`)}`;

/** Why nothing was sent (WV-81). */
export function pushHeld(
  why: "nowhere" | "moved" | "altered" | "others" | "tip",
  remote: string | null,
  branch: string,
): string {
  if (why === "nowhere") return "Not pushed: the origin has no upstream remote, so nothing can be pushed.";
  if (why === "moved")
    return "Not pushed: where a push would go is not what it was at the start. Look at `git remote -v` and at the git config of remotes, ssh and hooks before you push.";
  const what = {
    altered: "a hook changed a commit after it was verified",
    others: "somebody else committed on this branch too",
    tip: "the branch is not at a commit that Runizer made and verified",
  }[why];
  return `Not pushed: ${what}. Look at it, then: ${toPush(remote ?? "", branch)}`;
}

/** What became of a push. Said on the screen only: the commit is made. */
export function pushSaid(branch: string, remote: string, failed: string | null, unconfirmed = false): string {
  const to = masked(shown(remote));
  if (failed === null) return `Pushed: the branch ${code(branch)}, to ${code(to)}.`;
  if (unconfirmed)
    return `Push not confirmed: no answer in 2 minutes, and it may have arrived. To see: git ls-remote ${typed(to)} ${typed(`refs/heads/${branch}`)}`;
  const why = masked(failed).slice(-500).split("\n").map(shown).join("\n  ");
  return `Not pushed, and nothing is undone:\n  ${why}\nTo push it: ${toPush(remote, branch)}`;
}

/** The lines to type, once all is over. Runizer types none of them. */
export function afterwards(work: State, lines: readonly Line[]): string[] {
  const origin = lines.findLast((one) => one.kind === "noted" && one.what === "origin");
  const rows = toTypeAfter(work, lines);
  return origin?.kind === "noted" ? [origin.text, ...(rows.length > 0 ? ["", ...rows] : [])] : rows;
}
function toTypeAfter(work: State, lines: readonly Line[]): string[] {
  const last = work.what === "wave" ? work.runs.at(-1) : work;
  const each = whatIsLeft(work);
  if (!isOver(work) || leavesNothing(work, lines) || (last && leavesFiles(last))) return each;
  const free =
    "Once the set-up files are again as they should be, this line lets another start take this folder:";
  return [...each, ...(each.length > 0 ? [""] : []), free, "", `    rm ${LOCAL}/lock`];
}
function whatIsLeft(work: State): string[] {
  const last = work.what === "wave" ? work.runs.at(-1) : work;
  if (!last || !isOver(work)) return [];
  const { main } = work.created.repositories;
  const runs = work.what === "wave" ? work.runs : [work];
  const committed = runs.some((one) => one.committed);
  // Only a run that did not end well leaves files; and its commit, or the closing, may not hold our folder as it is.
  const leaves = leavesFiles(last);
  const ours = work.what === "wave" ? committed && work.closing_commit !== "whole" : committed && leaves;
  // Before the code there is no branch, and nothing to drop.
  if (!leaves && !ours) return runs.every(beforeCode) ? [] : toKeep(main, committed);
  // The branch of a wave also holds the runs that are done.
  const keeps = work.what === "wave" && committed;
  const kept = keeps ? ["", ...toKeep(main, true)] : [];
  const { files = [], count = 0, saved = null, yours = [] } = (leaves && last.changed) || {};
  // A line to type must work: git refuses a file that is nowhere, and a name must be one that can be typed.
  const left = files
    .filter((one) => one.how !== "removed" || !(last.committed || yours.includes(one.path)))
    .map((one) => one.path);
  if (count > files.length || [...left, ...yours].some((path) => path !== shown(path)))
    return [
      `The files are left on the branch ${code(main.branch)}. They are too many, or the name of one of them cannot be typed: drop them by hand.`,
      ...kept,
    ];
  // By the index: given names, `stash` stumbles on a file that is new, or that is not there any more.
  const stage = [
    ...(left.length > 0 ? [`git --literal-pathspecs add -A -- ${left.map(typed).join(" ")}`] : []),
    // The commit holds them, unless the project ignores them, and what came after changed them. A recent git refuses to
    // `add` a folder where it knows nothing.
    ...(ours
      ? [`git ls-files -m -z -- ${WAVES}/${work.created.id} | git update-index --remove -z --stdin`]
      : []),
  ];
  const line = [
    ...stage,
    ...(stage.length > 0 ? ["git stash push --staged"] : []),
    ...(keeps ? [] : [dropping(main, committed)]),
    // Without its lock, a work is over for the next start; its journal, its pages and its copies stay (CG-85).
    ...(leaves ? [`rm ${LOCAL}/lock`] : []),
  ].join(" && ");
  const why = leaves
    ? "with what the run left there. No other run starts in this folder before it is dropped"
    : "where the last pages are in no commit";
  return [
    `The project is on the branch ${code(main.branch)}, ${why}. This line drops it; what is not committed, it leaves aside in git (\`git stash list\`):`,
    "",
    `    ${line}`,
    ...(saved
      ? [
          "",
          "Then, to take back your files that are not there any more; those that are there stay so:",
          "",
          `    (cd ${typed(saved)} && cp -an --parents -- ${yours.map(typed).join(" ")} "$OLDPWD")`,
        ]
      : []),
    ...kept,
  ];
}
/** One word of a line to type. */
const typed = (text: string): string =>
  /^[\w./@+-]+$/.test(text) ? text : `'${text.replaceAll("'", `'\\''`)}'`;

/** By this line, git finds the commit of a run, or of the closing of a wave (CG-84, FM-30). */
export const markOf = ({ id }: LineOf<"created">, kind: "run" | "closing"): string =>
  `Runizer: ${id} ${kind}`;
const lastLines = (created: LineOf<"created">, kind: "run" | "closing"): string =>
  [...(created.settings.commit_trailer ? [created.settings.commit_trailer] : []), markOf(created, kind)].join(
    "\n",
  );
export const closingMessage = ({ created, learnt }: Wave): string =>
  [`closing of ${shown(created.title)}`, ...lostBy(learnt), lastLines(created, "closing")].join("\n\n");

/** What knowledge lost, removed or taken into another item, and the documents corrected, with why (KN-36). */
function lostBy(learnt: Run["learnt"]): string[] {
  const lost = (learnt?.applied ?? []).filter(
    (one) => one.do === "remove" || (one.do === "merge" && one.hash === undefined),
  );
  const corrected = (learnt?.applied ?? []).filter((one) => one.do === "correct-document");
  return (
    [
      ["Knowledge removed", lost],
      ["Documents corrected", corrected],
    ] as const
  ).flatMap(([title, all]) =>
    all.length > 0
      ? [`${title}: ${all.map((one) => `${one.item} (${shown(one.why ?? "")})`).join("\n")}`]
      : [],
  );
}

/** The subject comes from the author; the last lines are read by git and by Runizer (FM-30, CG-84). */
export function commitMessage(run: Run, needs: Needs | undefined, work: Work | undefined): string {
  const { created } = run;
  // Out of its wave, the name of a check is written with that of its run (FM-08).
  // Its text is on the page: the project may limit the length of a line.
  const read = notShown(run, needs).map(({ said }) => (run.within ? `${run.within.run}/${said}` : said));
  const lost = lostBy(run.learnt);
  return [
    // A run that changed nothing may still have learnt.
    shown(work?.fields.subject ?? `knowledge of ${created.title}`),
    ...(read.length > 0 ? [`Not proven: ${read.join("\n")}`] : []),
    ...lost,
    lastLines(created, "run"),
  ].join("\n\n");
}
