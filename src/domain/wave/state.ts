// The state of a wave, computed from the lines alone (CG-01), and of whatever a journal holds.
import {
  type Activity,
  cutFrom,
  LEARNING,
  type Line,
  type LineContent,
  type LineOf,
  STEPS,
} from "../line.ts";
import {
  backTo,
  type Common,
  evolveLoop,
  evolvePaused,
  impossible,
  isOfLoop,
  isOver,
  newly,
  searchedBy,
} from "../loop.ts";
import { evolveQuestion, givesUpAtLimit, isAsking, type Question } from "../question.ts";
import { followed } from "../run/direction.ts";
import {
  beforeCode,
  deedSaidBy,
  evolve as evolveRun,
  leavesFiles,
  newRun,
  type Run,
  setAside,
  takenAgain,
} from "../run/state.ts";
import { isSearchedAgain, searchedAgain } from "../search.ts";
import type { Statement } from "../statements.ts";
import {
  evolveTests,
  goneOn,
  isOfTests,
  PASS_BEFORE,
  stillKnown,
  type Tested,
  testedBefore,
  type Whole,
} from "../tests.ts";
import { lastPart, needsOfPart } from "./parts.ts";

export interface Wave extends Common, Tested {
  readonly what: "wave";
  /** The step that moves, or the last one that did: from 1 to 5, and 0 before the first. */
  readonly step: number;
  /** Its runs that have begun, in order: only the last one may still move. */
  readonly runs: readonly Run[];
  /** The one that waits for a run added, out of `runs`: `at`, its place there; `fix`, that of the other in `added`. */
  readonly waiting: { readonly run: Run; readonly at: number; readonly fix: number } | null;
  /** None of them is left to begin: the wave did not stop before. */
  readonly runs_over: boolean;
  /** Where the last run left the project, seen when the closing began. */
  readonly closes_at: string | null;
  /** Why the closing stopped looking at the criteria, if it did (WV-91). */
  readonly unseen: string | null;
  /** What the tests passed before the first agent said of each criterion; `checks` holds what the closing says. */
  readonly today: Tested["checks"];
  /** The runs added to repair finished ones (WV-66). */
  readonly added: readonly Statement<"r">[];
  /** What the closings before said of the runs at fault. */
  readonly faults: readonly LineOf<"accepted">[];
  /** How many runs had begun at the last closing that went back to them. */
  readonly closed_after: number;
  readonly result: LineOf<"state">["result"];
  /** The answers on what cannot be undone, each for one run, before the first of them (WV-44). */
  readonly answers: readonly Question[];
  /** Of its closing: its knowledge is under way, or dropped; `barred`: none is asked for, before the criteria too. */
  readonly knowledge: "begun" | "dropped" | "barred" | null;
  /** What its closing wrote of knowledge, or dropped. */
  readonly learnt: LineOf<"knowledge-changed"> | null;
  /** Its closing is in no commit: its journal and its page are changed since the last one. */
  readonly closing_commit: "whole" | "changed" | "refused";
}
/** Runs added, in all (WV-66). */
export const MOST_ADDED = 3;
/** What one journal holds: a run alone, or a wave. */
export type State = Run | Wave;

export function stateAfter(lines: readonly Line[]): State | null {
  return lines.reduce<State | null>(evolve, null);
}

function evolve(state: State | null, line: Line): State {
  if (state) return state.what === "run" ? evolveRun(state, line) : evolveWave(state, line);
  if (line.kind !== "created") throw new Error(`line ${line.n}: ${line.kind} before the journal is created`);
  return line.what === "run"
    ? newRun(line)
    : {
        ...newly(line),
        ...testedBefore(line),
        what: "wave",
        step: 0,
        ...{ runs: [], waiting: null },
        runs_over: false,
        closes_at: null,
        unseen: null,
        today: {},
        ...{ added: [], faults: [], closed_after: 0 },
        result: undefined,
        answers: [],
        knowledge: null,
        learnt: null,
        closing_commit: "whole",
      };
}

