// One turn after the other (EN-01): the state from the lines, what is to be done, do it, write the line.
import { join, normalize, relative } from "node:path";
import {
  briefOf,
  changeText,
  doubtsText,
  type Failure,
  type Job,
  launch,
  leftText,
  NOTHING_CHANGED,
  needsText,
  readAgainText,
  readingsText,
  reworkText,
  SET_UP,
  stepText,
  taskAgainText,
  taskText,
} from "../agents/index.ts";
import {
  type Action,
  type Activity,
  beforeCode,
  checksOfTask,
  decide,
  doubts,
  everyOne,
  failedIn,
  isDelicate,
  judge,
  listOfTexts,
  mayChange,
  modelFor,
  namesTaken,
  ofPart,
  type Part,
  passedIn,
  plannedFiles,
  type Results,
  type Run,
  readAgain,
  roundBefore,
  STEPS,
  type State,
  sampleOf,
  stateAfter,
  stopped,
  VERSION,
  type WorkKind,
  whyNotGreen,
  whyNotSeen,
  workOf,
} from "../domain/index.ts";
import { imprint, isFolder, readInside, remove } from "../files/index.ts";
import type { Journal } from "../journal/index.ts";
import { myself, stopwatch } from "../process/index.ts";
import { runTests } from "../shell/index.ts";
import {
  between,
  type Change,
  changedSince,
  LOCAL,
  look,
  namesFollowed,
  onNewBranch,
  type Point,
  position,
  putBack,
  saveAsBefore,
  takePoint,
  uncommitted,
  unseenSince,
  unstage,
} from "../workspace/index.ts";
import { doCommit, finish, givenUp, LONGEST_WORDS, METRICS } from "./end.ts";

export interface Begun {
  /** The top of the project. */
  readonly top: string;
  readonly journal: Journal;
  readonly harness_version: string | null;
  /** The files that set up Runizer and the harnesses, as they were at the start. */
  readonly set_up: ReadonlyMap<string, string>;
}

export const setUpOf = (top: string): Begun["set_up"] =>
  imprint(top, [".runizer", ...SET_UP.files], [LOCAL, METRICS, ...SET_UP.but]);

/**
 * They would take effect at the next launch: whoever changed them, an agent, the tests or somebody else, nothing goes
 * on with them (CG-24).
 */
function setUpChanged({ top, set_up }: Begun): string[] {
  const now = setUpOf(top);
  return [...new Set([...set_up.keys(), ...now.keys()])].filter((path) => set_up.get(path) !== now.get(path));
}

export async function work(begun: Begun): Promise<void> {
  const { journal, harness_version } = begun;
  journal.add({ kind: "worker-started", ...myself(), runizer: VERSION, harness_version });
  for (;;) {
    const state = stateAfter(journal.read().lines);
    if (!state) throw new Error("the journal is empty");
    const results = resultsOf(journal, state);
    const action = decide(state, results);
    if (!action) break;
    // Not before what a launch wrote is put back, nor once the end is decided.
    const wrong = action.do === "compare" || state.state === "closing" ? [] : setUpChanged(begun);
    if (wrong.length > 0) {
      const names = firstOf(wrong, (path) => path).slice(0, 10);
      journal.add(
        stopped(
          state,
          "set-up-changed",
          `set-up files changed since the start: ${names.join(", ")}. Put them back before another start`,
        ),
      );
      continue;
    }
    await act(begun, state, results, action);
  }
  finish(begun, (state) => resultsOf(journal, state));
  journal.add({ kind: "worker-ended", why: "over" });
}

/** One action is one call to a piece that acts, then its lines. */
function act(begun: Begun, state: State, results: Results, action: Action): Promise<void> | void {
  switch (action.do) {
    case "write":
      begun.journal.add(action.line);
      return;
    case "compare":
      return doCompare(begun, state, action);
    case "launch":
      return doLaunch(begun, state, results, action);
    case "judge":
      return doJudge(begun, state.created.need, results, action);
    case "test":
      return doTests(begun, asRun(state), action);
    case "look-up": {
      const { check, tests } = action;
      const answer = passedIn(begun.journal.raw(tests)).includes(check.name) ? "already-true" : "not-yet";
      begun.journal.add({ kind: "checked", check: check.id, answer, proof: `test: ${check.test}` });
      return;
    }
    case "branch":
      return doBranch(begun, asRun(state), action);
    case "commit":
      return doCommit(begun, asRun(state), results);
  }
}

