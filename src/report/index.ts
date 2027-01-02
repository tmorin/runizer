// From facts to words. This piece touches nothing.
import {
  answersHere,
  begunOn,
  COMMIT_REFUSED,
  dollars,
  foundIn,
  howToGoOn,
  isAsking,
  isOfLimit,
  isOver,
  isPaused,
  type Line,
  type LineContent,
  type LineOf,
  LOCAL,
  leavesNothing,
  modelFor,
  moving,
  nameOf,
  notRun,
  type Problem,
  pausedBy,
  REQUEST_REFUSED,
  type Run,
  SIZES,
  STEPS,
  type State,
  stateAfter,
  stopsHere,
  TEST_ITEM,
  underWay,
  WAVES,
} from "../domain/index.ts";
import { pageOfDashboard } from "./dashboard.ts";
import { answerLine } from "./message.ts";
import {
  afterwards,
  deedWords,
  duringStop,
  inAll,
  setAsideSaid,
  stateOf,
  tokensSaid,
  total,
} from "./page.ts";
import { completePasses, debtSaid, notGreen, toSettle } from "./suites.ts";
import { commitsOf, endOf } from "./wave.ts";
import { seconds, shown } from "./words.ts";

export { messageOf } from "./message.ts";
export { closingMessage, commitMessage, markOf, originSaid, pagesOf, pushHeld, pushSaid } from "./page.ts";
export { readingsIn } from "./readings.ts";
export { timeSaid } from "./suites.ts";
export { pageOfWave } from "./wave.ts";

/** What a start will do, said at once (CG-B7). It asks nothing. */
export function willDo({
  test_remembered,
  tests,
  what,
  id,
  harness,
  settings,
  models,
  repositories: { main },
}: LineOf<"created">): string {
  const { size, effort } = modelFor(what === "run" ? "needs" : "findings", settings.profile);
  return [
    `${what === "run" ? "Run" : "Wave"} ${id}`,
    `  harness     ${harness}, profile ${settings.profile}: the model ${shown(models[size])}, with ${effort === "high" ? "a high" : "a medium"} effort`,
    `  branch      ${main.branch}, from ${shown(main.origin)} at ${main.commit.slice(0, 7)}`,
    `  commits     ${what === "run" ? "one, at the end" : "one for each run, then one for the closing"}; ${settings.exit ? "the branch is pushed if the objective is reached" : "nothing is pushed"}`,
    `  written     ${WAVES}/, with each commit; ${LOCAL}/, never committed`,
    ...(settings.test.length === 0
      ? ["  tests       not known: looked for first, by an agent, then judged by another and tried"]
      : []),
    ...(test_remembered ? [`  tests       as kept in ${TEST_ITEM}`] : []),
    ...(tests
      ? [
          `  tests       known from the last work: ${tests.passed} passed, ${tests.failed} failed; not all run again now`,
        ]
      : []),
    ...settings.test.flatMap((one) => [
      `  tests       ${shown(one.run)}${one.in === "." ? "" : `, in ${shown(one.in)}`}`,
      `  one test    ${shown(one.one)}, seen in ${shown(one.report)}`,
    ]),
    ...(settings.prepare
      ? [`  a copy      made ready by ${shown(settings.prepare.run)}, in ${shown(settings.prepare.in)}`]
      : []),
    ...settings.test.flatMap(({ related, fast, share }) => [
      ...(related ? [`  related     ${shown(related)}`] : []),
      ...(fast ? [`  quick tests ${shown(fast)}`] : []),
      ...(share ? [`  all tests   ${share}% of the time at most`] : []),
    ]),
    ...(settings.models[harness]
      ? [`  models      ${SIZES.map((one) => `${one}: ${shown(models[one])}`).join(", ")}`]
      : []),
    ...(settings.tools ? [`  tools       ${shown(settings.tools.join(", "))}, added for every agent`] : []),
    ...(settings.off_limits ? [`  off limits  ${shown(settings.off_limits.join(", "))}`] : []),
    ...(settings.actions?.allow ?? []).map(
      (one) =>
        `  allowed     without a question, though it cannot be undone: ${shown(one.command)}, in ${shown(one.in)}, on ${shown(one.target)}`,
    ),
    ...(settings.actions?.never ?? []).map(
      ({ command, target }) =>
        `  never       ${command === undefined ? `what cannot be undone on ${shown(target ?? "")}` : shown(command)}`,
    ),
    ...(settings.instruction ? [`  instruction ${shown(settings.instruction)}`] : []),
    ...(settings.index_line ? ["  index       a line in the instruction file points to the knowledge"] : []),
    ...(settings.commit_trailer ? [`  last line   ${shown(settings.commit_trailer)}`] : []),
    `  cost        ${settings.cost === null ? "no limit" : `${dollars(settings.cost)}, then a question`}`,
    ...(main.foreign_count > 0 ? [`  left alone  ${leftAlone(main)} (unknown to git)`] : []),
  ].join("\n");
}