export const stepOf = ({ step }: Wave) => STEPS[step - 1];

/** The reader of the document that ends at this step: steps 1 to 4 make one. */
export function reviewOf(wave: Wave): "review-analysis" | "review-roadmap" | null {
  if (stepOf(wave) === "roadmap") return "review-roadmap";
  return stepOf(wave) === "solution" ? "review-analysis" : null;
}

/** What is to be launched at this step, or at the closing: its author, then its reader (CG-45). */
export function awaited(wave: Wave): Activity | null {
  const { state, unseen } = wave;
  if (wave.question) return null;
  const all: readonly (Activity | null | undefined)[] = wave.stuck
    ? ["diagnosis"]
    : state === "analysing"
      ? [stepOf(wave), reviewOf(wave)]
      : state === "closing" && unseen === null
        ? ["observation", "review-observation", "review-request"]
        : [];
  return all.find((one) => one && !wave.accepted[one]) ?? null;
}

/** What moves now: the run under way of a wave, or the work itself. */
export function moving(state: State): State {
  const last = state.what === "wave" ? state.runs.at(-1) : undefined;
  return last && !isOver(last) ? last : state;
}

/** The runs that this one needs, and that are not done: it waits for them, or is lost with them (WV-40). */
export const missing = ({ runs }: Wave, { after }: Statement<"r">): string[] =>
  after
    .map((one) => one.run)
    .filter((id) => !runs.some((one) => one.within?.run === id && one.state === "done"));

/** A no to what it ends with: it is given up before it begins (WV-44). */
export const isRefused = ({ answers }: Wave, run: string): boolean =>
  answers.some(({ opened, closed }) => opened.run === run && closed?.option === "give-up");
export const WHY_REFUSED = "the human said no to what it ends with, which cannot be undone";

const begins = (line: Line): line is Line & LineOf<"state"> & { readonly run: string } =>
  line.kind === "state" && line.run !== undefined;
const isOfWave = (line: Line) => line.kind === "state" && line.of === "wave";

/** All that have begun, in order, with the one that waits. */
export const everyRun = ({ runs, waiting }: Wave): readonly Run[] =>
  waiting ? runs.toSpliced(waiting.at, 0, waiting.run) : runs;

/** The lines of a run: of a wave, those from its beginning, or from where it goes on, to the next one, or to what the wave says. */
export function linesOf(lines: readonly Line[], { within }: Run): readonly Line[] {
  if (!within) return lines;
  let mine = false;
  return lines.filter((one) => {
    if (begins(one) || one.kind === "taken-again") mine = one.run === within.run;
    else if (isOfWave(one)) mine = false;
    const here = mine;
    if (one.kind === "set-aside") mine = false;
    return here;
  });
}

/**
 * Nothing to go on with, nothing to lose: only a run given up once its code began leaves files. Until the human has
 * looked at them, set-up files changed are not those of a new start either (CG-24).
 */
export function leavesNothing(state: State, lines: readonly Line[]): boolean {
  const last = state.what === "wave" ? state.runs.at(-1) : state;
  return (
    isOver(state) &&
    !(last && leavesFiles(last)) &&
    !lines.some((one) => one.kind === "noted" && one.what === "set-up-changed")
  );
}

/** The work, or a run, ended well, whatever stopped it since: its commit is to make, or is made (CG-84). */
export function endedWell(lines: readonly Line[]): boolean {
  // What was learnt is dropped after this line, if the project refuses its commit (RN-72).
  const last = lines.findLast((one) => !["paused", "resumed", "knowledge-changed"].includes(one.kind));
  return last?.kind === "state" && ["done", "closed"].includes(last.to) && last.of !== "task";
}

