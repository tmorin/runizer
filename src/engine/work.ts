// One turn after the other (EN-01): the state from the lines, what is to be done, do it, write the line.
import { join, relative } from "node:path";
import { briefOf, changeText, launch, needsText } from "../agents/index.ts";
import {
  type Action,
  decide,
  judge,
  listOfTexts,
  passedIn,
  type Returned,
  type Run,
  sampleOf,
  stateAfter,
  type TestsSeen,
  VERSION,
  whyNotGreen,
  whyNotSeen,
} from "../domain/index.ts";
import { isFolder, remove } from "../files/index.ts";
import type { Journal } from "../journal/index.ts";
import { myself, stopwatch } from "../process/index.ts";
import { runTests } from "../shell/index.ts";
import {
  between,
  ignoredSince,
  look,
  onNewBranch,
  position,
  putBack,
  saveAsBefore,
  takePoint,
  uncommitted,
  unstage,
} from "../workspace/index.ts";
import { blocked, doCommit, finish, LONGEST_WORDS, others } from "./end.ts";

export interface Begun {
  /** The top of the project. */
  readonly top: string;
  readonly journal: Journal;
  readonly harness_version: string | null;
}

export async function work(begun: Begun): Promise<void> {
  const { journal, harness_version } = begun;
  journal.add({ kind: "worker-started", ...myself(), runizer: VERSION, harness_version });
  for (;;) {
    const run = stateAfter(journal.read().lines);
    if (!run) throw new Error("the journal is empty");
    const action = decide(run, returned(journal, run));
    if (!action) break;
    await act(begun, run, action);
  }
  finish(begun, (run) => returned(journal, run));
  journal.add({ kind: "worker-ended", why: "over" });
}

/** One action is one call to a piece that acts, then its lines. */
function act(begun: Begun, run: Run, action: Action): Promise<void> | void {
  switch (action.do) {
    case "write":
      begun.journal.add(action.line);
      return;
    case "test":
      return doTests(begun, run, action);
    case "branch":
      return doBranch(begun, run, action);
    case "compare":
      return doCompare(begun, run, action);
    case "launch":
      return doLaunch(begun, run, returned(begun.journal, run), action);
    case "judge":
      return doJudge(begun, returned(begun.journal, run), action);
    case "commit":
      return doCommit(begun, run, returned(begun.journal, run));
  }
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
  journal.add({ kind: "tests-started", tests, scope, names: [...names] });
  const elapsed = stopwatch();
  const seen = await runTests(top, run.created.settings.test, scope === "complete" ? null : (names[0] ?? ""));
  const duration_ms = elapsed();
  await doOthers(begun, run, tests);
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

/** The code of the tests runs with our rights, and may write anywhere: what it changes is copied, and said. */
async function doOthers({ top, journal }: Begun, { changed }: Run, tests: string): Promise<void> {
  if (!changed) return;
  const since = await others(top, changed);
  if (since.length === 0) return;
  const copies = join(journal.folder, "saved", tests);
  await saveAsBefore(top, changed.after, since, copies);
  journal.add({
    ...{ kind: "foreign-change", files: firstOf(since, (one) => one.path).map((one) => one.path) },
    saved: since.some((one) => one.how !== "added") ? relative(top, copies) : null,
  });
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
    journal.add(blocked("project-moved", moved));
    return;
  }
  await onNewBranch(top, branch);
  journal.add(line);
}

/** What moved during a launch: undone if it had to change nothing (CG-14), with a copy (CG-8A). */
async function doCompare(
  { top, journal }: Begun,
  run: Run,
  { launch: name, since, restore, undo }: Of<"compare">,
) {
  const { test } = run.created.settings;
  const report = join(top, test.in, test.report);
  // An agent that runs the tests leaves it: it is no part of the change.
  if (!isFolder(report)) remove(report);
  const after = await takePoint(top);
  const changes = await between(top, restore, after);
  const start = run.created.repositories.main;
  // For a launch that may change nothing, all is put back: nobody asks whose it was.
  const mine = undo ? [] : listOfTexts(journal.raw(name, YOURS));
  const yours = changes.filter((one) => one.how !== "added" && mine.includes(one.path));
  const copies = join(journal.folder, "saved", name);
  if (undo) await putBack(top, restore, changes, copies);
  else await saveAsBefore(top, restore, yours, copies);
  await unstage(top);
  const copied = undo ? changes.some((one) => one.how !== "removed") : yours.length > 0;
  const ignored = await ignoredSince(top, since);
  const now = await look(top);
  const inside = now.out_of_reach.join(", ");
  const branch = run.phase === "needs" ? start.origin : start.branch;
  const moved =
    now.branch !== branch || now.commit !== start.commit
      ? `the project is now on ${now.branch ?? "no branch"} at ${now.commit}`
      : null;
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
          : null),
  });
}

/** The files that hold work of the human when the code begins: they may have made some since the start. */
const YOURS = "yours.json";

async function doLaunch(
  { top, journal }: Begun,
  run: Run,
  before: Returned,
  { launch: name, activity }: Of<"launch">,
) {
  const { id, harness, need, settings, repositories } = run.created;
  const { origin, commit, branch } = repositories.main;
  const restore = await takePoint(top);
  if (activity === "light-work") journal.keepRaw(name, await uncommitted(top), YOURS);
  const brief = briefOf({
    activity,
    need,
    settings,
    from: `\`${origin}\`, at the commit ${commit}${run.phase === "needs" ? "" : `, on the branch \`${branch}\``}`,
    inputs: inputsOf(run, before),
  });
  journal.add({
    ...{ kind: "launch-started", launch: name, activity, attempt: 1, model_asked: null },
    ...{ inputs_bytes: Buffer.byteLength(brief), may_change: activity === "light-work", restore },
  });
  const elapsed = stopwatch();
  const order = { folder: top, brief, mark: `${id}/${name}` };
  const launched = await launch(harness, order, journal.rawFolder(name));
  journal.keepRaw(name, launched.result);
  journal.add({
    ...{ kind: "launch-ended", launch: name, ended: launched.ended },
    ...(launched.words === "" ? {} : { words: launched.words.slice(0, LONGEST_WORDS) }),
    figures: { duration_ms: elapsed(), tokens: { ...launched.tokens } },
    tools_refused: launched.refused.slice(0, 20).map(({ to, what }) => ({ to, what: what.slice(0, 200) })),
  });
}

function inputsOf({ checks, changed, created }: Run, { needs, work }: Returned) {
  if (!needs) return [];
  const asked = { title: "The needs", text: needsText(needs, checks) };
  if (!work || !changed) return [asked];
  const { commit } = created.repositories.main;
  return [asked, { title: "The change", text: changeText(work, needs, changed, commit) }];
}

function doJudge({ journal }: Begun, before: Returned, { launch: name, activity }: Of<"judge">): void {
  const judged = judge(activity, journal.raw(name), before);
  const errors = "errors" in judged ? judged.errors.slice(0, 20) : [];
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
function returned(journal: Journal, run: Run): Returned {
  let all: Returned = {};
  for (const { launch: name, activity, sha256 } of Object.values(run.accepted)) {
    const judged = judge(activity, journal.result(name, sha256), all);
    if (!("returned" in judged)) throw new Error(`the result of ${name} was accepted, and is not any more`);
    all = { ...all, ...judged.returned };
  }
  return all;
}