function leftAlone({ foreign, foreign_count }: LineOf<"created">["repositories"]["main"]): string {
  const more = foreign_count - 10;
  return shown(foreign.slice(0, 10).join(", ")) + (more > 0 ? `, and ${more} more` : "");
}

/** What is said of a line as it comes, if anything. */
export const saidOf = (line: Line): string | null =>
  line.kind === "created" ? willDo(line) : followed(line);

/** One line of the journal for someone who follows, or nothing if it is of no use to them. */
export function followed(line: Line): string | null {
  const said = sayContent(line);
  return said === null ? null : `${line.at.slice(11, 19)}  ${said}`;
}

function sayContent(line: LineContent): string | null {
  switch (line.kind) {
    case "state":
      return sayState(line);
    case "foreign-change":
      return line.put_back
        ? `  changed by the tests or a command, and put back: ${shown(line.files.join(", "))}`
        : `  changed by somebody else, the tests or a command, left alone: ${shown(line.files.join(", "))}`;
    case "knowledge-changed": {
      const rows = [
        ...line.applied.map((one) => `${one.do} ${one.item}`),
        ...line.dropped.map((one) => `${one.item} not written: ${one.why}`),
      ];
      return rows.length > 0 ? `  knowledge: ${shown(rows.join("; "))}` : null;
    }
    case "noted":
      return shown(line.text);
    case "paused":
      return `${line.reason === "asked" ? "paused, as asked" : `paused: ${shown(line.text)}${waits(line)}`}${under(duringStop(line))}`;
    case "question-opened":
      return `${line.question}, for the human: ${shown(line.asks)}`;
    case "question-closed":
      return `${line.question} is answered: ${line.option}${line.words ? `. ${shown(line.words)}` : ""}`;
    case "resumed":
      return `goes on, after ${line.after === "answer" ? "the" : "a"} ${line.after}${line.close ? ", to close it" : ""}${line.limit ? `, with a limit of ${dollars(line.limit.total)}` : ""}${line.taken ? `\n  set-up files let in: ${shown(line.taken)}` : ""}${under(duringStop(line))}`;
    case "statement-written":
      if (line.statement.type === "r") return `${line.statement.id} is added: ${shown(line.statement.text)}`;
      return `  ${line.statement.id}, made for what was refused: ${shown(line.statement.text.split("\n").slice(1).join(" "))}`;
    case "set-aside":
      return shown(setAsideSaid(line));
    case "taken-again":
      return `${line.run} goes on: ${line.unfit ? shown(line.unfit) : "what it made is there again"}`;
    case "changed":
      return saidChanged(line);
    case "tests-started":
      return line.scope === "command"
        ? `  command of ${line.names.join(", ")} (${line.tests})`
        : `  tests: ${{ complete: "all", partial: "those that the change can break", sample: "one, to try", check: "the check" }[line.scope]} (${line.tests})`;
    case "tests-ended":
      return `  ${line.tests}: ${line.command ? `ended with ${line.exit ?? "no code"}` : `${line.passed} passed, ${line.failed} failed`}, in ${seconds(line.duration_ms)}${line.problem ? `\n    ${shown(line.problem)}` : ""}${notGreen(line)}`;
    case "action-started":
      return `what cannot be undone is run, once${line.in_advance ? ", without a question, allowed by the settings" : ""}: ${shown(line.action.command)}`;
    case "action-ended":
      return `  it ended with ${line.exit ?? "no code"}, in ${seconds(line.duration_ms)}`;
    case "checked":
      return `  ${line.check}: ${line.answer.replace("-", " ")}, ${shown(line.proof.replace(/^test: (.*)$/s, (_, test) => `looked for by the name of its test, "${nameOf(test)}"`))}`;
    case "accepted":
      return line.activity === "test-command" ? saidFound(line) : null;
    case "launch-started":
      return `  ${line.activity}: an agent works (${line.launch})`;
    case "launch-ended":
      return `  ${line.launch}: ${line.ended} in ${seconds(line.figures.duration_ms)}, ${tokensOut(line)}`;
    default:
      return null;
  }
}
/** A harness keeps out of the conversation a reply that is too long: a long work has hundreds of such lines. */
const SAID_AGAIN = 20;
/** The lines of `followed` that say what changed, what was done that cannot be undone, and what the tests and checks gave,
 * each run of a wave named: its checks start at K1 again. "not yet" is left out, for it is answered again after the work. */
