// What is to be done now (EN-01): decided again at each line, never kept.

import { type Command, type CommandAction, judgedHarmless, seenByCommand, toTry } from "../commands.ts";
import { afterReading, READINGS, type Rounds } from "../document.ts";
import { isAgainst } from "../form.ts";
import { closes, DROPPED, itemOf, learning, type Operation, proposedIn, YES } from "../learn.ts";
import {
  type LineContent,
  type LineOf,
  LOCAL,
  ofPhase,
  type PLAN,
  type Place,
  type PlanAction,
} from "../line.ts";
import {
  afterLaunch,
  CLOSED,
  type Common,
  isOver,
  type LoopAction,
  launch,
  lookedAt,
  write,
} from "../loop.ts";
import { isReadAlone } from "../model.ts";
import { asks, CANNOT_UNDO, chosen, decided, PROTECTION, type Question } from "../question.ts";
import { testsReady } from "../search.ts";
import type { Statement, Statements } from "../statements.ts";
import { type Check, isDue, lastSeen, lookUp, PASS_BEFORE, type TestAction, tests } from "../tests.ts";
import type { Work } from "./code.ts";
import {
  askedBy,
  BROKEN_BEFORE,
  brokenBefore,
  givenUpBy,
  howItGoesOn,
  mayBeGiven,
  orAsked,
  placesOf,
  REQUEST_REFUSED,
  type Stuck,
} from "./direction.ts";
import type { Returned } from "./judge.ts";
import { checksByTest, MOST_FILES, type Needs, whyNotLight } from "./needs.ts";
import {
  type Deed,
  failedBefore,
  inAdvance,
  leavesFiles,
  mayBeCut,
  mayRun,
  type Phase,
  type Run,
} from "./state.ts";
import {
  actionsOfPlan,
  checksOfTask,
  commandsOfRun,
  commandsOfTask,
  isDoneOn,
  isHalfDone,
  RETURNS,
  TRIES,
  touched,
  workOf,
} from "./tasks.ts";
import { checksByReading, type Verdict } from "./verdict.ts";

type Results = Returned & Rounds<Returned>;

export type Action =
  | LoopAction
  | TestAction
  | CommandAction
  /** Runs what cannot be undone, once: a yes was typed for it, and nothing used it, or the settings allow it (RN-45). */
  | { readonly do: "plan-action"; readonly action: PlanAction; readonly in_advance?: true }
  /** Writes the knowledge that was accepted; `undo`: puts it back, a check that reads it having failed (RN-64), or the run being closed. */
  | { readonly do: "learn"; readonly undo: boolean }
  /** Makes the branch of the run and goes on it, then writes the line that begins the code. */
  | { readonly do: "branch"; readonly line: LineContent }
  /** Writes the line that ends the work and the pages, then commits them with what was verified, if there is anything. */
  | { readonly do: "commit"; readonly line: LineContent }
  /** Begins this run of the wave where the project is, if nobody moved it. */
  | { readonly do: "begin"; readonly run: string }
  /** Puts back what the run given up left, with a copy, for the next one (WV-51). */
  | { readonly do: "put-back" }
  /** Puts it back, and keeps it, while a run added repairs what an earlier one broke (WV-51). */
  | { readonly do: "set-aside" }
  /** Puts the work of the run that waited on what the project is now (WV-52). */
  | { readonly do: "take-again" };

