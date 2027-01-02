// The state of a run, computed from the lines alone (CG-01).
import { type Line, type LineOf, mayChange, ofPhase, type PHASES, PLAN, type PlanAction } from "../line.ts";
import {
  backTo,
  type Common,
  evolveLoop,
  evolvePaused,
  impossible,
  isOfLoop,
  isOver,
  newly,
} from "../loop.ts";
import { evolveQuestion, isAsking, isSettled, type Question } from "../question.ts";
import type { Result } from "../result.ts";
import { isSearchedAgain, searchedAgain } from "../search.ts";
import { type Statement, statementsOf } from "../statements.ts";
import { evolveTests, goneOn, isOfTests, PASS_BEFORE, type Tested, testedBefore } from "../tests.ts";
import {
  COMMIT_REFUSED,
  directionOf,
  followed,
  NO_LONGER_FITS,
  REQUEST_REFUSED,
  type Stuck,
} from "./direction.ts";

export type Phase = (typeof PHASES)[number];

export interface Run extends Common, Tested {
  readonly what: "run";
  /** Of a wave: its name in the roadmap, the name of the wave, whose folder holds it, and what was there before it. */
  readonly within: {
    readonly wave: string;
    readonly run: string;
    /** The commit from which the wave started. */
    readonly started: string;
    readonly accepted: Common["accepted"];
    readonly replaced: Common["replaced"];
    readonly before: readonly Run[];
    /** The runs added until then, this one perhaps (WV-66). */
    readonly added: readonly Statement<"r">[];
    /** One more may be, for a test that an earlier run broke; never by one that was added itself. */
    readonly may_add: boolean;
    /** It may be cut in parts: neither a part, nor added (RN-81). */
    readonly may_cut: boolean;
    /** What became, in the other runs, of what cannot be undone. */
    readonly deeds: readonly Deed[];
  } | null;
  readonly phase: Phase | null;
  /** What the reader of its cut in parts said, and refused: it goes on whole, and this is asked once (RN-82). */
  readonly uncut: LineOf<"accepted"> | null;
  /** Designed and planned before its code; never light again (RN-14). */
  readonly full: boolean;
  /** The task under way: how many times it was asked, and its checks that were not true, with the pass that says it. */
  readonly task: Task | null;
  /** What each task that has passed gave. */
  readonly tasks: Readonly<Record<string, LineOf<"accepted">>>;
  /** What the readers of the code said, each before what came after: what they left open goes to the tasks after. */
  readonly read: readonly LineOf<"accepted">[];
  /** The tasks made by the script, after the verification of the whole. */
  readonly added: readonly Statement<"T">[];
  /** The launch that began the code: what the run changes is what changed since. */
  readonly began: (Line & LineOf<"launch-started">) | null;
  /** The files that the code changed, all its tasks together. */
  readonly changed: LineOf<"changed"> | null;
  /** Its commit holds the journal, so it is made just after the line that ends the run (CG-03). */
  readonly committed: boolean;
  /** Its retrospective is over: it is made once (RN-04). */
  readonly looked: boolean;
  /** What it wrote of knowledge, or dropped. */
  readonly learnt: LineOf<"knowledge-changed"> | null;
  /** What became of what cannot be undone: another plan does not undo it. The last one of an action says where it is. */
  readonly deeds: readonly Deed[];
  /** Each yes that an accepted plan did not hold: it allows nothing any more, and the human is told (RN-35, RN-70). */
  readonly left_out: readonly Deed[];
  /** Why it was given up, in one word. */
  readonly why: string | null;
  /** What it left is put back: the project is as its last commit again. */
  readonly put_back: boolean;
  /** Where it is. */
  readonly kept_in: string | null;
  /** The complete pass made before the code, by this work or by the one before. */
  readonly departure: string | null;
  /** Its branch is made: until then, the project is where it was. */
  readonly branched: boolean;
  /** The tasks added before the last direction: the returns are counted from there (CG-54). */
  readonly added_before: number;
  /** A hook changed its files at the commit, and they were verified once more: there is no third try before a direction (RN-72). */
  readonly reformatted: boolean;
  /** A hook kept it once from its commit, for good: what it made may hold a secret, and enters git by no other door (WV-51). */
  readonly was_refused: boolean;
  /** Tests that a run done before broke, and that none could be added to repair: they count against no run (WV-66). */
  readonly left_red: readonly string[];
  /** Names of tasks made by the script, for a code that is undone: never given again. */
  readonly gone: readonly string[];
  /** What they answered before the code, and the complete pass that they were looked for in. */
  readonly before: Run["checks"];
  readonly complete_before: Run["complete"];
  /** The last complete pass that proved something then: one made on a code that is not there any more is kept nowhere. */
  readonly whole_before: Run["whole"];
  /** The files with work of the human, not committed, that a pause has named: they go in its commit. */
  readonly allowed: readonly string[];
}