export function saidAgain(lines: readonly Line[]): string[] {
  const all = new Set(completePasses(lines));
  const rows = lines
    .filter(
      (one) =>
        (one.kind === "state" && one.run) ||
        ["changed", "action-started", "action-ended"].includes(one.kind) ||
        (one.kind === "checked" && one.answer !== "not-yet") ||
        (one.kind === "tests-ended" && all.has(one.tests)),
    )
    .flatMap((one) => followed(one) ?? []);
  const left = rows.length - SAID_AGAIN;
  return left > 0
    ? [`${left} earlier lines of changes, actions, tests and checks are left out.`, ...rows.slice(left)]
    : rows;
}
const under = (rows: readonly string[]): string => rows.map((one) => `\n  ${shown(one)}`).join("");
const waits = ({ reason }: LineOf<"paused">): string =>
  reason === "harness-unavailable" ? "; it is tried again every 30 minutes" : "";
/** Said before any of them is run: it is so outside the rights that the harness gives to its agents. */
function saidFound({ result }: LineOf<"accepted">): string {
  const { suites, prepare } = foundIn(result);
  const each = suites.flatMap((one) => [
    `  tests found: ${shown(one.run)}, in ${shown(one.in)}`,
    `    one test: ${shown(one.one)}, seen in ${shown(one.report)}`,
  ]);
  const copy = prepare ? [`    a copy: made ready by ${shown(prepare.run)}, in ${shown(prepare.in)}`] : [];
  return [...each, ...copy].join("\n");
}
function saidChanged(line: LineOf<"changed">): string | null {
  const { launch, count, files, undone, saved, taken_out, knowledge, knowledge_saved } = line;
  const out_saved = line.taken_out_saved ?? saved;
  const copies = out_saved ? `; a copy is in ${out_saved}` : "";
  const back = [
    ...(taken_out ? [`named by nobody, and put back: ${shown(taken_out.join(", "))}${copies}`] : []),
    ...(knowledge
      ? [
          `knowledge, which only the script writes, put back: ${shown(knowledge.join(", "))}${knowledge_saved ? `; a copy is in ${knowledge_saved}` : ""}`,
        ]
      : []),
  ];
  const out = back.length > 0 ? back.map((one) => `  ${launch}: ${one}`).join("\n") : null;
  if (count === 0) return out;
  const names =
    shown(
      files
        .slice(0, 10)
        .map((one) => one.path)
        .join(", "),
    ) + (count > 10 ? ", ..." : "");
  const said = `  ${launch}: ${count} files ${undone ? "changed, and put back" : "changed"}: ${names}`;
  return out ? `${said}\n${out}` : said + copies;
}
function sayState({ of, task, run, to, phase, step, why, subject }: LineOf<"state">): string {
  if (run) return `${run} begins: ${phase}`;
  if (to === "supervising") return "step 6, the runs";
  if (of === "wave" && to === "closing")
    return `step 7, the closing${why === "rework" ? ", again: refused by its reader" : ""}`;
  if (of === "task")
    return `  ${task}: ${why === "rework" ? "refused, done again" : to === "passed" ? "passed" : "begins"}`;
  const again =
    why === "rework"
      ? ", again: refused by its reader"
      : why === "returned"
        ? ", again"
        : why === "retry"
          ? ", again: the diagnosis says so"
          : why === "answered"
            ? ", again: as answered"
            : "";
  if (why === "rework" && !phase && !step)
    return `the test command, again: ${shown(subject ?? "refused by its reader")}`;
  if (why === REQUEST_REFUSED) return `  no run is added: ${shown(subject ?? "")}`;
  if (why === "knowledge-dropped") return `nothing is learnt: ${shown(subject ?? "")}`;
  // The human is asked instead, if no direction is left.
  if (why === COMMIT_REFUSED) return shown(subject ?? "");
  if (phase === "diagnosis") return `diagnosis, as it does not pass: ${shown(subject ?? "")}`;
  if (to === "analysing") {
    return `step ${step}, ${STEPS[(step ?? 1) - 1]}${again}`;
  }
  return to === "running" ? `${phase}${again}` : to;
}