/** The next action, or nothing: the run is over. `results` holds the results accepted so far. */
export function decide(run: Run, results: Results): Action | null {
  // Given up by the human, by `close` or by an answer, a run alone leaves the folder as before it: what it made is kept
  // aside (RN-73, WV-51).
  const dropped = run.closing || run.question?.closed?.option === "give-up";
  if (dropped && !run.within && leavesFiles(run))
    // Nor anything that it learnt.
    return run.learnt?.applied.length ? { do: "learn", undo: true } : { do: "put-back" };
  if (run.closing && !isOver(run) && run.question?.closed?.option !== "give-up")
    return (
      lookedAt(run) ??
      // Given up, it keeps nothing of what it learnt (RN-73).
      (run.learnt?.applied.length
        ? { do: "learn", undo: true }
        : write({
            kind: "state",
            of: "run",
            from: run.state,
            to: "given-up",
            why: "closed",
            subject: CLOSED,
          }))
    );
  if (run.question) return isOver(run) ? null : afterAnswer(run, run.question, results);
  const action = goesOn(run, results);
  if (action?.do !== "write" || action.line.kind !== "state" || action.line.to !== "given-up") return action;
  const places = (stuck: Stuck) => placesOf(run, results, stuck);
  return orAsked(run, action.line, { to: "running" }, { phase: placeOf(run), places });
}
const placeOf = ({ phase, stuck }: Run): Place => {
  const at = stuck ? stuck.phase : phase;
  if (at === null || at === "retrospective" || at === "closing" || at === "diagnosis")
    throw new Error("a run stops, and is nowhere");
  return at;
};

function goesOn(run: Run, results: Results): Action | null {
  const { needs, work, verdict } = results;
  if (isOver(run)) return null;
  if (run.state === "not-started") return write(begins("not-started", "needs", "launch-accepted"));
  const proposed = proposedIn(run.created);
  if (proposed && run.phase !== "closing") return byHuman(run, proposed);
  if (run.phase === "retrospective") return retrospective(run, results);
  if (run.launch) return afterLaunch(run, run.launch);
  if (run.phase && ofPhase(run.phase)) return testsReady(run, results) ?? plan(run, run.phase, results);
  if (run.phase === "diagnosis") return turn(run, results);
  if (run.phase === "code") {
    if (run.full || run.added.length > 0) return tasks(run, results);
    return work ? afterCode(run, work) : launch(run, "light-work");
  }
  if (!needs && !proposed) throw new Error("the code is written, and the needs are not known");
  if (needs && run.phase === "verification") {
    if (repair(run)) return write(begins("running", "code", "returned"));
    const seen = seenByTests(run, needs, results);
    return seen ?? (verdict ? afterVerdict(run, needs, results, verdict) : launch(run, "verification"));
  }
  // Nothing to change, nor knowledge: no commit (RN-71).
  return run.changed?.count || run.learnt?.applied.length ? { do: "commit", line: DONE } : write(DONE);
}

/** No agent has a part in it: what loosens a protection is written as the human read it, once they typed yes (WV-94, CG-67). */
function byHuman(run: Run, one: Operation): Action {
  if (run.phase === "retrospective")
    return run.learnt ? write(closes("learnt")) : { do: "learn", undo: false };
  // Only a yes gives a direction to this run.
  if (run.directions.length > 0)
    return { do: "branch", line: begins("running", "retrospective", "answered") };
  const { text = "" } = one as { text?: string };
  const what =
    one.do === "add"
      ? `${one.type}, ${one.title} (${one.description})`
      : `${one.do}, as ${"why" in one ? one.why : ""}`;
  return asks(run, {
    ...{
      phase: "needs",
      cause: PROTECTION,
      why: "an agent proposed it, and its reader said that it loosens a protection",
    },
    asks: "Is it written? You alone say yes, in a terminal.",
    options: [
      {
        ...YES,
        follows: `in \`${itemOf(one)}\`, as confirmed by you: ${what}: ${text}`,
        goes_on_at: "needs",
      },
    ],
    advice: "yes only if you accept to lose this protection",
  });
}

/** Once verified, alone or in a wave, it says what the project should keep (spec-03, section 7). */
const retrospective = (run: Run, results: Results): Action | null =>
  learning(run, results, {
    author: "retrospective",
    attempt: run.readings + 1,
    rework: {
      ...{ kind: "state", of: "run", from: "running", to: "running" },
      ...{ phase: "retrospective", why: "rework" },
    },
    checks: commandsOfRun(results),
    over: (why) => write(why === undefined ? closes("learnt") : closes(DROPPED, why)),
  });