/** A file that the human has put back whole is theirs again: changed once more, it is named once more (CG-83). */
const stillAllowed = (run: Run): Run => ({
  ...run,
  allowed: run.allowed.filter((path) => run.changed?.files.some((one) => one.path === path)),
});

/** Of what cannot be undone: an answer of the human, or an execution by the script (RN-45). */
export interface Deed {
  readonly action: PlanAction;
  /** `allowed`: by a yes that no execution has used. `started`: no line says its end, and it may be done. */
  readonly how: "allowed" | "started" | "failed" | "done";
  /** The answer that says it; nothing for an execution. */
  readonly asked: Question | null;
  readonly started: (Line & LineOf<"action-started">) | null;
  readonly exit: number | null;
  /** The state of those of the work then: another one, and the human is asked again. */
  readonly files: string | null;
}
/** Before its code, and once: afterwards, it goes on whole whatever it holds (RN-81). */
export const mayBeCut = ({ within, uncut, directions, stuck }: Run): boolean =>
  Boolean(within?.may_cut) &&
  !uncut &&
  [stuck, ...directions.map((one) => one.stuck)].every((one) => !one || ofPhase(one.phase));
/** One letter changed, it is another one (CG-65). */
export const isSame = (one: PlanAction, other: PlanAction): boolean =>
  (["command", "in", "target"] as const).every((key) => one[key] === other[key]);
export const lastDeed = ({ deeds }: Pick<Run, "deeds">, action: PlanAction): Deed | undefined =>
  deeds.findLast((one) => isSame(one.action, action));
/** What the settings say of it, word for word: `never` wins (CG-6G). */
export function inAdvance({ created }: Common, { command, in: folder, target }: PlanAction) {
  const { allow = [], never = [] } = created.settings.actions ?? {};
  if (never.some((one) => one.command === command || one.target === target)) return "never";
  return allow.some((one) => isSame(one, { command, in: folder, target })) ? "allow" : null;
}
/** Another run of the wave began it, and it failed or was cut: nobody has said since that it is done (CG-6G). */
export const failedBefore = ({ within }: Run, action: PlanAction): boolean => {
  const last = within?.deeds.findLast((one) => one.how !== "allowed" && isSame(one.action, action));
  return last !== undefined && last.how !== "done";
};
/** By a yes that no execution has used, or by the settings as long as nothing became of it here, nor failed in another run. */
export function mayRun(run: Run, action: PlanAction): boolean {
  const deed = lastDeed(run, action);
  const said = inAdvance(run, action);
  if (said === "never") return false;
  return deed ? deed.how === "allowed" : said === "allow" && !failedBefore(run, action);
}
/** What the human says of it, by this answer: it may be run once, or it is done. */
export const deedSaidBy = (asked: Question, action: PlanAction, files: string | null): Deed => ({
  ...{ action, how: asked.closed?.option === "done" ? "done" : "allowed", asked, files },
  ...{ started: null, exit: null },
});
/** What was begun, whatever came of it: the world does not go back with the files (RN-70). */
export const begunOn = ({ deeds }: Run): Deed[] => deeds.filter((one) => one.how !== "allowed");
/** What became of it, in words: on the pages, on the screen and for the next runs. */
export const becameOf = ({ how, started, exit }: Deed): string =>
  how === "done"
    ? `done${started ? "" : ", as the human says"}`
    : how === "failed"
      ? `ended with ${exit ?? "no code"}, perhaps done in part`
      : "its end is not known";