/** Why it is paused, if it is: its last line says it. */
export function pausedBy(lines: readonly Line[]): (Line & LineOf<"paused">) | null {
  const last = lines.at(-1);
  return last?.kind === "paused" ? last : null;
}
/** With no program left: while the harness is unavailable, one is there, asleep (CG-92). */
export function isPaused(lines: readonly Line[]): boolean {
  const by = pausedBy(lines);
  return by !== null && by.reason !== "harness-unavailable";
}
/** The stops at the end of the journal: nothing was done since the first of them. */
export function stopsIn(lines: readonly Line[]) {
  const stops = lines.map((one) =>
    one.kind === "paused" || one.kind === "question-opened" || one.kind === "question-closed" ? one : null,
  );
  return stops.slice(stops.lastIndexOf(null) + 1).flatMap((one) => one ?? []);
}
/** What cannot be undone, begun, and no line says its end: what it changed of the project may be said after it. */
export function underWay(lines: readonly Line[]): (Line & LineOf<"action-started">) | null {
  const last = lines.findLast((one) => one.kind !== "foreign-change");
  return last?.kind === "action-started" ? last : null;
}
/** Whoever goes on after one of these takes the files of the work as they are (CG-89). */
export const goesOnWith = (lines: readonly Line[]): boolean =>
  stopsIn(lines).some(
    (one) =>
      one.kind === "question-closed" ||
      (one.kind === "paused" && ["files-changed", "yours-changed"].includes(one.reason)),
  );
/** The files of the first stop, if several follow each other: `null` after a cut (CG-90). */
export const filesAtStop = (lines: readonly Line[]): string | null =>
  stopsIn(lines).flatMap((one) => ("files" in one && one.files ? [one.files] : []))[0] ?? null;

/** The state of the files that a line holds (FM-52). */
function filesIn(line: Line): string | null {
  switch (line.kind) {
    case "launch-started":
      // One that does it once more, or goes on, is compared with the first one: that state is older than the last.
      return line.why === "malformed" || line.why === "cut" ? null : line.restore;
    case "changed":
      return line.after;
    case "state":
      return line.after ?? null;
    case "knowledge-changed":
    case "set-aside":
    case "taken-again":
      return line.files;
    case "tests-started":
    case "action-started":
      return line.restore;
    case "created":
    case "tests-ended":
    case "action-ended":
    case "paused":
    case "question-opened":
    case "resumed":
    case "noted":
      return line.files ?? null;
    default:
      return null;
  }
}
/** Where a cut goes back to: the last state that a line of the journal holds. */
export const lastFiles = (lines: readonly Line[]): string | null =>
  lines.map(filesIn).findLast((one) => one !== null) ?? null;

/**
 * How many times the work went on at the place where it is, in the same launch or the same tests (CG-91): one that
 * lacked a right is begun again there. The program that waited for the harness was not stopped, and an answer is counted apart.
 */
export function stopsHere(lines: readonly Line[]): number {
  const since = lines.findLastIndex((one) => ["accepted", "tests-ended", "state"].includes(one.kind));
  const here = lines.slice(since + 1);
  return here.filter((one, index) => {
    const before = here[index - 1];
    const slept = before?.kind === "paused" && before.reason === "harness-unavailable";
    return one.kind === "resumed" && one.after !== "answer" && !slept;
  }).length;
}

/** The files are as it left them: those of a run given up are not there any more. A closing since may have tested again. */
const lastDone = ({ runs, closed_after }: Wave) =>
  runs.slice(closed_after).findLast((one) => one.state === "done");
/** What the last pass showed on the files as the wave left them. */
export const passOf = (wave: Wave) => (lastDone(wave) ?? wave).complete;

/** The last complete pass that proved something, and that the wave keeps (CG-A1): nothing is left of what a run given up tested. */
const wholeOf = (wave: Wave) =>
  (["closing", "closed"].includes(wave.state) ? wave : (lastDone(wave) ?? wave)).whole;