/** A fresh agent says where the work goes on; its direction is followed, or told to the human. */
function turn(run: Run, results: Results): Action {
  const { diagnosis } = results;
  const { stuck } = run;
  // A refused commit comes here whatever was given before: nobody has counted yet (RN-72, CG-53).
  if (!diagnosis && stuck && !mayBeGiven(run))
    return howItGoesOn(run, stuck, stuck.reason, placesOf(run, results, stuck));
  if (!diagnosis) return launch(run, "diagnosis");
  const { goes_on_at, different, check_wrong, run_at_fault } = diagnosis.fields;
  if (run_at_fault) {
    const { "review-request": said } = results;
    if (!said) return launch(run, "review-request");
    const against = said.statements.F.find(isAgainst);
    if (!against) return { do: "set-aside" };
    const subject = `${stuck?.reason}; and a run added to repair it was refused: ${against.text}`;
    return write({ ...begins("running", "diagnosis", REQUEST_REFUSED), subject } as LineContent);
  }
  // A check is corrected where it was written, and read again with the plan, by another agent (CG-52).
  const place = check_wrong ? "needs" : goes_on_at;
  if (place === null) return askedBy(run, diagnosis.fields);
  return goesTo(run, results, place, "retry", `Do what the diagnosis says, and nothing else:\n${different}`);
}

/** The answer of the human is followed (CG-64). */
function afterAnswer(run: Run, question: Question, results: Results): Action {
  const { goes_on_at } = chosen(question);
  if (goes_on_at === null) return givenUpBy(run, question);
  const todo = `Settle what was refused, as the human decided, and nothing else:\n${run.stuck?.reason}\n${decided(question)}`;
  return goesTo(run, results, goes_on_at, "answered", todo);
}

/** Before the code, it is put back; after its verification, one task more does what is asked. */
function goesTo(run: Run, results: Results, place: Place, why: string, todo: string): Action {
  if (ofPhase(place) && run.began && !run.put_back) return { do: "put-back" };
  if (place === "code" && run.stuck?.phase === "verification" && !repair(run))
    return write(oneMore(run, results, todo));
  return write(begins("running", place as Phase, why));
}

/** The needs, then for a run that is not light its design and its planning, and one reader for the three. */
function plan(run: Run, phase: (typeof PLAN)[number], results: Results): Action {
  const { needs } = results;
  const look = needs && lookUp(run, checksByTest(needs));
  if (look) return look;
  if (!results[phase]) return launch(run, phase, run.readings + 1);
  const allTrue = () => needs?.statements.K.every((one) => run.checks[one.id] === "already-true");
  if (phase === "needs" && needs) {
    if (allTrue()) return { do: "branch", line: begins("running", "verification", "nothing-to-change") };
    return run.full || whyNotLight(needs)
      ? (cut(run, needs, results) ?? write(begins("running", "design", "checks-known")))
      : { do: "branch", line: begins("running", "code", "checks-known") };
  }
  if (phase === "design") return write(begins("running", "planning", "result-accepted"));
  if (!results["review-plan"]) return launch(run, "review-plan", run.readings + 1);
  const said = afterReading(run, results, "review-plan");
  if (!said)
    return (
      forbidden(run, results) ??
      tried(run, results) ??
      toAllow(run, results) ??
      (allTrue()
        ? { do: "branch", line: begins("running", "verification", "nothing-to-change") }
        : { do: "branch", line: begins("running", "code", "plan-accepted") })
    );
  if ("refused" in said) return givenUp("not-verified", `the plan was ${said.refused}`);
  return write(begins("running", said.again as Phase, "rework"));
}

/** It holds several results: once another agent agrees, its parts take its place (RN-80 to RN-82). Refused, it goes on whole. */
function cut(run: Run, { fields: { parts } }: Needs, results: Results): Action | null {
  if (!parts || !mayBeCut(run)) return null;
  if (!results["review-request"]) return launch(run, "review-request");
  return write({ kind: "state", of: "run", from: "running", to: "split", why: "parts-accepted" });
}

function toAllow(run: Run, results: Results): Action | null {
  const next = actionsOfPlan(run, results).find((one) => !one.deed && !mayRun(run, one));
  return next ? allowed(run, next, "planning") : null;
}