/** Of a run that is over, what the human allowed and nobody ever did, with why (RN-70). */
export function notRun(run: Run): { readonly deed: Deed; readonly why: string }[] {
  if (!isOver(run)) return [];
  const { deeds, left_out, state } = run;
  const because = (why: string) => (deed: Deed) => ({ deed, why });
  const never = ({ action }: Deed) =>
    deeds.every((one) => one.how === "allowed" || !isSame(one.action, action));
  return [
    ...left_out
      .filter(({ action }) => !lastDeed(run, action))
      .map(because("the plan of its run does not hold it")),
    ...deeds
      .filter(never)
      .map(
        because(state === "done" ? "what it was to give was there already" : "its run was given up before"),
      ),
  ];
}

/** The execution that the open question is about. */
export const actionUnder = (run: Run): (Line & LineOf<"action-started">) | null => {
  const { action } = (isAsking(run) && run.question?.opened) || {};
  return (action && lastDeed(run, action)?.started) ?? null;
};

export interface Task {
  readonly id: string;
  readonly attempt: number;
  readonly failed: readonly { readonly check: string; readonly tests: string }[];
  /** The state of the files that it found, if it is not the first one. */
  readonly found: string | null;
}

export const newRun = (created: LineOf<"created">, within: Run["within"] = null): Run => ({
  ...newly(created),
  ...testedBefore(created),
  ...{ what: "run", within, phase: null, uncut: null, full: false, changed: null, committed: false },
  ...{
    task: null,
    tasks: {},
    read: [],
    added: [],
    began: null,
    departure: created.tests ? PASS_BEFORE : null,
    before: {},
    ...{ complete_before: null, whole_before: null, allowed: [] },
  },
  ...{ why: null, put_back: false, kept_in: null, branched: false },
  ...{ added_before: 0, left_red: [], gone: [], reformatted: false, was_refused: false },
  ...{ looked: false, learnt: null, deeds: [], left_out: [] },
});

/** The files are others: nothing that was seen of them holds. */
const UNSEEN = { complete: null, partial: null, checks: {} };

/** What the state is after this line. A line that this state cannot take is a damaged journal (DR-03). */
export function evolve(run: Run, line: Line): Run {
  // Nothing moves until the human has answered.
  if (isAsking(run) && line.kind !== "question-closed") throw impossible(run, line);
  if (isOfLoop(line)) {
    if (line.kind === "launch-started" && run.state !== "running") throw impossible(run, line);
    return withFiles(run, evolveLoop(run, line), line);
  }
  if (isOfTests(line)) {
    if (run.state !== "running") throw impossible(run, line);
    const seen = evolveTests(run, line);
    const { earlier = [], red = [] } = (line.kind === "tests-ended" && line.before) || {};
    const now = { ...seen, left_red: [...run.left_red, ...earlier.filter((one) => red.includes(one))] };
    // What it began from does not hold: it begins at the next pass.
    if (!now.known) return { ...now, departure: null };
    return { ...now, departure: now.departure ?? now.complete?.tests ?? null };
  }
  switch (line.kind) {
    case "created":
    // The wave takes them.
    case "set-aside":
    case "taken-again":
      throw impossible(run, line);
    case "state":
      return moved(run, line);
    case "foreign-change":
      return run;
    case "knowledge-changed": {
      // Refused with its commit, it may be all that there was to commit.
      const committed = run.committed && (line.applied.length > 0 || (run.changed?.count ?? 0) > 0);
      // Dropped from anywhere: files changed by others may have sent the run back.
      if (!run.learnt && run.phase !== "retrospective") throw impossible(run, line);
      return { ...run, learnt: line, committed };
    }
    case "question-opened":
    case "question-closed":
      if (run.state !== "running") throw impossible(run, line);
      return answeredOn({ ...evolveQuestion(run, line), tests: null }, run, line);
    case "action-started":
    case "action-ended":
      return acted(run, line);
    case "paused":
      // Named once, what held work of the human goes in the commit (CG-83).
      return {
        ...evolvePaused(run, line),
        ...(line.reason === "yours-changed" && run.changed ? { allowed: run.changed.yours } : {}),
      };
    case "resumed":
      return stillAllowed(
        takenIn(
          {
            ...goneOn(run, line),
            ...(line.close ? { closing: true } : {}),
            // Its code undone, what somebody else committed is still there.
            ...(line.commits ? { whole_before: null } : {}),
          },
          line,
        ),
      );
    case "noted":
      return line.what === "put-back" ? { ...run, put_back: true, kept_in: line.kept ?? null } : run;
    case "checked":
      return checked(run, line);
    case "statement-written":
      if (
        !["verification", "diagnosis"].includes(run.phase ?? "") ||
        run.launch ||
        run.tests ||
        run.state !== "running" ||
        line.statement.type !== "T"
      )
        throw impossible(run, line);
      return { ...run, added: [...run.added, line.statement] };
  }
}