/** That of the files that stay (FM-55), or of the run under way. */
export function keptIn(state: State): Whole | null {
  if (state.what === "run")
    return state.state === "given-up" && state.began ? state.whole_before : state.whole;
  const last = state.runs.at(-1);
  return last && !isOver(last) ? last.whole : wholeOf(state);
}

/** A complete pass is owed on what the work leaves, and the last one that it keeps (S-49). */
export function owed(state: State): Whole | null {
  const closes = ["closing", "closed"].includes(state.state);
  const done = state.what === "run" ? state.state === "done" : state.runs.some((one) => one.state === "done");
  const all = state.what === "run" || closes ? state.complete : passOf(state);
  return done && !all ? keptIn(state) : null;
}

const numberOf = (pass: string): number => Number(pass.slice(1));
/** Of those newly red in a complete pass, or broken by a run done before, those that the partial ones since the last had let pass
 * (CG-AB). */
export function missedBy(
  state: State,
  newly: readonly string[],
  earlier: readonly string[],
): readonly string[] {
  const { whole } = state;
  const done = state.what === "wave" ? state.runs : (state.within?.before ?? []);
  const some = done.some(
    ({ state: how, partial }) =>
      how === "done" && partial && whole && numberOf(partial.tests) > numberOf(whole.pass.tests),
  );
  if (!some) return [];
  return state.what === "wave" ? newly : earlier;
}

/** Nobody has tested the files as the work found them: what is red there now may have been so (CG-A9). */
export const isStartUnseen = (state: State): boolean =>
  (state.what === "run"
    ? state.departure === PASS_BEFORE
    : !state.runs.some((one) => one.state === "done")) &&
  state.created.tests !== undefined &&
  state.created.tests.files !== state.created.files;

/** Its journal goes on, and the numbers of launches and of passes too (FM-08). */
function begun(wave: Wave, line: Line & LineOf<"state"> & { readonly run: string }): Wave {
  const { created, runs, waiting } = wave;
  const { main } = created.repositories;
  const last = runs.at(-1);
  const taken = everyRun(wave).some((one) => one.within?.run === line.run);
  const other = waiting && line.run !== wave.added[waiting.fix]?.id;
  if (
    line.commit === undefined ||
    taken ||
    other ||
    isRefused(wave, line.run) ||
    (last && (!isOver(last) || leavesFiles(last)))
  )
    throw impossible(wave, line);
  // The branch is made by the first run whose code begins.
  const origin = runs.some((one) => !beforeCode(one)) ? main.branch : main.origin;
  const mine: LineOf<"created"> = {
    ...created,
    ...{ what: "run", id: `${created.id}-${line.run}` },
    repositories: { main: { ...main, origin, commit: line.commit } },
  };
  const found = foundBy(wave, line.run);
  // A yes is for the run that it names, and for no other one.
  const deeds = wave.answers.flatMap((one) =>
    one.opened.action && one.opened.run === line.run ? [deedSaidBy(one, one.opened.action, null)] : [],
  );
  // A part has its needs already: it starts at its design (RN-83).
  const needs = needsOfPart(runs, line.run);
  const run: Run = { ...newRun(mine), ...found, deeds, ...(needs && { accepted: { needs } }) };
  return { ...wave, runs: [...runs, evolveRun(run, line)] };
}
/** What a run finds of its wave when it begins, or goes on (WV-42). */
function foundBy(wave: Wave, run: string) {
  const { created, accepted, replaced, added, runs, launches, questions, passes, sample } = wave;
  const { limit, spent, priced, worked_ms, waiting } = wave;
  const last_pass = passOf(wave);
  // After a partial pass, the last complete one is still what the next is compared with (RN-51).
  const done = runs.findLast((one) => one.state === "done");
  const before = done ? (done.complete?.tests ?? done.departure) : created.tests ? PASS_BEFORE : null;
  const isDone = (id: string) => runs.some((one) => one.within?.run === id && one.state === "done");
  return {
    within: {
      ...{ wave: created.id, run, started: created.repositories.main.commit },
      ...{ accepted, replaced, added, before: runs },
      may_add: added.length < MOST_ADDED && added.every(({ id }) => id !== run && isDone(id)),
      may_cut: !cutFrom(run) && added.every(({ id }) => id !== run),
      deeds: everyRun(wave).flatMap((one) => one.deeds),
    },
    ...{ limit, spent, priced, worked_ms, launches, questions, passes, sample },
    whole: wholeOf(wave),
    // Red at a closing, or since, in a copy, it says nothing of a check.
    complete: last_pass?.problem === null && !waiting ? last_pass : null,
    known: stillKnown(lastDone(wave) ?? wave),
    departure: last_pass?.tests ?? before,
  };
}