/** Unknown is never zero (CG-72). */
function tokensOut({ figures }: LineOf<"launch-ended">): string {
  const all = total(Object.values(figures.tokens).map((one) => one.output));
  return all === null ? "tokens unknown" : `${tokensSaid(all)} tokens written`;
}

export const lastWords = (last: string): string =>
  last.trim() ? ["\nThe last program said:", ...last.trim().split("\n").map(shown)].join("\n  ") : "";

/** How the work ended (CG-B1). `last`: what the last program said, that this screen alone shows (FM-09). */
export function ending(
  run: State,
  every: readonly Line[],
  defect: string | null,
  last: string,
  pushed = "",
): string {
  const { id } = run.created;
  const over = run.what === "wave" ? run.result === "reached" : run.reason === null;
  const heard = over ? "" : lastWords(last);
  const { branch } = run.created.repositories.main;
  const rows =
    run.what === "wave"
      ? [
          endOf(run).map(shown).join(" ").trim(),
          ...deedsSaid(run.runs),
          ...debtSaid(run),
          commitsOf(run),
          `The page, which says what was left out, if anything: ${WAVES}/${id}/wave.md`,
        ]
      : [
          `${stateOf(run)} ${shown(run.reason ?? "")}`.trim(),
          ...deedsSaid([run]),
          ...debtSaid(run),
          run.committed ? `One commit, on the branch ${branch}.` : "Nothing is committed.",
          `The page: ${WAVES}/${id}/result.md`,
        ];
  const lines = [...afterwards(run, every), ...toSettle(run)];
  return [...rows, ...lines, pushed].filter((row) => row !== "").join("\n") + heard + words(defect);
}

/** What was begun and cannot be undone, then what the human allowed and nobody did (RN-70). */
const deedsSaid = (runs: readonly Run[]): string[] =>
  runs.flatMap((run) => [
    ...begunOn(run).map(
      (one) =>
        `${run.within ? `${run.within.run}: ` : ""}${deedWords(one)}. ${shown(one.action.command)}, on ${shown(one.action.target)}`,
    ),
    ...notRun(run).map(
      ({ deed: { action }, why }) =>
        `Allowed by the human, and not run${run.within ? `, in ${run.within.run}` : ""}: ${why}. ${shown(action.command)}`,
    ),
  ]);

/** The lines of `start` that the page of the dashboard keeps. */
const LAST_LINES = 30;
type Seen = Parameters<typeof statusOf>[0] & {
  /** The lock of this folder still holds it: it has not ended well. */
  readonly locked: boolean;
};

/** The page of the dashboard, of the work of this folder or of its last one (CG-95). */
export function dashboardOf(work: Seen, at: string): string {
  const { lines, locked, works } = work;
  const state = stateAfter(lines);
  const ended = state !== null && !locked && isOver(state);
  // What stays in `local/` is on the screen only (FM-09).
  const where = (words: string, defect: string | null, printed: Seen["printed"]) =>
    ended ? ending(state, lines, defect, words) : statusOf({ ...work, words, defect, printed });
  const clean = where("", null, undefined);
  const more =
    where(work.words, work.defect, work.printed) === clean
      ? ""
      : "\n`runizer status` says more: what stays on this machine only.";
  // The words of the end do not say what it took.
  const took = clean.includes("In all:") ? "" : `\n${inAll(lines)}`;
  const said = lines.flatMap((one) => saidOf(one) ?? []);
  const title = `${headOf(state, lines, works, locked)}: ${state?.created.title ?? work.id}`;
  return pageOfDashboard(title, at, `${clean}${took}${more}`, said.slice(-LAST_LINES), state, lines);
}
function headOf(state: State | null, lines: readonly Line[], works: boolean, locked: boolean): string {
  if (works) return pausedBy(lines) ? "paused" : "works";
  if (!state) return "stopped";
  if (isOver(state) && (!locked || !leavesNothing(state, lines))) return "over";
  if (isAsking(moving(state))) return "awaited";
  return isPaused(lines) ? "paused" : "stopped";
}