/** The human allows what cannot be undone, did it or put it right: what a command says after it is looked at again (RN-46). */
function answeredOn(now: Run, { question, deeds, changed }: Run, line: Line): Run {
  const asked = question && line.kind === "question-closed" && { ...question, closed: line };
  if (!asked || !isSettled(asked) || !asked.opened.action) return now;
  const deed = deedSaidBy(asked, asked.opened.action, changed?.after ?? null);
  return { ...(deed.how === "done" ? toLookAt(now) : now), deeds: [...deeds, deed] };
}
/** What was begun, even if it failed or was cut, may have changed whatever a command sees, true or not before it (RN-46). */
function toLookAt(run: Run): Run {
  const { needs } = run.accepted;
  const K = needs ? statementsOf(needs.result as unknown as Result, ["K"]).K : [];
  const keeps = (id: string) => K.some((one) => one.id === id && !("command" in one.see));
  return { ...run, checks: Object.fromEntries(Object.entries(run.checks).filter(([id]) => keeps(id))) };
}

/** One yes, one execution, or one that the settings allow: a line that would be another one is refused (CG-65). */
function acted(run: Run, line: Line & LineOf<"action-started" | "action-ended">): Run {
  const { deeds, changed } = run;
  const last = deeds.at(-1);
  if (line.kind === "action-ended") {
    if (last?.how !== "started") throw impossible(run, line);
    const how = line.exit === 0 ? "done" : "failed";
    return { ...run, deeds: [...deeds.slice(0, -1), { ...last, how, exit: line.exit }] };
  }
  const busy = run.state !== "running" || run.phase !== "verification" || run.launch || run.tests;
  if (busy || !mayRun(run, line.action)) throw impossible(run, line);
  const now = { action: line.action, how: "started", asked: null, started: line, exit: null } as const;
  return { ...toLookAt(run), deeds: [...deeds, { ...now, files: changed?.after ?? null }] };
}

/** A yes that this plan, now accepted, does not hold serves no other one (RN-35). */
function heldBy({ deeds, left_out, accepted: { planning } }: Run): Pick<Run, "deeds" | "left_out"> {
  const planned = planning ? statementsOf(planning.result as unknown as Result, ["I"]).I : [];
  const held = ({ how, action }: Deed) => how !== "allowed" || planned.some((one) => isSame(one, action));
  return { deeds: deeds.filter(held), left_out: [...left_out, ...deeds.filter((one) => !held(one))] };
}