/** The run under way waits: until the run added is over, only that one moves (WV-66). */
function waits(wave: Wave, line: LineOf<"set-aside"> & Line): Wave {
  const { runs, added } = wave;
  const last = runs.at(-1);
  if (!last?.within?.may_add || wave.waiting || last.within.run !== line.run) throw impossible(wave, line);
  const run = setAside(last, line);
  return { ...wave, runs: runs.slice(0, -1), waiting: { run, at: runs.length - 1, fix: added.length } };
}

/** It goes on where the project is now, as the last of the runs that have begun (WV-52). */
function goesOnAgain(wave: Wave, line: LineOf<"taken-again"> & Line): Wave {
  const { runs, waiting, added } = wave;
  const last = runs.at(-1);
  const over = runs.some((one) => one.within?.run === added[waiting?.fix ?? -1]?.id && isOver(one));
  if (waiting?.run.within?.run !== line.run || !over || (last && leavesFiles(last)))
    throw impossible(wave, line);
  const { created } = waiting.run;
  const { main } = created.repositories;
  const found = foundBy({ ...wave, waiting: null }, line.run);
  const run: Run = {
    ...{ ...waiting.run, ...found, complete_before: found.complete, whole_before: found.whole },
    created: { ...created, repositories: { main: { ...main, commit: line.commit } } },
  };
  return { ...wave, waiting: null, runs: [...runs, takenAgain(run, line)] };
}

/** The wave closes: what it made is put back already, and kept. */
function noMoreWaiting(wave: Wave): readonly Run[] {
  const { waiting } = wave;
  if (!waiting) return wave.runs;
  const reason = `it waited for ${wave.added[waiting.fix]?.id ?? "a run added"}, and the wave closed`;
  const run: Run = { ...waiting.run, state: "given-up", put_back: true, why: "closed", reason };
  return everyRun({ ...wave, waiting: { ...waiting, run } });
}

/** A line of the run under way, or of the one that has just ended: its commit may still be refused. */
function inRun(wave: Wave, last: Run, line: Line): Wave {
  const run = evolveRun(last, line);
  const { launches, questions, passes, limit, spent, priced, worked_ms } = run;
  const counted = { launches, questions, passes, limit, spent, priced, worked_ms };
  const last_part = run.state === "split" ? lastPart(run) : undefined;
  if (!last_part) return { ...wave, ...counted, runs: [...wave.runs.slice(0, -1), run] };
  // What ends a run that is cut ends its last part, with each yes that still holds (WV-65): one that a plan left out does not.
  const held = run.deeds.flatMap(({ asked }) => asked ?? []);
  const isHeld = ({ opened }: Question) => held.some((one) => one.opened.question === opened.question);
  const answers = [
    ...wave.answers.filter((one) => !isHeld(one)),
    ...held.map((one) => ({ ...one, opened: { ...one.opened, run: last_part } })),
  ];
  return { ...wave, ...counted, answers, runs: [...wave.runs.slice(0, -1), { ...run, deeds: [] }] };
}