function asRun(state: State): Run {
  if (state.what !== "run") throw new Error("a wave has no branch, no test and no commit yet");
  return state;
}

/** What a line of the journal can hold of a long list of files (FM-51); the first one is always there. */
function firstOf<T>(all: readonly T[], path: (one: T) => string): T[] {
  let size = 0;
  return all.slice(0, 100).filter((one, index) => {
    size += path(one).length;
    return index === 0 || size <= 10_000;
  });
}

type Of<K extends Action["do"]> = Extract<Action, { do: K }>;

async function doTests(begun: Begun, run: Run, { tests, scope, names }: Of<"test">) {
  const { top, journal } = begun;
  // Compared with what the code left, or before the code with what is there now.
  const before = run.changed?.after ?? (await takePoint(top));
  journal.add({ kind: "tests-started", tests, scope, names: [...names] });
  const elapsed = stopwatch();
  const seen = await runTests(
    top,
    run.created.settings.test,
    scope === "complete" ? null : (names[0] ?? ""),
    `${run.created.id}/${tests}`,
  );
  const duration_ms = elapsed();
  await doOthers(begun, run, { tests, before });
  journal.keepRaw(tests, seen);
  journal.add({
    ...{ kind: "tests-ended", tests, duration_ms, exit: seen.exit },
    ...{ passed: seen.passed.length, failed: seen.failed.length },
    seen: names.filter((name) => seen.passed.includes(name)),
    ...(scope === "complete" ? { sample: sampleOf(seen.passed) } : {}),
    problem: (scope === "complete" ? whyNotGreen(seen) : whyNotSeen(seen))?.slice(0, LONGEST_WORDS) ?? null,
  });
}

/**
 * The code of the tests runs with our rights, and may write anywhere. What it changes in the files that git follows
 * is put back (EN-39): it is no part of the work. The rest may be of the human: it is copied, said, and left.
 */
async function doOthers(
  { top, journal }: Begun,
  run: Run,
  { tests, before }: { tests: string; before: Point },
): Promise<void> {
  const { test } = run.created.settings;
  const ours = [join(test.in, test.report), ...(run.changed?.files.map((one) => one.path) ?? [])];
  // Somebody went elsewhere: these files are not those of before. The next step sees it, and stops.
  if (await movedTo(top, run)) return;
  // First: an ignored file that was staged by force would pass for a file of the project.
  await unstage(top);
  const since = (await changedSince(top, before)).filter((one) => !ours.includes(one.path));
  if (since.length === 0) return;
  const followed = new Set(await namesFollowed(top));
  const say = async (changes: Change[], put_back: boolean) => {
    if (changes.length === 0) return;
    const copies = join(journal.folder, "saved", put_back ? `${tests}-written` : tests);
    if (put_back) await putBack(top, before, changes, copies);
    else await saveAsBefore(top, before, changes, copies);
    const nothing = put_back ? "removed" : "added";
    journal.add({
      ...{ kind: "foreign-change", files: firstOf(changes, (one) => one.path).map((one) => one.path) },
      ...{ put_back, saved: changes.some((one) => one.how !== nothing) ? relative(top, copies) : null },
    });
  };
  await say(
    since.filter((one) => followed.has(one.path)),
    true,
  );
  await say(
    since.filter((one) => !followed.has(one.path)),
    false,
  );
}

function branchOf(state: State): string {
  const { origin, branch } = state.created.repositories.main;
  return state.what === "wave" || beforeCode(state) ? origin : branch;
}

/** Where the project went, if it is not any more where this work is. */
async function movedTo(top: string, state: State): Promise<string | null> {
  const { commit } = state.created.repositories.main;
  const now = await position(top);
  return now.branch === branchOf(state) && now.commit === commit
    ? null
    : `the project is now on ${now.branch ?? "no branch"} at ${now.commit}`;
}

/** Nobody may have moved since the start: the code would be made on something else than what was looked at. */
async function doBranch({ top, journal }: Begun, { created }: Run, { line }: Of<"branch">) {
  const { origin, commit, branch } = created.repositories.main;
  const now = await position(top);
  if (now.branch !== origin || now.commit !== commit) {
    const moved = `the project was on ${origin} at ${commit}, and is now on ${now.branch ?? "no branch"} at ${now.commit}`;
    journal.add(givenUp("project-moved", moved));
    return;
  }
  await onNewBranch(top, branch);
  journal.add(line);
}