/** What the human forbids in advance is not asked: another approach is looked for (CG-6G). */
function forbidden(run: Run, results: Results): Action | null {
  const said = forbiddenIn(run, results.planning?.statements.I);
  return said === null ? null : sentBack(run, "design", "not-verified", said);
}
/** Of these actions, those that the settings forbid, for whoever makes the plan again. */
export const forbiddenIn = (state: Common, I: readonly Statement<"I">[] = []): string | null =>
  I.filter((one) => inAdvance(state, one) === "never")
    .map(
      ({ id, command, target }) =>
        `${id}: the human forbids this in the settings (\`actions.never\`), and under any other name too: ${command}, on ${target}. Find another approach`,
    )
    .join("; ")
    .slice(0, 1000) || null;

/** Read, and refused by the script: one round of the plan, as for a reader (CG-47). */
const sentBack = (run: Run, to: (typeof PLAN)[number], why: string, said: string): Action =>
  run.readings >= READINGS
    ? givenUp(why, said)
    : write({ ...begins("running", to, "rework"), subject: said } as LineContent);

/** The commands that waited for the reader, on today's project; one that cannot run goes back to its author (RN-11). */
function tried(run: Run, results: Results): Action | null {
  const commands = toTry(run, commandsOfRun(results));
  const next = commands.find((one) => !run.checks[one.id]);
  const before = { met: "already-true", unmet: "not-yet", cannot: "cannot-tell" } as const;
  if (next) return seenByCommand(run, next, judgedHarmless(results["review-plan"]), before, true);
  const cannot = commands.find((one) => run.checks[one.id] === "cannot-tell");
  if (!cannot) return null;
  const said = `${cannot.id}: this command cannot run here (not found, stopped, no answer, or forbidden by the settings): ${cannot.command}`;
  const back = results.needs?.statements.K.some((one) => one.id === cannot.id) ? "needs" : "planning";
  return sentBack(run, back, "check-not-run", said);
}

/** The command of one check, on the change. */
const tryOn = (run: Run, results: Results, command: Command): Action =>
  seenByCommand(run, command, judgedHarmless(results["review-plan"]), {
    ...({ met: "yes", unmet: "no", cannot: "no" } as const),
  });

/** The first task that has not passed: its work, its check by the script, its reader if it is sensitive (RN-40 to RN-43). */
function tasks(run: Run, results: Results): Action {
  const { needs, planning, task, "read-task": read } = results;
  if (!needs) throw new Error("the code of needs that are not known");
  // Each waits only for tasks listed before it (RN-30): their order is enough.
  const next = planning?.statements.T.find((one) => !run.tasks[one.id]) ?? repair(run);
  if (!next) return write(begins("running", "verification", "tasks-passed"));
  const { id, work } = next;
  const added = run.added.some((one) => one.id === id);
  if (!run.task) return write(taskMoves(id, "pending", "running", "next"));
  const { attempt } = run.task;
  if (!task) return added ? launch(run, "task", 1, "returned") : launch(run, "task", attempt);
  const stopped = afterFiles(run);
  if (stopped) return stopped;
  // Asked once, and seen by all the tests and the reader of the whole (CG-44).
  if (added) return write(taskMoves(id, "running", "passed", "to-verify"));
  const asked = checksOfTask(next, needs);
  const check = asked.find((one) => !run.checks[one.id]);
  if (check) return seenAlone(run, check);
  const commands = commandsOfTask(next, needs);
  const command = commands.find((one) => !run.checks[one.id]);
  if (command) return tryOn(run, results, command);
  const all = [...asked, ...commands.map((one) => ({ id: one.id, test: one.command }))];
  const no = all.filter((one) => run.checks[one.id] === "no").map((one) => `${one.id} (${one.test}): no`);
  if (no.length === 0 && isReadAlone(work) && !read) return launch(run, "read-task", attempt);
  const against = [...no, ...(read?.statements.F ?? []).filter(isAgainst).map(foundIn)];
  if (against.length === 0) return write(taskMoves(id, "running", "passed", "check-passed"));
  if (attempt < TRIES[run.created.settings.profile])
    return write(taskMoves(id, "running", "running", "rework"));
  return givenUp("task-failed", `${id}, done ${attempt} times, is still refused: ${against.join("; ")}`);
}

const repair = ({ added, tasks: done }: Run): Statement<"T"> | undefined =>
  added.find((one) => !done[one.id]);