/** What a launch says of the files, beyond what it does in a wave too. */
function withFiles(before: Run, run: Run, line: Line): Run {
  if (line.kind === "launch-started")
    return mayChange(line.activity) && !run.began ? { ...run, began: line } : run;
  if (line.kind === "accepted" && line.activity === "review-plan" && line.result["outcome"] === "pass")
    return { ...run, ...heldBy(run) };
  if (line.kind === "accepted" && line.activity === "review-request" && run.phase === "needs") {
    const { "review-request": _, ...accepted } = run.accepted;
    return line.result["outcome"] === "pass" ? run : { ...run, accepted, uncut: line };
  }
  const code = before.launch !== null && mayChange(before.launch.started.activity);
  // Whatever comes of this launch, the human must know the files that it leaves.
  // What one that was stopped wrote is not there, if it was put back: its branch may have kept it from being (CG-16).
  const gone = before.launch?.ended?.ended === "stopped" && line.kind === "changed";
  if (code && line.kind === "changed" && !(gone && (line.undone || line.count === 0))) {
    // The reader of the whole is told what every task left, unless a later one named it.
    const all = new Set([...(run.changed?.taken_out ?? []), ...(line.taken_out ?? [])]);
    const taken_out = [...all].filter((path) => !line.files.some((one) => one.path === path));
    return { ...run, changed: taken_out.length > 0 ? { ...line, taken_out } : line };
  }
  // Once the code is written, what the tests said before says nothing any more.
  if (code && line.kind === "accepted")
    return { ...run, ...UNSEEN, task: run.task && { ...run.task, failed: [] } };
  return run;
}

/** The `why` of a run that goes back to its verification after its commit. */
export const REFORMATTED = "reformatted-by-hook";

/** A hook changed them at the commit: nothing that was seen of them holds, and all is verified again, once (RN-72). */
function reformatted(run: Run, line: LineOf<"state"> & Line): Run {
  const { after } = line;
  if (run.state !== "done" || !run.committed || !run.changed || run.reformatted || !after)
    throw impossible(run, line);
  const { verification: said, ...accepted } = run.accepted;
  return {
    ...{ ...run, accepted, ...UNSEEN, changed: { ...run.changed, after } },
    read: said ? [...run.read, said] : run.read,
    ...{ state: line.to, phase: "verification", committed: false, reformatted: true, was_refused: true },
  };
}

/** The files of the run are the same, in another state of the project: what was done on them still is (RN-45). */
const onTheSame = ({ deeds, changed }: Run, after: string): Deed[] =>
  deeds.map((one) => (one.files === changed?.after ? { ...one, files: after } : one));

/** The project refused the commit: another way is looked for, as if the run had stopped at its verification (RN-72). */
function refused(run: Run, line: LineOf<"state"> & Line): Run {
  const { after, why, subject = "" } = line;
  if (run.state !== "done" || !run.committed || !run.changed || !after) throw impossible(run, line);
  return {
    ...{ ...run, state: line.to, phase: "diagnosis", committed: false, changed: { ...run.changed, after } },
    ...{ was_refused: true, stuck: { phase: "verification", why, reason: subject } },
    // What was learnt is in this state too: nothing of the code has changed.
    deeds: onTheSame(run, after),
  };
}

/** Somebody else changed its files, and they are its own now: what was said of them does not hold any more (CG-8B). */
function takenIn(run: Run, { others, commits }: LineOf<"resumed">): Run {
  if (!others?.changed || !run.changed) return run;
  const now = { ...run, changed: { ...run.changed, ...others.changed } };
  // Nothing came in the work, and nothing went out of it; but a run alone has no closing to test what was committed.
  if ((!commits || run.within) && others.taken === null && others.changed.count === run.changed.count)
    return { ...now, deeds: onTheSame(run, others.changed.after) };
  const { verification: said, "read-task": read, ...accepted } = run.accepted;
  const { launch } = run;
  const reads = launch !== null && !mayChange(launch.started.activity);
  // What a reader said is not of these files any more. What it wrote is put back first: another one goes on for it.
  const reader = launch?.changed
    ? { launch: null, refused: null }
    : { launch: launch && { ...launch, cut: true } };
  return {
    ...{ ...now, accepted, ...UNSEEN },
    read: said ? [...run.read, said] : run.read,
    replaced: read ? [...run.replaced, read] : run.replaced,
    phase: run.phase === "closing" || run.phase === "retrospective" ? "verification" : run.phase,
    ...(reads ? reader : {}),
  };
}