/** What moved during a launch: undone if it had to change nothing (CG-14), with a copy (CG-8A). */
async function doCompare(
  { top, journal }: Begun,
  state: State,
  { launch: name, restore, undo: mayUndo, ...action }: Of<"compare">,
) {
  // What the code changes is seen as a whole, from its first launch.
  const { began, changed: before } =
    state.what === "run" && !mayUndo ? state : { began: null, changed: null };
  const since = began?.at ?? action.since;
  const { test } = state.created.settings;
  const report = join(top, test.in, test.report);
  // An agent that runs the tests leaves it: it is no part of the change.
  if (!isFolder(report)) remove(report);
  // On another branch, these files are not those of before: writing the old ones there would spoil it.
  const moved = await movedTo(top, state);
  // First: an ignored file that was staged by force would pass for a file of the project.
  if (!moved) await unstage(top);
  const after = await takePoint(top, restore);
  const all = await between(top, began?.restore ?? restore, after);
  const undo = mayUndo && !moved;
  // Hidden by a rule that this launch has written: it goes in no commit.
  const seen = mayUndo ? null : await unseenSince(top, since, after);
  const during = began ? (await between(top, restore, after)).map((one) => one.path) : [];
  const ours = [...during, ...(before?.files.map((one) => one.path) ?? [])];
  const changes = all.filter(
    ({ how, path }) =>
      // What moved between two launches is of the tests or of somebody else, and was said.
      (!began || ours.includes(path)) && (how !== "added" || !seen?.ignored.includes(path)),
  );
  // For a launch that may change nothing, all is put back: nobody asks whose it was.
  const mine = mayUndo ? [] : listOfTexts(journal.raw(name, YOURS));
  const yours = changes.filter((one) => one.how !== "added" && mine.includes(one.path));
  const copies = join(journal.folder, "saved", name);
  if (undo) await putBack(top, restore, changes, copies);
  else await saveAsBefore(top, began?.restore ?? restore, yours, copies);
  const copied = undo ? changes.some((one) => one.how !== "removed") : yours.length > 0;
  const { ignored } = seen ?? (await unseenSince(top, since, restore));
  // New, or of the human and written over: nobody can tell, and a secret must not go in a commit.
  const shown = seen?.shown.slice(0, 20).join(", ");
  const now = await look(top);
  const inside = now.out_of_reach.join(", ");
  journal.add({
    ...{
      kind: "changed",
      launch: name,
      count: changes.length,
      files: firstOf(changes, (one) => one.path),
      yours: firstOf(yours, (one) => one.path).map((one) => one.path),
      ignored: firstOf(ignored, (path) => path).slice(0, 20),
      ignored_count: ignored.length,
      after: undo ? restore : after,
      undone: undo && changes.length > 0,
    },
    saved: copied ? relative(top, copies) : null,
    // CG-87: what is written there is neither seen nor put back.
    moved:
      moved ??
      (now.local_not_ours
        ? ".runizer/local is not a folder of ours any more"
        : inside
          ? `nothing here can be seen nor put back: ${inside}`
          : shown
            ? `git ignored these files before, does not any more, and they were written: ${shown}. Whose they are cannot be told`
            : null),
  });
}

/** The files that hold work of the human when the code begins: they may have made some since the start. */
const YOURS = "yours.json";