/**
 * All that the verification refuses makes one task more, for a run of any form: its author sees the whole (RN-55). Then
 * all is verified again. Its returns used up, the run stops.
 */
function returned(run: Run, results: Results, why: string, refused: readonly string[]): Action {
  const { added, added_before } = run;
  const said = refused.join("; ");
  const again = added.length > 0 ? `verified ${added.length + 1} times, and still refused: ` : "";
  // Without any code nor any file named, nothing says what a repair may touch.
  if (touched(run, results).length === 0 || added.length - added_before >= RETURNS)
    return givenUp(why, again + said);
  return write(
    oneMore(
      run,
      results,
      `Settle what the verification of the whole change refused, and nothing else:\n${refused.map((one) => `- ${one}`).join("\n")}`,
    ),
  );
}

/** One task more, made by the script. */
function oneMore(run: Run, results: Results, text: string): LineContent {
  const { added } = run;
  const taken = [...(results.used ?? []), ...(results.planning?.statements.T ?? []).map((one) => one.id)];
  let number = 1;
  while ([...taken, ...added.map((one) => one.id)].includes(`T${number}`)) number += 1;
  return {
    kind: "statement-written",
    statement: {
      ...{ type: "T", id: `T${number}`, text },
      files: touched(run, results),
      ...{ from: [], after: [], work: "other" },
      check: { read: "the whole change", why: "all is verified again after it" },
    },
  };
}

/** The test of one check, run alone; then what it answers. */
function seenAlone(run: Run, { id, test, name }: Check): Action {
  const { tests: now } = run;
  if (!now?.ended) return tests(run, "check", [name]);
  if (now.ended.problem) return givenUp("check-not-run", `${id}: ${now.ended.problem}`);
  return write(checked(id, now.ended.seen.includes(name) ? "yes" : "no", test));
}

/** What the script sees of the change, before anybody reads it (RN-94). */
function afterCode(run: Run, work: Work): Action {
  const notLight = work.fields.not_light;
  if (notLight) return givenUp("not-light", `the work is not light after all: ${notLight}`);
  return afterFiles(run) ?? write(begins("running", "verification", "code-written"));
}

function afterFiles({ changed, full, allowed }: Run): Action | null {
  if (!changed) throw new Error("nobody has looked at what the code changed");
  if (!full && changed.count > MOST_FILES) {
    const most = `${changed.count} files are changed, ${MOST_FILES} at most in a light run`;
    return givenUp("not-light", `the work is not light after all: ${most}`);
  }
  // What follows reads the names: none may be missing.
  if (changed.files.length < changed.count) return tooLong;
  const { yours, saved } = changed;
  const asked = yours.filter((path) => !allowed.includes(path));
  if (asked.length === 0) return null;
  // The names last: many may be cut.
  const text = `put back what you need, from ${saved}, as the next start takes these files as they are, in the commit of this run: files that held your work, not committed, were changed by an agent: ${asked.join(", ")}`;
  return { do: "pause", reason: "yours-changed", text };
}

/** All of them by the clock, that comes sooner for a change that reaches nobody knows where, and for a run alone: nothing
 * tests after it, and its reader is told of the tests that are gone (CG-A3, RN-50). */
function scopeOf(run: Run, results: Results): "complete" | "partial" {
  // Nothing is tested after what cannot be undone.
  if (actionsOfPlan(run, results).length > 0) return "complete";
  const { effect = "unknown" } = workOf(results)?.fields ?? {};
  const may_wait = run.within && (effect === "known" || !run.began);
  return isDue(run, may_wait ? Number.POSITIVE_INFINITY : undefined) ? "complete" : "partial";
}