function checked(run: Run, { check, answer }: LineOf<"checked">): Run {
  const { task, tests } = run;
  const no = task && tests && answer === "no" ? [{ check, tests: tests.started.tests }] : [];
  return {
    ...run,
    ...{ tests: null, checks: { ...run.checks, [check]: answer } },
    task: task && { ...task, failed: [...task.failed, ...no] },
  };
}

function moved(run: Run, line: LineOf<"state"> & Line): Run {
  if (isSearchedAgain(run, line)) return searchedAgain(run, line);
  if (line.of === "task") return movedTask(run, line);
  if (line.of === "run" && line.why === REFORMATTED) return reformatted(run, line);
  if (line.of === "run" && line.from === "done" && line.phase === "diagnosis") return refused(run, line);
  // The project refused the commit and wrote elsewhere, or changed it.
  if (line.of === "run" && run.committed && line.from === "done" && line.to === "given-up")
    return {
      ...{ ...run, state: line.to, reason: line.subject ?? "", why: line.why },
      committed: line.why === "commit-changed",
      was_refused: run.was_refused || line.why === COMMIT_REFUSED,
    };
  if (line.of !== "run" || line.from !== run.state || isOver(run)) throw impossible(run, line);
  if (line.why === REQUEST_REFUSED) return requestRefused(run, line);
  if (line.to === "split" && (!mayBeCut(run) || run.phase !== "needs" || !run.accepted["review-request"]))
    throw impossible(run, line);
  if (line.phase === "diagnosis") {
    const { phase } = run;
    if (phase === null || phase === line.phase || phase === "closing" || phase === "retrospective")
      throw impossible(run, line);
    const stuck = { phase, why: line.why, reason: line.subject ?? "" };
    return { ...run, ...{ launch: null, refused: null, tests: null, phase: line.phase, stuck } };
  }
  if ((run.phase === "diagnosis" || run.question) && line.to === "running") return turned(run, line);
  const back = PLAN.find(
    (one, index) => one === line.phase && PLAN.slice(index).some((now) => now === run.phase),
  );
  if (back) {
    // Only its reader sends a plan back. What is asked may change: the checks are looked for again.
    if (run.launch || !run.accepted["review-plan"]) throw impossible(run, line);
    // What the checks answer today is looked at again, their commands once this new plan is read.
    return { ...backTo(run, back), phase: back, checks: {}, unmet: line.subject ?? null };
  }
  if (line.phase === "retrospective" && run.phase === "retrospective") return backTo(run, "retrospective");
  const full = run.full || line.phase === "design";
  const given_up = line.to === "given-up";
  const reason = given_up ? (line.subject ?? "") : null;
  const why = given_up ? line.why : null;
  // Nothing to change, nor knowledge: no commit (RN-71).
  const to_commit = (run.changed?.count ?? 0) > 0 || (run.learnt?.applied.length ?? 0) > 0;
  const committed = line.to === "done" && to_commit;
  // Its own document: its readings are counted from here (CG-47).
  if (line.phase === "retrospective")
    return { ...run, state: line.to, phase: line.phase, readings: 0, earlier: {}, branched: true };
  const over =
    run.phase === "retrospective" ? { looked: true, launch: null, refused: null, tests: null } : {};
  const now = {
    ...run,
    ...over,
    state: line.to,
    phase: line.phase ?? run.phase,
    full,
    reason,
    why,
    committed,
  };
  if (line.phase === "code" && run.phase === "verification") {
    const { verification: said, ...accepted } = run.accepted;
    return { ...now, accepted, read: said ? [...run.read, said] : run.read };
  }
  if (line.phase === "code")
    return {
      ...{ ...now, before: run.checks, complete_before: run.complete, whole_before: run.whole },
      ...{ branched: true, enlarged: false },
    };
  // What was seen task by task is seen again on the whole; without any code, what was true at the start holds.
  if (line.phase !== "verification") return now;
  const held = Object.entries(run.began ? {} : run.checks).filter(([, answer]) => answer === "already-true");
  // From the plan: no code comes in between to keep it, and the checks are cleared later (RN-35).
  const before = run.phase && ofPhase(run.phase) ? run.checks : run.before;
  return { ...now, before, branched: true, enlarged: false, checks: Object.fromEntries(held) };
}