/** A refusal shows all that is wrong, each with what to type (CG-B6). */
export function refused(id: string, problems: readonly Problem[]): string {
  const each = problems.map(
    ({ found, type_this }) => `- ${shown(found)}${type_this ? `\n    ${shown(type_this)}` : ""}`,
  );
  return [`Refused (${id}):`, ...each, "Nothing was done."].join("\n");
}

/** The work stopped before its end. */
export function stopped(state: State | null, defect: string | null, left: readonly string[] = []): string {
  const where = state
    ? `${state.created.id} stopped ${placeOf(state)}. ${GO_ON}${leftSaid(left)}`
    : "The work stopped before it began.";
  return `${where}${words(defect)}`;
}
/** What nobody ends but the human (CG-65). */
const leftSaid = (left: readonly string[]): string =>
  left.length > 0
    ? ` It waits first for what cannot be undone, begun before and still moving. To end that: kill ${left.join(" ")}.`
    : "";
const GO_ON = "`runizer start`, without a need, goes on with it.";
/** What is to be put right, with the words of the harness if they say how (CG-B9). */
export function paused(state: State, lines: readonly Line[], last: string): string {
  const by = pausedBy(lines);
  const what = by && by.reason !== "asked" ? `\nTo put right: ${shown(by.text)}.` : "";
  const heard = by?.reason === "right-missing" ? lastWords(last) : "";
  return `${state.created.id} is paused ${placeOf(state)}.${what}${heard}${what ? "\nThen " : " "}${GO_ON}`;
}

/** The end of what the action printed that the question is about: `null`, not on this machine; nothing if it is about none. It may hold a secret:
 * it is on the screen of a terminal only. `false`: asked from elsewhere, by an assistant perhaps; the question says its place (FM-09, RN-46). */
export type Printed = string | false | null | undefined;
function printedSaid(printed: Printed): string[] {
  if (printed === undefined) return [];
  if (printed === null) return ["What it printed is not there: it stayed on the machine that ran it."];
  if (printed === false)
    return [
      "What it printed may hold a secret: the human alone reads it, by typing `runizer status` in a terminal.",
    ];
  const rows = printed.trim().split("\n").slice(-10).map(shown);
  return printed.trim()
    ? [["The last lines that it printed:", ...rows].join("\n  ")]
    : ["It printed nothing."];
}

/** What is awaited of the human, whole: they may have closed the conversation since (CG-60, CG-91). */
export function awaited(state: State, lines: readonly Line[], printed?: Printed): string {
  const now = moving(state);
  const { question } = now;
  if (!question) throw new Error("nothing is asked");
  const { opened } = question;
  const before = answersHere(lines, opened);
  return [
    `${state.created.id} waits for an answer, ${placeOf(state)}.`,
    "",
    `${opened.question}: ${shown(opened.asks)}`,
    // Each on its line, before any word of an agent: no text passes for one of them (CG-65).
    ...(opened.action
      ? [
          `  Command: ${shown(opened.action.command)}`,
          `  Folder:  ${opened.action.in === "." ? "the top of the project" : shown(opened.action.in)}`,
          `  Target:  ${shown(opened.action.target)}`,
        ]
      : []),
    `Why: ${shown(opened.why)}`,
    ...printedSaid(printed),
    ...opened.options.map(
      ({ id, option, follows }) => `  ${id.padEnd(7)}  ${shown(option)}: ${shown(follows)}`,
    ),
    `Advised: ${shown(opened.advice)}`,
    ...(now.what === "run" && now.began
      ? ["What you change meanwhile in the files of this work is taken in with your answer."]
      : []),
    ...(before > 0 ? [`Answered already at this same place: ${before}.`] : []),
    "",
    isOfLimit(question)
      ? "The answer is the human's alone, and the new total with it:"
      : "The answer is the human's alone. It may hold words of theirs, that the agents will read:",
    `    ${answerLine(question)}${isOfLimit(question) ? "" : ' "<words>"'}`,
  ].join("\n");
}