/** The tests, all of them or those that the change can break, on the change; each check that is a test is answered by its name (CG-C2), those of the tasks too. */
function seenByTests(run: Run, needs: Needs, results: Results): Action | null {
  const { checks, before, changed } = run;
  const actions = actionsOfPlan(run, results);
  // Before what cannot be undone, only a complete pass of this work serves (CG-A3).
  const mine = run.complete?.tests === PASS_BEFORE ? null : run.complete;
  const pass = actions.length > 0 ? mine : lastSeen(run);
  if (changed && changed.files.length < changed.count) return tooLong;
  const { planning } = results;
  const own = planning?.statements.T.filter((one) => !("length" in one.check)) ?? [];
  const asked = [...checksByTest(needs), ...own.flatMap((one) => checksOfTask(one, needs))];
  if (!pass)
    return tests(
      run,
      scopeOf(run, results),
      asked.map((one) => one.name),
    );
  // Tests that are not green say nothing by their names; the commands are tried all the same (RN-50).
  const next = pass.problem ? undefined : asked.find((one) => !checks[one.id]);
  if (next) return write(checked(next.id, pass.seen.includes(next.name) ? "yes" : "no", next.test));
  // What is begun and not done may have made any of them false: all that waits for no other action is looked at, and the
  // human, no agent, settles it (RN-46).
  const half = actions.some((one) => isHalfDone(run, one));
  const last = half ? undefined : actions.findLast(({ deed }) => isDoneOn(run, deed));
  const after = last && afterAction(run, results, last);
  if (after) return after;
  // What only an action of the plan makes true is looked at after it.
  const waited = half ? actions.filter(({ deed }) => !isDoneOn(run, deed)) : actions;
  const later = waited.flatMap(({ after }) => after.map((one) => one.id));
  const commands = commandsOfRun(results).filter((one) => !later.includes(one.id));
  const command = commands.find((one) => !checks[one.id]);
  if (command) return tryOn(run, results, command);
  // The criteria of the wave met by now: a change that breaks one is repaired in the run that made it (CG-A2).
  const due = (results.within?.due ?? []).filter((one) => !later.includes(one.id));
  const criterion = due.find((one) => !checks[one.id]);
  if (criterion)
    return seenByCommand(run, criterion, new Set(due.map((one) => one.id)), {
      ...({ met: "yes", unmet: "no", cannot: "no" } as const),
    });
  if (half) return null;
  const missing = asked.filter((one) => checks[one.id] === "no");
  const failed = [...commands, ...due].filter((one) => checks[one.id] === "no");
  const notSeen = failed.map(
    (one) => `${one.id}: this command does not give what was announced: ${one.command}`,
  );
  // Nothing that this run may touch would repair them: a finished one broke them (CG-A9).
  const { shown = [] } = brokenBefore(run) ?? {};
  if (pass.problem && shown.length > 0)
    return givenUp(
      BROKEN_BEFORE,
      `after the change, ${pass.problem}. Red before this run already, and green where the wave began: ${shown.join(", ")}`.slice(
        0,
        1000,
      ),
    );
  if (pass.problem)
    return returned(run, results, "tests-not-green", [`after the change, ${pass.problem}`, ...notSeen]);
  const strange =
    changed?.count === 0 ? [...asked, ...commands].filter((one) => before[one.id] === "not-yet") : [];
  if (missing.length + failed.length + strange.length === 0) return null;
  if (missing.length + failed.length === 0) {
    const ids = strange.map((one) => one.id).join(", ");
    return givenUp(
      "change-not-seen",
      `${ids}: true now and not before, though no file that git would keep changed`,
    );
  }
  const names = missing.map((one) => `${one.id} (${one.test})`).join(", ");
  const left = missing.filter((one) => run.left_red.includes(one.name)).map((one) => one.id);
  if (left.length > 0)
    return givenUp(
      "not-repaired",
      `${names}: a finished run broke the test of ${left.join(", ")}, and no run may be added to repair it`,
    );
  return returned(run, results, "check-not-seen", [
    ...(missing.length > 0 ? [`no test that passes has the name of these checks: ${names}`] : []),
    ...notSeen,
  ]);
}