function evolveWave(before: Wave, line: Line): Wave {
  const closes = (line.kind === "resumed" && line.close) || givesUpAtLimit(moving(before).question, line);
  const wave = closes ? { ...before, closing: true } : before;
  if (wave.state === "supervising") {
    if (begins(line)) return begun(wave, line);
    if (line.kind === "set-aside") return waits(wave, line);
    if (line.kind === "taken-again") return goesOnAgain(wave, line);
    if (line.kind === "statement-written" && line.statement.type === "r") return repaired(wave, line);
    const last = wave.runs.at(-1);
    if (last && !isOfWave(line)) {
      const now = inRun(wave, last, line);
      // Whatever becomes of this run, what somebody else committed is in the next ones.
      if (line.kind !== "resumed" || !line.commits) return now;
      return { ...now, runs: now.runs.map((one) => ({ ...one, whole: null })) };
    }
  }
  if (isAsking(wave) && line.kind !== "question-closed") throw impossible(wave, line);
  if (isOfLoop(line)) {
    if (line.kind === "launch-started" && wave.state === "closing" && LEARNING.includes(line.activity)) {
      // Its own document: its readings are counted from here (CG-47).
      const now = line.why === "first" ? { ...wave, readings: 0, earlier: {} } : wave;
      return evolveLoop({ ...now, knowledge: "begun" }, line);
    }
    if (line.kind === "launch-started" && line.activity !== (searchedBy(wave) ?? awaited(wave)))
      throw impossible(wave, line);
    return evolveLoop(wave, line);
  }
  if (isOfTests(line)) {
    // Before its first agent, then at its closing: nothing changes in between, but by its runs.
    // In its steps, only commands, of a fact, of a criterion, and the test of a criterion.
    const scope = line.kind === "tests-started" ? line.scope : wave.tests?.started.scope;
    const one = scope === "command" || (scope === "check" && stepOf(wave) === "objective");
    if (wave.state !== "closing" && (wave.state !== "analysing" || (wave.accepted.findings && !one)))
      throw impossible(wave, line);
    return evolveTests(wave, line);
  }
  switch (line.kind) {
    case "state":
      if (isSearchedAgain(wave, line)) return searchedAgain(wave, line);
      if (line.phase === "diagnosis") return stuckAt(wave, line);
      if (!mayMove(wave, line)) throw impossible(wave, line);
      if (wave.stuck && line.to === "analysing") return turned(wave, line);
      if (line.to !== "analysing") return further(wave, line);
      return { ...toStep(wave, line.step ?? 0), unmet: line.subject ?? null };
    case "noted":
      if (line.what === "commit-refused" || line.what === "commit-changed")
        return { ...wave, closing_commit: line.what === "commit-refused" ? "refused" : "changed" };
      if (!["not-observed", "set-up-changed", "knowledge-dropped"].includes(line.what)) return wave;
      if (wave.state !== "closing") throw impossible(wave, line);
      if (line.what === "knowledge-dropped")
        return { ...wave, knowledge: "dropped", launch: null, refused: null };
      return {
        ...{ ...wave, unseen: line.text, launch: null, refused: null },
        // No agent is asked once the set-up files are not those of the start.
        ...(line.what === "set-up-changed" ? { knowledge: "barred" as const } : {}),
      };
    case "foreign-change":
      return wave;
    case "question-opened":
    case "question-closed":
      if (wave.state !== "analysing") throw impossible(wave, line);
      return answeredOn({ ...evolveQuestion(wave, line), tests: null }, wave, line);
    case "paused":
      return evolvePaused(wave, line);
    case "resumed": {
      const now = goneOn(wave, line);
      if (!line.commits || wave.state !== "closing") return now;
      // The criteria are looked at on what is there now.
      const seen = { complete: null, partial: null, tests: null, checks: {}, launch: null, refused: null };
      return { ...backTo(now, "observation"), ...seen, closes_at: line.commits.to };
    }
    case "checked":
      // Of a test at the objective; of a command, once the reader of the analysis has passed, and run, unless the settings
      // forbid it (CG-6G).
      if (
        wave.launch ||
        (wave.state !== "closing" &&
          (awaited(wave) ||
            (stepOf(wave) !== "objective" &&
              !(stepOf(wave) === "solution" && (wave.tests || wave.created.settings.actions?.never.length)))))
      )
        throw impossible(wave, line);
      return { ...wave, tests: null, checks: { ...wave.checks, [line.check]: line.answer } };
    case "knowledge-changed":
      // Dropped after the last line, if the project refuses the commit of the closing (RN-72).
      if (wave.state !== "closing" && wave.state !== "closed") throw impossible(wave, line);
      return { ...wave, learnt: line };
    case "statement-written":
      return repaired(wave, line);
    case "created":
    case "set-aside":
    case "taken-again":
    case "action-started":
    case "action-ended":
      throw impossible(wave, line);
  }
}