async function doLaunch(
  begun: Begun,
  state: State,
  results: Results,
  { launch: name, activity, why, attempt }: Of<"launch">,
) {
  const { top, journal } = begun;
  const { id, harness, need, settings, repositories, models } = state.created;
  const { origin, commit } = repositories.main;
  // Done once more, it goes on from the files of the first one: what is seen afterwards is the work of both.
  const again = state.launch;
  const run = state.what === "run" ? state : null;
  const began = mayChange(activity) ? run?.began : null;
  const restore = again?.started.restore ?? (await takePoint(top));
  if (mayChange(activity)) {
    const yours = began ? journal.raw(began.launch, YOURS) : await uncommitted(top);
    journal.keepRaw(name, yours, YOURS);
  }
  const brief = briefOf({
    activity,
    need,
    settings,
    from: `\`${origin}\`, at the commit ${commit}${branchOf(state) === origin ? "" : `, on the branch \`${branchOf(state)}\``}`,
    inputs: [
      ...(run ? await inputsOf(begun, run, activity, results) : stepsOf(activity, results, need)),
      ...(run?.task && activity === "task" ? taskAgain(journal, run, results) : roundOf(activity, results)),
    ],
    refused: again && {
      errors: again.judged?.errors ?? [`no result was returned: ${again.ended?.words ?? ""}`],
      result: journal.raw(again.started.launch),
    },
  });
  const task = run?.task ? taskNamed(run.task.id, run, results) : null;
  const work = task?.work ?? hardest(run, results);
  const asked = modelFor(activity, settings.profile, work);
  const model = models[asked.size];
  journal.add({
    ...{ kind: "launch-started", launch: name, activity, why, attempt, ...asked, model_asked: model },
    ...(task ? { task: task.id } : {}),
    ...(work ? { work } : {}),
    ...{ inputs_bytes: Buffer.byteLength(brief), may_change: mayChange(activity), restore },
  });
  const elapsed = stopwatch();
  const order = { folder: top, brief, mark: `${id}/${name}`, model, effort: asked.effort };
  const launched = await launch(harness, order, journal.rawFolder(name));
  journal.keepRaw(name, launched.result);
  journal.add({
    ...{ kind: "launch-ended", launch: name, ended: launched.ended },
    ...(launched.words === "" ? {} : { words: launched.words.slice(0, LONGEST_WORDS) }),
    figures: { duration_ms: elapsed(), tokens: { ...launched.tokens } },
    tools_refused: launched.refused.slice(0, 20).map(({ to, what }) => ({ to, what: what.slice(0, 200) })),
  });
}

/** All the steps made before this one (WV-20). */
function stepsOf(activity: Activity, results: Results, need: string): Input[] {
  const steps = STEPS.flatMap((step) => accepted(step, results));
  if (activity === "review-analysis") steps.push(doubtful(results, need));
  const left = results["review-analysis"]?.statements.F.filter((one) => one.status === "open") ?? [];
  if (left.length > 0) steps.push({ title: "Left open by the reader of the analysis", text: leftText(left) });
  return steps;
}

async function inputsOf(
  { top, journal }: Begun,
  run: Run,
  activity: Activity,
  results: Results,
): Promise<Input[]> {
  const { created, full, changed, task, began } = run;
  const { needs } = results;
  if (!needs) return [];
  const T = results.planning?.statements.T ?? [];
  const seenTrue = T.filter((one) => run.tasks[one.id]).flatMap((one) => checksOfTask(one, needs));
  const passed = Object.fromEntries(seenTrue.map((one) => [one.id, "yes" as const]));
  const checks = { ...run.before, ...passed, ...run.checks };
  const asked = [
    { title: "The needs", text: needsText(needs, checks, { full, frozen: !full || !beforeCode(run) }) },
    ...accepted("design", results),
  ];
  const { commit: start } = created.repositories.main;
  const must_stay = results.planning?.fields.protected_tests ?? [];
  if (task) {
    const mine = taskNamed(task.id, run, results);
    const left = results["review-plan"]?.statements.F.filter((one) => one.status === "open") ?? [];
    const inputs = [
      ...asked,
      { title: "The task", text: taskText(mine, results, left, namesTaken("task", results), run.added) },
    ];
    if (activity === "task" || !results.task || !changed || !began) return inputs;
    // Of this task alone, whatever the number of times that it was done.
    const whole = changed.files.map((one) => one.path);
    const moved = await between(top, task.found ?? began.restore, changed.after);
    const files = moved.filter((one) => whole.includes(one.path));
    const seen = {
      ...changed,
      files,
      planned: mine.files,
      start,
      tests: checksOfTask(mine, needs).length,
      missing: [],
      must_stay,
    };
    return [...inputs, { title: "The change", text: changeText(results.task, seen) }];
  }
  if (run.phase === "verification" && !began)
    return [...asked, { title: "The change", text: NOTHING_CHANGED }];
  const work = workOf(results);
  if (!work || !changed)
    return [
      ...[...asked, ...accepted("planning", results)],
      ...(results.planning ? [doubtful(results, created.need)] : []),
    ];
  const seen = {
    ...changed,
    planned: plannedFiles(results),
    start,
    tests: null,
    must_stay,
    missing: noLonger(journal, run),
  };
  const unread = [...T.filter((one) => "read" in one.check && !isDelicate(one.work)), ...run.added];
  return [
    ...asked,
    { title: "The change", text: changeText(work, seen) },
    ...(unread.length > 0
      ? [{ title: "Tasks seen by a reading, that is yours", text: readingsText(unread) }]
      : []),
  ];
}

/** By their names: removed, renamed, ignored, or not reached any more. */
function noLonger(journal: Journal, { departure, complete }: Run): string[] {
  if (!departure || !complete) return [];
  const now = new Set(passedIn(journal.raw(complete.tests)));
  return [...new Set(passedIn(journal.raw(departure)))].filter((name) => !now.has(name));
}

function taskNamed(id: string, { added }: Run, { planning }: Results) {
  const all = [...(planning?.statements.T ?? []), ...added];
  const task = all.find((one) => one.id === id);
  if (!task) throw new Error(`the task ${id} is not in the plan`);
  return task;
}

/** The reader of the whole change receives the model of its hardest task. */
const hardest = (run: Run | null, { planning }: Results): WorkKind | undefined =>
  run?.phase === "verification"
    ? planning?.statements.T.find((one) => isDelicate(one.work))?.work
    : undefined;

/** Refused by the script or by its reader: what it gave, and why that was not enough. */
function taskAgain(journal: Journal, run: Run, results: Results): Input[] {
  const round = roundBefore("task", results);
  const { needs } = results;
  if (!run.task || !round || !needs || round.changed) return [];
  const { id, failed } = run.task;
  const checks = checksOfTask(taskNamed(id, run, results), needs);
  const failures = failed.map(
    ({ check, tests }): Failure => ({
      ...{ check, name: checks.find((one) => one.id === check)?.name ?? "" },
      seen: failedIn(journal.raw(tests)),
    }),
  );
  const text = taskAgainText(round.mine, round.findings, failures);
  return [{ title: "The round before", text }];
}

type Input = Job["inputs"][number];
const doubtful = (results: Results, need: string): Input => ({
  title: "Seen by the script, for you to judge",
  text: doubtsText(doubts(results, need)),
});
const accepted = (part: Part, { [part]: found }: Results): Input[] =>
  found ? [{ title: `Accepted: ${part}`, text: stepText(found) }] : [];

/** In a rework: what the round before left for this launch. */
function roundOf(activity: Activity, results: Results): Input[] {
  const round = roundBefore(activity, results);
  if (!round) return [];
  const { mine, findings } = round;
  const text = round.changed
    ? readAgainText(findings, round.changed)
    : reworkText(mine, findings, round.taken);
  return [{ title: "The round before", text }];
}

/** What no task may name (RN-30). */
const CLOSED = ["docs/knowledge", ".runizer", ...SET_UP.files];

function doJudge(
  { top, journal }: Begun,
  need: string,
  before: Results,
  { launch: name, activity }: Of<"judge">,
): void {
  const judged = judge(activity, journal.raw(name), before, {
    need,
    // What Runizer wrote there holds the need and every result: any words would be found.
    textOf: (path) => readInside(top, path, LOCAL),
    closed: (path) => CLOSED.some((one) => `${normalize(path)}/`.startsWith(`${one}/`)),
  });
  const errors = "errors" in judged ? judged.errors.slice(0, 20).map((one) => one.slice(0, 500)) : [];
  const instead = "instead" in judged ? { instead: judged.instead.slice(0, LONGEST_WORDS) } : {};
  journal.add({
    kind: "judged",
    launches: [name],
    by: "script",
    passed: errors.length === 0,
    errors,
    ...instead,
  });
  if (!("returned" in judged)) return;
  const sha256 = journal.keepResult(name, activity, judged.result);
  journal.add({ kind: "accepted", launch: name, activity, sha256 });
}

/** The results accepted so far, read again from their files: the state is nowhere else (CG-01). */
function resultsOf(journal: Journal, state: State): Results {
  const now = readAll(journal, state.accepted);
  const used = state.replaced.flatMap((one) => {
    const { activity } = one;
    return ofPart(activity) ? everyOne(readAll(journal, { [activity]: one })[activity]?.statements) : [];
  });
  const done = Object.entries(state.what === "run" ? state.tasks : {}).flatMap(([id, one]) => {
    const { task } = readAll(journal, { task: one });
    return task ? [[id, task] as const] : [];
  });
  return {
    ...now,
    ...{ earlier: readAll(journal, state.earlier), used: used.map((one) => one.id) },
    tasks: Object.fromEntries(done),
  };
}
function readAll(journal: Journal, accepted: State["accepted"]): Results {
  let all: Results = {};
  for (const { launch: name, activity, sha256 } of Object.values(accepted)) {
    const read = readAgain(activity, journal.result(name, sha256), all);
    if (!("returned" in read)) throw new Error(`the result of ${name} was accepted, and is not any more`);
    all = { ...all, ...read.returned };
  }
  return all;
}