/** The answers of the reader of the change, then its verdict: without a "yes" everywhere, no commit (RN-53, RN-54). */
function afterVerdict(
  run: Run,
  needs: Needs,
  results: Results,
  { passed, answers, findings }: Verdict,
): Action {
  const { checks } = run;
  const next = checksByReading(needs).find((one) => !checks[one.id]);
  const answer = answers.find((one) => one.check === next?.id);
  if (next && answer) {
    const proof = `read: ${answer.place}`;
    return write({ kind: "checked", check: next.id, answer: answer.answer === "yes" ? "yes" : "no", proof });
  }
  if (passed)
    return (
      itsActions(run, results) ??
      write(begins("running", run.looked ? "closing" : "retrospective", "verified"))
    );
  const against = [
    ...answers
      .filter((one) => one.answer !== "yes")
      .map((one) => `${one.check}: ${one.answer}, ${one.place}`),
    ...findings.filter(isAgainst).map(foundIn),
  ];
  return returned(
    run,
    results,
    "not-verified",
    against.map((one) => `the reader of the change refuses it: ${one}`),
  );
}

/** All the rest is verified: the script does what cannot be undone, one after the other, each once for a yes, or as the settings
 * allow. Nothing is tried again (RN-45, RN-46). */
function itsActions(run: Run, results: Results): Action | null {
  const one = actionsOfPlan(run, results).find(({ deed }) => !isDoneOn(run, deed));
  if (!one) return null;
  const { deed, command, in: folder, target } = one;
  if (mayRun(run, one))
    return {
      ...{ do: "plan-action", action: { command, in: folder, target } },
      ...(deed ? {} : { in_advance: true }),
    };
  return deed ? onceMore(run, one, deed, results) : allowed(run, one, "verification");
}

/** What the last action done gave, and what it broke: looked at before the next one, and before any reader (RN-46). */
function afterAction(run: Run, results: Results, one: OfPlan): Action | null {
  const harmless = new Set([
    ...judgedHarmless(results["review-plan"]),
    ...(results.within?.due ?? []).map((one) => one.id),
  ]);
  const no = one.after.find((look) => run.checks[look.id] === "no");
  if (no) return toPutRight(run, one, no, writtenAt(no, results));
  const next = one.after.find((look) => !run.checks[look.id]);
  return next ? seenByCommand(run, next, harmless, { met: "yes", unmet: "no", cannot: "no" }) : null;
}

type OfPlan = ReturnType<typeof actionsOfPlan>[number];
const ofAction = (
  run: string | undefined,
  { command, in: folder, target }: PlanAction,
  phase: Place = "verification",
) => ({
  ...(run ? { run } : {}),
  ...{ phase, cause: CANNOT_UNDO, action: { command, in: folder, target } },
});
const AND_OTHERS = "and at the other checks that are commands";
const looksAt = ({ after }: OfPlan): string =>
  `the script looks at ${after.map((look) => `${look.id} (${look.command})`).join(", ")}, ${AND_OTHERS}`;

/** As soon as the roadmap is accepted, for a run of the wave, or the plan, before any code (WV-44, RN-35). */
export function mayItBe(
  state: Common,
  one: Statement<"I">,
  { run, phase, next }: { readonly run: string | undefined; readonly phase: Place; readonly next: string },
): LoopAction {
  return asks(state, {
    ...ofAction(run, one, phase),
    why: `${one.id} of the ${phase === "roadmap" ? `roadmap, which ends ${run}` : "plan"}: ${one.text}. No other way: ${one.other_way}`,
    asks: "This cannot be undone. May the script run it?",
    options: [
      {
        ...{ id: "yes", option: "yes, once", goes_on_at: phase },
        follows: `the script runs it once, when all the rest of ${run ?? "this run"} is verified; ${next}`,
      },
    ],
    advice:
      "read the command, and what it will touch: you alone say yes, in a terminal. If it runs a file that this run writes, a reader judges that file before it is run. If you want a copy of what it touches, make it before you type yes",
  });
}

const allowed = (run: Run, one: OfPlan, phase: Place): Action =>
  mayItBe(
    run,
    failedBefore(run, one)
      ? {
          ...one,
          text: `another run of this wave ran it, and it failed or was cut: a part of it may be done. ${one.text}`,
        }
      : one,
    { run: run.within?.run, phase, next: `then ${looksAt(one)}` },
  );

const folderOf = ({ within, created }: Run): string => `${LOCAL}/waves/${within?.wave ?? created.id}/raw`;