/** To be read after "stopped", "works". */
function placeOf(state: State): string {
  if (state.what === "wave" && state.state === "closing") return "in its closing";
  const run = state.what === "wave" ? state.runs.at(-1) : state;
  if (!run)
    return state.what === "wave" && state.step > 0
      ? `at the step ${state.step}, ${STEPS[state.step - 1]}`
      : "at its start";
  const at = run.committed ? "around its commit" : run.phase ? `in ${run.phase}` : "at its start";
  return `${at}${run.within ? ` of ${run.within.run}` : ""}`;
}
export const whereIs = (state: State): string =>
  state.reason === null ? `stopped ${placeOf(state)}` : `given up: ${state.reason}`;

/** Where it is; what is awaited, with the line to type; what moves; time and tokens (spec-06, section 7). */
export function statusOf(
  work: {
    readonly id: string;
    readonly lines: readonly Line[];
    readonly works: boolean;
    readonly defect: string | null;
    readonly words: string;
    readonly printed?: Printed;
    /** The processes of what cannot be undone, while it moves. */
    readonly left?: readonly string[];
  } | null,
): string {
  if (!work) return 'No work in this folder. To begin one: runizer start "<what you need>"';
  const { id, lines, works } = work;
  const state = stateAfter(lines);
  if (!state)
    return works
      ? `${id} begins.`
      : `${id} was cut before it began. Start again: runizer start "<what you need>"`;
  if (!works) {
    const left = isOver(state) && !leavesNothing(state, lines);
    const where = left
      ? `${id} is over, and left its files in this folder. ${howToGoOn(true)}`
      : isAsking(moving(state))
        ? awaited(state, lines, work.printed)
        : isPaused(lines)
          ? paused(state, lines, work.words)
          : stopped(state, work.defect, work.left);
    return [where, ...testsFound(lines), ...stopsSaid(lines), inAll(lines)].join("\n");
  }
  const by = pausedBy(lines);
  if (by?.reason === "harness-unavailable")
    return [
      `${id} waits, ${placeOf(state)}, since ${by.at.slice(11, 19)}: ${by.text}${waits(by)}.${lastWords(work.words)}`,
      "To try at once: runizer pause, then runizer start.",
      inAll(lines),
    ].join("\n");
  const { launch, tests } = moving(state);
  const acts = underWay(lines);
  const moves = acts
    ? `what cannot be undone, since ${acts.at.slice(11, 19)}, for as long as it takes: ${shown(acts.action.command)}. A pause waits for its end, unless the program that began it was killed${work.left?.length ? `. To end it: kill ${work.left.join(" ")}` : ""}`
    : launch && !launch.ended
      ? `${launch.started.activity}, by an agent (${launch.started.launch}), since ${launch.started.at.slice(11, 19)}`
      : tests && !tests.ended
        ? `the tests (${tests.started.tests})`
        : null;
  const flies = Boolean(launch && !launch.ended && !launch.cut);
  return [
    `${id} works, ${placeOf(state)}. To follow it: runizer start. To stop it: runizer pause.`,
    ...testsFound(lines),
    ...(moves ? [`Moving: ${moves}.`] : []),
    inAll(lines, flies),
  ].join("\n");
}
/** By MCP nobody reads again the first lines that showed them. */
const testsFound = (lines: readonly Line[]): string[] =>
  lines.flatMap((one) =>
    one.kind === "accepted" && one.activity === "test-command" ? [saidFound(one)] : [],
  );
/** The stop where it is now, and those before at the same place (CG-91). */
const stopsSaid = (lines: readonly Line[]): string[] => {
  const before = stopsHere(lines);
  return before > 0 ? [`Stops at this same place: ${before + 1}.`] : [];
};
/** What `start` says first, when it goes on. `lines`: those before it. */
export const goesOn = (id: string, lines: readonly Line[], left: readonly string[] = []): string =>
  [`${id} goes on.${leftSaid(left)}`, ...stopsSaid(lines)].join(" ");

const words = (defect: string | null): string =>
  defect ? `\nA defect of Runizer:\n${defect.split("\n").map(shown).join("\n")}` : "";