/** On what cannot be undone, a no gives up the run that it names, and the wave goes on as after a yes (WV-44). */
function answeredOn(now: Wave, { question, answers }: Wave, line: Line): Wave {
  if (!question?.opened.action || line.kind !== "question-closed") return now;
  return { ...now, question: null, stuck: null, answers: [...answers, { ...question, closed: line }] };
}

/** Out of the steps, then to the closing, which may be done again for its reader, then to the end. */
function further(wave: Wave, line: LineOf<"state">): Wave {
  const { from, to, subject, why, result, commit, untested } = line;
  if (from === "closing" && line.phase === "retrospective") return learntAgain(wave);
  if (from === "closing")
    return to === "closing" ? backTo(wave, "observation") : { ...wave, state: to, result };
  const now = {
    ...wave,
    state: to,
    // What stopped it in its steps is said once: the closing does not look at that launch again.
    ...{ launch: null, refused: null },
    enlarged: false,
    ...(from === "analysing" ? { today: wave.checks, checks: {} } : {}),
  };
  if (to !== "closing") return now;
  const over = {
    reason: subject ?? "",
    // Closed between its runs, the one under way put back: the folder is what the wave made (WV-90).
    runs_over: why === "runs-over" || (why === "closed" && wave.state === "supervising"),
    closes_at: commit ?? null,
    readings: 0,
    earlier: {},
  };
  const known = stillKnown(lastDone(wave) ?? wave);
  return {
    ...now,
    ...over,
    waiting: null,
    runs: noMoreWaiting(wave),
    known,
    ...{ complete: untested ? null : passOf(wave), whole: wholeOf(wave) },
  };
}

/** A finished run is at fault: one more goes first, then the run that waits, or the closing made again (WV-66). */
function repaired(wave: Wave, line: LineOf<"statement-written"> & Line): Wave {
  const { statement } = line;
  const { added, faults, runs, waiting, launch, tests, knowledge, closing } = wave;
  const { observation: _, "review-observation": named, "review-request": said, ...accepted } = wave.accepted;
  const { observation: __, "review-observation": ___, ...earlier } = wave.earlier;
  const asked = named && said?.result["outcome"] === "pass" && !launch && !tests && !knowledge;
  const next = statement.type === "r" && statement.id === `fix${added.length + 1}` ? statement : null;
  if (!next || added.length >= MOST_ADDED || closing) throw impossible(wave, line);
  if (waiting?.fix === added.length) return { ...wave, added: [...added, next] };
  if (wave.state !== "closing" || !asked) throw impossible(wave, line);
  return {
    ...{ ...wave, state: "supervising", accepted, added: [...added, next], faults: [...faults, named] },
    ...{ closed_after: runs.length, checks: {}, runs_over: false, closes_at: null, refused: null },
    ...{ readings: 0, earlier },
  };
}