/** It failed, was cut, or files of the work changed after it: what is done of it, only the human knows (CG-65). */
function onceMore(run: Run, one: OfPlan, { how, started, exit }: Deed, results: Results): Action {
  const { id, text } = one;
  const printed = started ? `. What it printed is in ${folderOf(run)}/action-${started.n}/output.txt` : "";
  const why =
    how === "done"
      ? `${id} is done, and files of this run changed after it. All is verified again`
      : how === "failed"
        ? `${id} was run, and ${exit === null ? "could not start, or was killed" : `ended with ${exit}`}: a part of it may be done${printed}`
        : `${id} was begun, and nothing says how it ended: it may be done${printed}`;
  const no = [...commandsOfRun(results), ...(results.within?.due ?? [])]
    .filter((look) => run.checks[look.id] === "no")
    .map((look) => `${look.id} (${look.command})`);
  const false_now = no.length > 0 ? `. Not true after it: ${no.join(", ")}` : "";
  return asks(run, {
    ...ofAction(run.within?.run, one),
    why: `${why}${false_now}. What it does: ${text}`,
    asks: "This cannot be undone. Is it to be done again?",
    options: [
      {
        ...{ id: "done", option: "it is done, and not again", goes_on_at: "verification" },
        follows: looksAt(one),
      },
      {
        ...{ id: "again", option: "again, once", goes_on_at: "verification" },
        follows: `the script runs it once more; then ${looksAt(one)}`,
      },
    ],
    advice:
      "look at what there is first; again only if it can be done twice. You alone say so, in a terminal",
  });
}

/** Where the run wrote this check: a criterion of the wave is corrected by no run. */
function writtenAt({ id }: Command, { needs, within }: Results): "needs" | "planning" | null {
  if (within?.due.some((one) => one.id === id)) return null;
  return needs?.statements.K.some((one) => one.id === id) ? "needs" : "planning";
}

/** What it was to give is not seen: it is put right, or the check is, where it was written (CG-52). */
function toPutRight(run: Run, one: OfPlan, no: Command, place: ReturnType<typeof writtenAt>): Action {
  const { id, text } = one;
  return asks(run, {
    ...ofAction(run.within?.run, one),
    why: `${no.id} is not true though ${id} is done: this command does not give what was announced: ${no.command}. What it said is in ${folderOf(run)}/P${run.passes}. What was to be had: ${text}`,
    asks: `${id} cannot be undone, and nothing tries it again. See what there is on its target, and put it right by hand`,
    options: [
      {
        ...{ id: "done", option: "put right", goes_on_at: "verification" },
        follows: `the script looks at ${no.id} again, ${AND_OTHERS}`,
      },
      ...(place
        ? [
            {
              ...{ id: "check", option: "the check is wrong", goes_on_at: place },
              follows: `your words say what is right: the ${place === "needs" ? "needs are made again with them, then the plan and" : "planning is made again with them, then"} the code. ${id} stays done`,
            },
          ]
        : []),
    ],
    advice: "look before you type anything: a part of it may be done",
  });
}

const foundIn = ({ id, text, place }: Statements["F"][number]): string => `${id}: ${text} (${place})`;

const checked = (check: string, answer: LineOf<"checked">["answer"], test: string): LineContent => ({
  kind: "checked",
  check,
  answer,
  proof: `test: ${test}`,
});

/** The end of a run that is verified. */
const DONE: LineContent = {
  ...{ kind: "state", of: "run", from: "running", to: "done", why: "verified" },
};

type State = LineOf<"state">["to"];
const taskMoves = (task: string, from: State, to: State, why: string): LineContent => ({
  ...{ kind: "state", of: "task" },
  ...{ task, from, to, why },
});

const begins = (from: "not-started" | "running", phase: Phase, why: string): LineContent => ({
  kind: "state",
  of: "run",
  from,
  to: "running",
  phase,
  why,
});

/** The run stops there: a fresh agent, then the human, says what comes next (CG-50, CG-60). */
const givenUp = (why: string, subject: string): LoopAction =>
  write({ kind: "state", of: "run", from: "running", to: "given-up", why, subject });
const tooLong = givenUp("too-many-files", "the names of the files changed are too long to be listed");
