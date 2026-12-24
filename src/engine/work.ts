// One turn after the other (EN-01): the state from the lines, what is to be done, do it, write the line.
import { join, relative } from "node:path";
import {
  briefOf,
  changeText,
  doubtsText,
  launch,
  leftText,
  needsText,
  readAgainText,
  reworkText,
  SET_UP,
  stepText,
} from "../agents/index.ts";
import {
  type Action,
  type Activity,
  changedSinceRound,
  decide,
  doubts,
  everyOne,
  judge,
  listOfTexts,
  modelFor,
  namesTaken,
  ofWave,
  passedIn,
  type Results,
  type Run,
  readAgain,
  STEPS,
  type State,
  sampleOf,
  stateAfter,
  stopped,
  type TestsSeen,
  VERSION,
  whyNotGreen,
  whyNotSeen,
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
    problem:
      (scope === "complete"
        ? whyNotGreen(seen)
        : (whyNotSeen(seen) ?? hidden(journal, run, names, seen))
      )?.slice(0, LONGEST_WORDS) ?? null,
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

/** The branch of a run is made just before its code. */
function branchOf(state: State): string {
  const { origin, branch } = state.created.repositories.main;
  return state.what === "wave" || state.phase === "needs" ? origin : branch;
}

/** Where the project went, if it is not any more where this work is. */
async function movedTo(top: string, state: State): Promise<string | null> {
  const { commit } = state.created.repositories.main;
  const now = await position(top);
  return now.branch === branchOf(state) && now.commit === commit
    ? null
    : `the project is now on ${now.branch ?? "no branch"} at ${now.commit}`;
}

/** A test that passes among all the others, and that the command for one test does not show, is not "not yet". */
function hidden(
  journal: Journal,
  { complete }: Run,
  names: readonly string[],
  seen: TestsSeen,
): string | null {
  if (!complete) return null;
  const known = passedIn(journal.raw(complete.tests));
  const missing = names.find(
    (name) => known.includes(name) && ![...seen.passed, ...seen.failed].includes(name),
  );
  return missing === undefined ? null : `test.one does not show the test it is asked for: ${missing}`;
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
  { launch: name, since, restore, undo: mayUndo }: Of<"compare">,
) {
  const { test } = state.created.settings;
  const report = join(top, test.in, test.report);
  // An agent that runs the tests leaves it: it is no part of the change.
  if (!isFolder(report)) remove(report);
  // On another branch, these files are not those of before: writing the old ones there would spoil it.
  const moved = await movedTo(top, state);
  // First: an ignored file that was staged by force would pass for a file of the project.
  if (!moved) await unstage(top);
  const after = await takePoint(top, restore);
  const all = await between(top, restore, after);
  const undo = mayUndo && !moved;
  // Hidden by a rule that this launch has written: it goes in no commit.
  const seen = mayUndo ? null : await unseenSince(top, since, after);
  const changes = all.filter((one) => one.how !== "added" || !seen?.ignored.includes(one.path));
  // For a launch that may change nothing, all is put back: nobody asks whose it was.
  const mine = mayUndo ? [] : listOfTexts(journal.raw(name, YOURS));
  const yours = changes.filter((one) => one.how !== "added" && mine.includes(one.path));
  const copies = join(journal.folder, "saved", name);
  if (undo) await putBack(top, restore, changes, copies);
  else await saveAsBefore(top, restore, yours, copies);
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
  { top, journal }: Begun,
  state: State,
  results: Results,
  { launch: name, activity, why, attempt }: Of<"launch">,
) {
  const { id, harness, need, settings, repositories, models } = state.created;
  const { origin, commit } = repositories.main;
  // Done once more, it goes on from the files of the first one: what is seen afterwards is the work of both.
  const again = state.launch;
  const restore = again?.started.restore ?? (await takePoint(top));
  if (activity === "light-work") {
    const yours = again ? journal.raw(again.started.launch, YOURS) : await uncommitted(top);
    journal.keepRaw(name, yours, YOURS);
  }
  const brief = briefOf({
    activity,
    need,
    settings,
    from: `\`${origin}\`, at the commit ${commit}${branchOf(state) === origin ? "" : `, on the branch \`${branchOf(state)}\``}`,
    inputs: state.what === "wave" ? stepsOf(activity, results, state.created.need) : inputsOf(state, results),
    refused: again && {
      errors: again.judged?.errors ?? [`no result was returned: ${again.ended?.words ?? ""}`],
      result: journal.raw(again.started.launch),
    },
  });
  const asked = modelFor(activity, settings.profile);
  const model = models[asked.size];
  journal.add({
    ...{ kind: "launch-started", launch: name, activity, why, attempt, ...asked, model_asked: model },
    ...{ inputs_bytes: Buffer.byteLength(brief), may_change: activity === "light-work", restore },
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

/** All the steps made before this one (WV-20), then what the round before left. */
function stepsOf(activity: Activity, results: Results, need: string) {
  if (!ofWave(activity)) throw new Error(`${activity} is not of a wave`);
  const reads = activity.startsWith("review-");
  const steps = STEPS.flatMap((step) => {
    const found = results[step];
    return found ? [{ title: `Accepted: ${step}`, text: stepText(found) }] : [];
  });
  if (activity === "review-analysis")
    steps.push({ title: "Seen by the script, for you to judge", text: doubtsText(doubts(results, need)) });
  const left = results["review-analysis"]?.statements.F.filter((one) => one.status === "open") ?? [];
  if (left.length > 0) steps.push({ title: "Left open by the reader of the analysis", text: leftText(left) });
  const { earlier } = results;
  const mine = earlier?.[activity];
  if (!earlier || !mine) return steps;
  const found = (earlier["review-analysis"] ?? earlier["review-roadmap"])?.statements.F ?? [];
  const text = reads
    ? readAgainText(found, changedSinceRound(results))
    : reworkText(
        mine,
        found.filter((one) => one.status === "open"),
        namesTaken(activity, results),
      );
  return [...steps, { title: "The round before", text }];
}

function inputsOf({ checks, changed, created }: Run, { needs, work }: Results) {
  if (!needs) return [];
  const asked = { title: "The needs", text: needsText(needs, checks) };
  if (!work || !changed) return [asked];
  const { commit } = created.repositories.main;
  return [asked, { title: "The change", text: changeText(work, needs, changed, commit) }];
}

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
  if (state.what === "run") return now;
  const used = STEPS.flatMap((step) =>
    state.replaced
      .filter((one) => one.activity === step)
      .flatMap((one) => everyOne(readAll(journal, { [step]: one })[step]?.statements)),
  );
  return { ...now, earlier: readAll(journal, state.earlier), used: used.map((one) => one.id) };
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