/** The work goes on where the diagnosis, or the human, says, and its loop is counted again (CG-54). */
function turned(run: Run, line: LineOf<"state"> & Line): Run {
  const { phase } = line;
  const { stuck, began, added } = run;
  if (!phase || phase === "retrospective" || phase === "closing" || phase === "diagnosis")
    throw impossible(run, line);
  const next = followed(run, {
    to: phase,
    needs: (phase === "needs" && (run.accepted.needs ?? run.earlier.needs)) || null,
    kept: began && ofPhase(phase) ? run.kept_in : null,
  });
  if (!stuck || !next) throw impossible(run, line);
  const now = { ...next, phase, added_before: added.length, reformatted: false };
  if (ofPhase(phase)) return replanned(now, phase, stuck);
  const { verification: said, ...others } = now.accepted;
  if (phase !== "code" && phase !== "verification") throw impossible(run, line);
  if (stuck.phase === "verification")
    return {
      ...{ ...now, accepted: others, read: said ? [...run.read, said] : run.read },
      // Without any code, what was seen at the start holds.
      ...(phase === "verification" && began ? { checks: {} } : {}),
    };
  if (phase !== "code" || stuck.phase !== "code") throw impossible(run, line);
  // Its files stay: who does it again goes on from there.
  return run.task ? { ...backTo(now, "task"), task: { ...run.task, attempt: 1, failed: [] } } : now;
}

/** Its reader refuses that a run be added: it counts as a direction, and another diagnosis is asked for (CG-55). */
function requestRefused(run: Run, line: LineOf<"state"> & Line): Run {
  const { stuck } = run;
  const { "review-request": said, ...accepted } = run.accepted;
  const left = { to: "verification", kept: null, needs: null, refused: true } as const;
  const next = run.phase === "diagnosis" && said ? followed({ ...run, accepted }, left) : null;
  if (!stuck || !next) throw impossible(run, line);
  return { ...next, enlarged: false, stuck: { ...stuck, reason: line.subject ?? "" } };
}

/** A finished run is at fault: this one waits for the run that repairs it (WV-51). It goes on at its verification. */
export function setAside(run: Run, line: LineOf<"set-aside"> & Line): Run {
  const { diagnosis, "review-request": request, verification: said, ...others } = run.accepted;
  // A repair under way is not taken again: the verification asks for what is still needed.
  const { task, "read-task": read, ...accepted } = others;
  const asked = diagnosis && directionOf(diagnosis).run_at_fault && request?.result["outcome"] === "pass";
  const left = { to: "verification", kept: null, needs: null } as const;
  const next = run.phase === "diagnosis" && asked ? followed(run, left) : null;
  if (!next) throw impossible(run, line);
  const added = run.added.filter((one) => run.tasks[one.id]);
  return {
    ...{ ...next, accepted, state: "waiting", phase: "verification", kept_in: line.kept ?? null },
    read: said ? [...run.read, said] : run.read,
    replaced: [...run.replaced, ...[task, read].filter((one) => one !== undefined)],
    ...{ task: null, added, added_before: added.length, reformatted: false },
    gone: [...run.gone, ...run.added.flatMap((one) => (added.includes(one) ? [] : [one.id]))],
  };
}