/** Its reader sends the knowledge of the closing back to its author: what they gave is kept for the next round. */
function learntAgain(wave: Wave): Wave {
  const { knowledge, "review-knowledge": said, ...accepted } = wave.accepted;
  const aside = [knowledge, said].filter((one) => one !== undefined);
  const earlier = { ...(knowledge && { knowledge }), ...(said && { "review-knowledge": said }) };
  return { ...wave, accepted, earlier, replaced: [...wave.replaced, ...aside] };
}

/** The step does not pass: a fresh agent is asked. */
function stuckAt(wave: Wave, line: LineOf<"state"> & Line): Wave {
  const phase = stepOf(wave);
  const here = line.of === "wave" && line.from === wave.state && line.to === "analysing";
  if (!phase || !here || wave.stuck || wave.state !== "analysing" || line.step !== wave.step)
    throw impossible(wave, line);
  const stuck = { phase, why: line.why, reason: line.subject ?? "" };
  return { ...wave, launch: null, refused: null, stuck };
}

/** The step named, and all those after it, whatever document they are in. */
function turned(wave: Wave, line: LineOf<"state"> & Line): Wave {
  const to = STEPS[(line.step ?? 0) - 1];
  const next = to && followed(wave, { to, kept: null, needs: null });
  if (!next) throw impossible(wave, line);
  return toStep(stepOf(wave) === "roadmap" ? backTo(next, "roadmap") : next, line.step ?? 0);
}

/** Forward, or back for a rework (WV-10). Another document begins with the last step. */
function toStep(wave: Wave, step: number): Wave {
  const now = { ...wave, state: "analysing", step } as const;
  const part = STEPS[step - 1];
  // The criteria may change: they are looked for again.
  const checks = step <= STEPS.indexOf("objective") + 1 ? {} : wave.checks;
  if (step <= wave.step && part) return { ...backTo(now, part), checks };
  if (step < STEPS.length) return now;
  // Made before, if the diagnosis came back from it: its names and what was found hold.
  const before = (["roadmap", "review-roadmap"] as const).flatMap((name) => {
    const last = wave.replaced.findLast((one) => one.activity === name);
    return last ? [[name, last]] : [];
  });
  return { ...now, readings: 0, enlarged: false, earlier: Object.fromEntries(before) };
}

/** The table of spec-02, section 2: any other move is refused (WV-10). */
function mayMove(wave: Wave, { of, from, to, step = 0, result, phase }: LineOf<"state">): boolean {
  if (of !== "wave" || from !== wave.state || isOver(wave)) return false;
  if (moving(wave) !== wave) return false;
  if (phase === "retrospective")
    return (
      from === "closing" && to === "closing" && !wave.launch && Boolean(wave.accepted["review-knowledge"])
    );
  if (to === "closing")
    return from !== "closing" || (!wave.launch && wave.accepted["review-observation"] !== undefined);
  if (to === "supervising") return wave.step === STEPS.length && !wave.launch && !awaited(wave);
  if (to === "closed") {
    // The criteria only: what knowledge was checked by changes no result (WV-91).
    const true_all = Object.entries(wave.checks).every(([id, one]) => !/^C\d+$/.test(id) || one === "yes");
    return (
      from === "closing" &&
      !wave.launch &&
      !wave.tests &&
      (result === "reached" ? true_all : result !== undefined)
    );
  }
  if (to !== "analysing" || from === "closing" || from === "supervising" || wave.launch || awaited(wave))
    return false;
  // Back only once its reader has spoken: within the same document.
  if (wave.stuck) return step >= 1 && step <= wave.step;
  const first = stepOf(wave) === "roadmap" ? STEPS.length : 1;
  return step === wave.step + 1 || (reviewOf(wave) !== null && step >= first && step <= wave.step);
}

type Move = Pick<LineOf<"state">, "to" | "why" | "step" | "result">;
export const moves = (wave: Wave, move: Move): LineContent => ({
  kind: "state",
  of: "wave",
  from: wave.state,
  ...move,
});