/** On what the run added has left; its checks are all looked at again (WV-52). What was seen then is of other files. */
export function takenAgain(run: Run, line: LineOf<"taken-again"> & Line): Run {
  const { began, changed, kept_in } = run;
  const { restore, at, unfit } = line;
  const now: Run = { ...run, state: "running", ...UNSEEN, green_before: [], stands_on: null };
  if (unfit !== undefined)
    return {
      ...{ ...now, phase: "diagnosis", put_back: true },
      stuck: { phase: "verification", why: NO_LONGER_FITS, reason: `${unfit}. It is kept in ${kept_in}` },
    };
  return {
    ...{ ...now, kept_in: null },
    began: began && { ...began, at, restore },
    changed: changed && { ...changed, ...line.changed },
  };
}

/** Another plan: the code made from the one before is undone, and nothing of it holds any more (RN-34). */
function replanned(run: Run, phase: (typeof PLAN)[number], stuck: Stuck): Run {
  if (run.began && !run.put_back) throw new Error("a plan is made again, and the code is still there");
  const { began, complete_before, whole_before } = run;
  const { "light-work": light, task, "read-task": _read, verification: _said, ...accepted } = run.accepted;
  const undone = [light, task, ...Object.values(run.tasks)].filter((one) => one !== undefined);
  const coded = !ofPhase(stuck.phase);
  // The code is undone, not what was found in it: the next reader of the whole answers it (CG-42).
  const last = lastReading(run);
  return {
    ...backTo({ ...run, accepted, replaced: [...run.replaced, ...undone] }, phase),
    // Its needs were not enough for a light run (RN-91).
    ...{ full: run.full || phase !== "needs" || coded },
    ...{ gone: [...run.gone, ...run.added.map((one) => one.id)] },
    ...{ task: null, tasks: {}, read: last ? [last] : [], added: [], added_before: 0 },
    ...{ began: null, changed: null, put_back: false, before: {}, allowed: [] },
    // The files are those of the start again: what was seen on them then holds, and is not run once more.
    ...(began ? { complete: complete_before, partial: null, whole: whole_before } : {}),
    checks: {},
  };
}

/** One task at a time: begun, done again after a failure, passed (spec-03, section 5). */
function movedTask(run: Run, line: LineOf<"state"> & Line): Run {
  const { task, tasks, accepted, launch, tests } = run;
  const { from, to, task: id } = line;
  if (run.phase !== "code" || run.state !== "running" || launch || tests || !id) throw impossible(run, line);
  if (from === "pending" && to === "running" && !task && !tasks[id]) {
    const found = run.changed?.after ?? null;
    return { ...run, ...{ readings: 0, earlier: {} }, task: { id, attempt: 1, failed: [], found } };
  }
  const { task: gave, "read-task": said, ...others } = accepted;
  if (from !== "running" || task?.id !== id || !gave) throw impossible(run, line);
  if (to === "running") return { ...backTo(run, "task"), task: { ...task, attempt: task.attempt + 1 } };
  if (to !== "passed") throw impossible(run, line);
  const read = said ? [...run.read, said] : run.read;
  return {
    ...run,
    accepted: others,
    earlier: {},
    task: null,
    tasks: { ...tasks, [id]: gave },
    read,
    enlarged: false,
  };
}

/** The last reading of the whole change, even when a repair was asked after it. */
export const lastReading = ({ accepted, read }: Run): LineOf<"accepted"> | undefined =>
  accepted.verification ?? readBefore({ read });
export const readBefore = ({ read }: Pick<Run, "read">): LineOf<"accepted"> | undefined =>
  read.findLast((one) => one.activity === "verification");

/** Files of its code are still in the project, and in no commit. */
export const leavesFiles = ({ state, began, put_back }: Run): boolean =>
  state === "given-up" && began !== null && !put_back;

/** Its branch is made just before its first code: until then, the project is where it was. */
export const beforeCode = ({ branched }: Run): boolean => !branched;
