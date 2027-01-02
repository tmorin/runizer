// The end of a run, or of a wave: the commit of what was verified, and the pages for the human.
import { join, relative } from "node:path";
import {
  COMMIT_REFUSED,
  endedWell,
  everyRun,
  type Filed,
  filedOfRun,
  filedOfWave,
  INDEX,
  type Line,
  type LineContent,
  type LineOf,
  leavesNothing,
  listOfChanges,
  makesCommit,
  NEEDS,
  REFORMATTED,
  RESTORE,
  type Results,
  type Run,
  type State,
  stateAfter,
  TEST_ITEM,
  type Wave,
  wordsInDoubt,
  workOf,
} from "../domain/index.ts";
import { hashOf, isFolder, remove, write } from "../files/index.ts";
import { freeLock } from "../journal/index.ts";
import { placeOf } from "../knowledge/index.ts";
import { now } from "../process/index.ts";
import {
  closingMessage,
  commitMessage,
  markOf,
  originSaid,
  pageOfWave,
  pagesOf,
  pushHeld,
  pushSaid,
} from "../report/index.ts";
import {
  asCommitted,
  between,
  type Change,
  type Committed,
  changedSince,
  commit,
  fitOn,
  follows,
  ignores,
  isUncommitted,
  kept,
  lacked,
  madeOn,
  madeSince,
  position,
  pushCommit,
  pushTarget,
  putBack,
  setAside,
  takePoint,
  tipOf,
  uncommitted,
  unseenSince,
  unstage,
} from "../workspace/index.ts";
import { dropCopy, keepMemory } from "./before.ts";
import {
  type Begun,
  barredBy,
  branchOf,
  CHANGES,
  firstOf,
  forgetRestore,
  itemOfWork,
  keepSetUp,
  keepsTried,
  LONGEST_WORDS,
  movedSince,
  nameNow,
  noLonger,
  pausedAway,
  sayGone,
  setUpChanged,
  setUpOf,
  wordsOfCommit,
} from "./compare.ts";
import { makeIndex, pointedAtHead, pointToIndex, shelfOf } from "./knowledge.ts";
import { dropLearnt, hasLearnt, learntPaths, writtenBy } from "./learn.ts";

type ResultsOf = (state: State) => Results;

/** A run of a wave starts from the commit of the one before (WV-50). */
export async function doBegin(begun: Begun, state: State, run: string, resultsOf: ResultsOf): Promise<void> {
  if (state.what !== "wave") throw new Error("only a wave has runs");
  // One that ended without a commit has its pages here, before the next one.
  writePages(begun, resultsOf);
  if (await pausedAway(begun, state)) return;
  const { commit } = await position(begun.top);
  if (commit === null) throw new Error("the project has no commit any more");
  begun.journal.add({
    ...{ kind: "state", of: "run", run, commit },
    ...{ from: "not-started", to: "running", phase: "needs", why: "its-turn" },
  });
}

/** What a run given up left goes away with a copy: the next one starts from the last commit (WV-50, WV-51). */
export async function doPutBack(begun: Begun, state: State): Promise<void> {
  const last = state.what === "wave" ? state.runs.at(-1) : state;
  if (!last?.began) throw new Error("nothing to put back");
  if (await pausedAway(begun, state)) return;
  const { where, files: left } = await aside(begun, last, last.began);
  const who = last.within?.run ?? "the run";
  const what = left.length > 0 ? `What ${who} left is put back` : `${who} left nothing`;
  const text = `${what}${where ? `; it is kept in ${where}` : ""}.`;
  const files = await takePoint(begun.top);
  begun.journal.add({ kind: "noted", what: "put-back", text, ...(where ? { kept: where } : {}), files });
}

/** The same for one that waits for a run added: that one starts from the last commit too (WV-51). */
export async function doSetAside(begun: Begun, last: Run): Promise<void> {
  if (await pausedAway(begun, last)) return;
  // Of somebody else, since the code was looked at: it is not verified, so it does not come back with this work (CG-88).
  const since = last.changed
    ? (await changedSince(begun.top, last.changed.after)).map((one) => one.path)
    : [];
  const { where, files: made } = last.began
    ? await aside(begun, last, last.began)
    : { where: null, files: [] };
  const others = made.map((one) => one.path).filter((path) => since.includes(path));
  const files = await takePoint(begun.top);
  const run = last.within?.run ?? "";
  begun.journal.add({
    ...{ kind: "set-aside", run, ...(where ? { kept: where } : {}) },
    ...(others.length > 0 ? { others: firstOf(others, (path) => path) } : {}),
    files,
  });
}

/** What it made is put on the project as the run added left it, or nothing of it if it does not fit (WV-52, WV-53). */
export async function doTakeAgain(begun: Begun, state: State): Promise<void> {
  const { top, journal } = begun;
  const run = state.what === "wave" ? state.waiting?.run : undefined;
  const name = run?.within?.run;
  if (!run || !name) throw new Error("no run waits");
  if (await pausedAway(begun, state)) return;
  const { commit } = await position(top);
  if (commit === null) throw new Error("the project has no commit any more");
  const restore = await takePoint(top);
  // Before any file: a stop in the middle goes back here, and not to the last commit, that a hook may have changed.
  journal.add({
    ...{ kind: "noted", what: "takes-again", files: restore },
    text: `${name} goes on, with the project as it is now.`,
  });
  const { began, changed } = run;
  const paths = began && changed ? (await changesOf(begun, began, changed)).map((one) => one.path) : [];
  // A file has one commit: what somebody else changed there, and did not commit, would go in that of this run (CG-88).
  const not_committed = paths.length > 0 ? await uncommitted(top) : [];
  const theirs = paths.filter((path) => not_committed.includes(path));
  const clash =
    began && changed && theirs.length === 0
      ? await fitOn(
          top,
          { base: began.restore, mine: changed.after, now: restore },
          paths,
          journal.copiesOf(`${name}-again`),
        )
      : theirs;
  const files = await takePoint(top, restore);
  const now = (await between(top, restore, files)).filter((one) => paths.includes(one.path));
  journal.add({
    ...{ kind: "taken-again", run: name, commit, restore, files },
    ...(clash.length > 0
      ? {
          unfit:
            `what ${name} made does not fit any more on what changed since it waits (\`git diff ${run.created.repositories.main.commit.slice(0, 12)}\`${theirs.length > 0 ? ", some of it in no commit, and left alone" : ""}): both changed ${clash.join(", ")}`.slice(
              0,
              LONGEST_WORDS,
            ),
        }
      : changed
        ? { changed: { files: firstOf(now, (one) => one.path), count: now.length, after: files } }
        : {}),
  });
}

type Code = NonNullable<Run["began"]>;
/** Puts back what a run made since its code began, and keeps it: in git if it may enter it, or in a folder. */
async function aside(begun: Begun, last: Run, { restore, at }: Code) {
  const { top, journal } = begun;
  const run = nameNow(last);
  const { ignored } = await unseenSince(top, at, last.changed?.after ?? restore);
  const files = last.changed ? await changesOf(begun, { restore }, last.changed, ignored) : [];
  const copies = journal.copiesOf(run);
  const paths = files.map((one) => one.path);
  const about = `What ${run} made, not verified\n\n${last.reason ?? last.stuck?.reason ?? ""}\n`;
  // What the project itself refused, for a secret perhaps, does not enter git by another door.
  const allowed = paths.length > 0 && !last.was_refused;
  const ref = allowed
    ? await setAside(top, `refs/runizer/${last.within?.wave ?? last.created.id}/${run}`, paths, about)
    : null;
  await putBack(top, restore, files, copies);
  // Not what somebody else has committed meanwhile: it goes back to the last commit, and not before it (WV-51).
  const theirs = last.stands_on ? await madeOn(top, last.created.repositories.main.commit) : null;
  await asCommitted(top, theirs?.files.filter((path) => paths.includes(path)) ?? []);
  // Hidden by a rule that this run wrote, which is not there any more: the next one would take it for the human's.
  const shown = (await between(top, restore, await takePoint(top, restore))).filter(
    ({ how, path }) => how === "added" && ignored.includes(path),
  );
  if (shown.length > 0) await putBack(top, restore, shown, journal.copiesOf(`${run}-hidden`));
  const copied = files.some((one) => one.how !== "removed");
  return { where: ref ?? (copied ? relative(top, copies) : null), files };
}

/**
 * The journal holds the first ones only. The whole list is beside it, where an agent may have written since: it takes
 * away from what really changed, and adds nothing.
 */
async function changesOf(
  { top, journal }: Begun,
  { restore }: Pick<Code, "restore">,
  { files, count, after, launch }: NonNullable<Run["changed"]>,
  ignored: readonly string[] = [],
) {
  if (files.length >= count) return files;
  const listed = listOfChanges(journal.raw(launch, CHANGES)).map((one) => one.path);
  return (await between(top, restore, after)).filter(
    ({ how, path }) => listed.includes(path) && !(how === "added" && ignored.includes(path)),
  );
}

/** The commit holds the journal: `line`, that ends the work, comes just before it (CG-03). */
export const doCommit = (
  begun: Begun,
  state: State,
  line: LineContent,
  resultsOf: ResultsOf,
): Promise<void> =>
  state.what === "run" ? commitRun(begun, state, line, resultsOf) : commitWave(begun, state, line, resultsOf);

/** Only what was tested and read goes in the commit (CG-8B), with what is kept of this work (CG-07). */
async function commitRun(begun: Begun, run: Run, line: LineContent, resultsOf: ResultsOf): Promise<void> {
  const { top, journal } = begun;
  const { changed, learnt } = run;
  if (!changed && !learnt?.applied.length) throw new Error("a commit without a change that was read");
  if (await pausedAway(begun, run)) return;
  // The tests have told theirs; what is left comes from somebody else (CG-88).
  const said = journal.read().lines.flatMap((one) => (one.kind === "foreign-change" ? one.files : []));
  const ours = writtenBy(learnt);
  const more = (changed ? await others(top, changed) : [])
    .map((one) => one.path)
    .filter((path) => !said.includes(path) && !ours.includes(path));
  if (more.length > 0)
    journal.add({ kind: "foreign-change", files: more.slice(0, 10), put_back: false, saved: null });
  sayGone(journal, noLonger(begun, run), run.within ? `${run.within.run}: ` : "");
  // A run of a wave has it said by its wave.
  if (!run.within) await sayLast(begun, run);
  journal.add(line);
  await makeRun(begun, run, resultsOf);
}

async function makeRun(begun: Begun, run: Run, resultsOf: ResultsOf): Promise<void> {
  const { top, journal } = begun;
  const { changed, created, learnt } = run;
  const results = resultsOf(run);
  const { needs } = results;
  const work = workOf(results);
  const paths = changed?.files.map((one) => one.path) ?? [];
  const commitAs = async (of: Run) => {
    writePages(begun, resultsOf);
    return commitWith(begun, resultsOf, paths, {
      again: !run.reformatted,
      verified: changed?.after ?? (await takePoint(top)),
      message: commitMessage(of, needs, work),
      mark: markOf(created, "run"),
      learnt: of.learnt ? learntPaths(top, of.learnt) : [],
    });
  };
  let made = await commitAs(run);
  // Without its commit, what was learnt would be nobody's; refused, perhaps because of it, it is dropped (RN-72).
  if (!("commit" in made) && !("reformatted" in made) && learnt?.applied.length) {
    journal.add(await dropLearnt(begun, learnt, "the project refuses the commit that holds it"));
    if ("refused" in made && paths.length === 0) return;
    // Written elsewhere too: whatever refused it, the run is given up.
    if ("refused" in made && !made.wrote) made = await commitAs({ ...run, learnt: null });
  }
  if ("reformatted" in made) journal.add(backToVerify(made.reformatted, await takePoint(top)));
  else await saidOfRun(begun, run, made);
  // They said that it was done, and it may wait for the human now.
  if (!("commit" in made)) writePages(begun, resultsOf);
}

/** Nothing that a hook wrote enters a commit before it was verified (CG-8B, RN-72). */
const backToVerify = (files: readonly string[], after: string): LineContent => ({
  ...{ kind: "state", of: "run", from: "done", to: "running", phase: "verification", why: REFORMATTED },
  subject: `a hook changed at the commit: ${files.join(", ")}`.slice(0, LONGEST_WORDS),
  after,
});

/** A commit that was not made again: `again` was not asked, so nothing is taken back. */
type Final = Exclude<Committed, { reformatted: string[] }>;

async function saidOfRun({ top, journal }: Begun, run: Run, made: Final): Promise<void> {
  const refused = (why: string, subject: string) => journal.add(givenUp(why, subject, "done"));
  if ("moved" in made) refused("changed-since", `changed after they were verified: ${made.moved.join(", ")}`);
  else if ("refused" in made) {
    journal.leaveWords(made.refused);
    // Whose the files that it wrote are cannot be told.
    if (made.wrote) {
      refused(COMMIT_REFUSED, "the project refuses the commit, and something changed meanwhile");
      return;
    }
    const name = wordsOfCommit(run);
    journal.keepRaw(name, journal.clean({ failed: [], words: made.refused }));
    journal.add({
      ...{ kind: "state", of: "run", from: "done", to: "running", phase: "diagnosis", why: COMMIT_REFUSED },
      subject: `the project refuses the commit (see raw/${name}/)`,
      after: await takePoint(top),
    });
  } else if ("other" in made)
    refused(
      "commit-changed",
      `a hook changed the commit, or its files, after they were verified: ${made.other.join(", ")}`,
    );
}

/** Before the last pages, what they say of the origin and of the knowledge; looked at again after a stop, it is said once. */
export async function sayLast({ top, journal }: Begun, work: State): Promise<void> {
  const say = (what: "origin" | "knowledge", text: string) => {
    if (!journal.read().lines.some((one) => one.kind === "noted" && one.text === text))
      journal.add({ kind: "noted", what, text });
  };
  const { origin, branch, commit } = work.created.repositories.main;
  const found = await lacked(top, origin, branch, commit);
  if (found) say("origin", originSaid(work, found.count, found.remote));
  const words = wordsInDoubt((await shelfOf(top)).shelf);
  if (words) say("knowledge", words);
}

/** The closing holds the folder of the wave, and nothing else (WV-95). Nothing blocks it (WV-91). */
async function commitWave(begun: Begun, wave: Wave, line: LineContent, resultsOf: ResultsOf): Promise<void> {
  await sayLast(begun, wave);
  begun.journal.add(line);
  await makeWave(begun, wave, resultsOf);
}

const noClosing = (why: string): LineContent => ({
  ...{ kind: "noted", what: "commit-refused" },
  text: `The closing is in no commit: ${why}.`,
});

async function makeWave(begun: Begun, wave: Wave, resultsOf: ResultsOf): Promise<void> {
  const { top, journal } = begun;
  const { learnt } = wave;
  const drop = async (why: string) => {
    if (hasLearnt(learnt)) journal.add(await dropLearnt(begun, learnt, why));
  };
  const moved = await movedSince(top, wave);
  if (moved) {
    await drop(moved);
    journal.add(noClosing(moved));
    return;
  }
  if ((await toKeep(begun)).length === 0 && !hasLearnt(learnt)) return;
  const commitAs = async (of: Wave) => {
    // After a stop too: lines may have come since.
    writePages(begun, resultsOf);
    return commitWith(begun, resultsOf, [], {
      verified: await takePoint(top),
      message: closingMessage(of),
      mark: markOf(wave.created, "closing"),
      learnt: of.learnt ? learntPaths(top, of.learnt) : [],
    });
  };
  let made = await commitAs(wave);
  // As for a run (RN-72): without its commit, what was learnt would be nobody's.
  if (!("commit" in made) && hasLearnt(learnt)) {
    await drop("the project refuses the commit that holds it");
    if ("refused" in made) made = await commitAs({ ...wave, learnt: null });
  }
  // Its `again` was not asked.
  if (!("reformatted" in made)) saidOfWave(begun, made);
}

function saidOfWave({ journal }: Begun, made: Final): void {
  if ("refused" in made) {
    journal.leaveWords(made.refused);
    journal.add(noClosing("the project refuses it"));
  } else if ("other" in made)
    journal.add({
      ...{ kind: "noted", what: "commit-changed" },
      text: `A hook changed the commit of the closing: ${made.other.join(", ")}.`,
    });
}

/**
 * After a stop just before a commit, or during it, it is looked for in git before anything else (EN-35). Nothing if no
 * commit was to be made; otherwise the work, and whether it was found: if not, it is still to be made.
 */
export async function findCommit(
  begun: Begun,
  state: State,
  resultsOf: ResultsOf,
): Promise<{ readonly work: State; readonly found: boolean } | null> {
  const { top, journal } = begun;
  const { lines } = journal.read();
  const work = state.what === "wave" && state.state !== "closed" ? state.runs.at(-1) : state;
  if (!endedWell(lines) || !work || !makesCommit(work)) return null;
  const { commit: start } = work.created.repositories.main;
  const from = work.what === "run" ? start : (work.closes_at ?? start);
  const paths = work.what === "run" ? (work.changed?.files ?? []).map((one) => one.path) : [];
  // Of a run that changed nothing, and learnt something, there is no file to compare either.
  // A closing has no file to compare with.
  const verified = (work.what === "run" && work.changed?.after) || "";
  const mark = markOf(work.created, work.what === "run" ? "run" : "closing");
  // Ours too: what it learnt, and the needs that it files.
  const filed = needsOf(work, resultsOf).map((one) => `${NEEDS}/${one.name}.md`);
  const line = work.created.settings.index_line ? await pointedAtHead(top) : [];
  const learnt = [...writtenBy(work.learnt), ...filed, ...line];
  const found = await madeSince(top, from, paths, { verified, learnt, mark, keeps: keepsTried(begun) });
  if (!found) return { work, found: false };
  // What somebody staged on another branch is theirs.
  await afterCommit(begun, found.ours, (await position(top)).branch === branchOf(work));
  if (work.what === "run") await saidOfRun(begun, work, found.made);
  else saidOfWave(begun, found.made);
  return { work, found: true };
}

export const commitAgain = (begun: Begun, work: State, resultsOf: ResultsOf): Promise<void> =>
  work.what === "run" ? makeRun(begun, work, resultsOf) : makeWave(begun, work, resultsOf);

/** What is kept of this work, and of those before that made no commit: but for what somebody changed there (CG-24). */
async function toKeep(begun: Begun): Promise<string[]> {
  const wrong = setUpChanged(begun);
  return (await kept(begun.top)).filter((path) => !wrong.includes(path));
}

/** The test command found by this work, and tried, goes in a commit that is made anyway (KN-27). */
async function keptTest(begun: Begun) {
  const item = itemOfWork(begun);
  // One that differs and is not committed, or that git does not follow, is the human's: written over, it would be lost.
  const theirs =
    item?.old !== undefined &&
    item.old !== item.text &&
    (!(await follows(begun.top, TEST_ITEM)) || (await isUncommitted(begun.top, TEST_ITEM)));
  if (!item || theirs || setUpChanged(begun).includes(TEST_ITEM))
    return { paths: [], undo: () => Promise.resolve() };
  if (item.old !== item.text) write(item.path, item.text);
  holdItem(begun);
  return {
    paths: (await isUncommitted(begun.top, TEST_ITEM)) ? [TEST_ITEM] : [],
    /** Without its commit, it would stop the next start, or be nobody's. */
    async undo() {
      if (item.old !== undefined && item.old !== item.text) write(item.path, item.old);
      else if (!(await follows(begun.top, TEST_ITEM))) remove(item.path);
      holdItem(begun);
    },
  };
}

/** Ours, and not a change of the set-up files. */
function holdItem(begun: Begun): void {
  const now = setUpOf(begun.top, begun.journal).get(TEST_ITEM);
  if (now) begun.set_up.set(TEST_ITEM, now);
  else begun.set_up.delete(TEST_ITEM);
  keepSetUp(begun);
}

async function commitWith(
  begun: Begun,
  resultsOf: ResultsOf,
  paths: readonly string[],
  {
    message,
    learnt = [],
    ...how
  }: { verified: string; message: string; mark: string; learnt?: string[]; again?: boolean },
) {
  const { top, journal } = begun;
  const item = await keptTest(begun);
  // What git ignores stays here, out of it.
  const needs: string[] = [];
  for (const path of fileNeeds(begun, resultsOf)) if (!(await ignores(top, path))) needs.push(path);
  // With the item just written, and only in a commit that is made anyway.
  const index = await makeIndex(top, [...item.paths, ...learnt]);
  const line = await lineOfIndex(begun, index.paths, learnt);
  const ours = [...(await toKeep(begun)), ...item.paths, ...index.paths, ...line.paths, ...learnt, ...needs];
  const file = join(journal.folder, "commit.txt");
  write(file, message);
  const keeps = keepsTried(begun);
  const made = await commit(top, [...paths, ...ours], {
    ...{ again: false, ...how },
    ...{ apart: ours, message: file, keeps },
  });
  // A hook may have written there: what goes in the commit was compared, and what is here is ours again.
  if ("commit" in made && !("other" in made)) journal.keepVerified(made.commit);
  if ("commit" in made) await afterCommit(begun, ours);
  else {
    await item.undo();
    index.undo();
    line.undo();
  }
  journal.putBack();
  return made;
}

/** If the settings ask for it, and in a commit after which the index is in the project (KN-55). */
async function lineOfIndex({ top, journal }: Begun, made: readonly string[], learnt: readonly string[]) {
  const state = stateAfter(journal.read().lines);
  const asked = state?.created.settings.index_line && (made.includes(INDEX) || (await follows(top, INDEX)));
  return state && asked ? pointToIndex(top, learnt, barredBy(state)) : { paths: [], undo: () => undefined };
}

async function afterCommit(begun: Begun, ours: readonly string[], here = true): Promise<void> {
  const { top, journal } = begun;
  journal.takePages();
  // Those of the works before, which this commit held.
  for (const [path, now] of setUpOf(top, journal)) if (ours.includes(path)) begun.set_up.set(path, now);
  keepSetUp(begun);
  // A hook that stages files leaves them so, whatever the commit holds.
  if (here) await unstage(top);
}

/** What changed since the code was written, and is not a part of it: by somebody else, or by the tests. */
export async function others(top: string, { after, files }: LineOf<"changed">): Promise<Change[]> {
  const ours = files.map((one) => one.path);
  return (await changedSince(top, after)).filter((one) => !ours.includes(one.path));
}

/** An action that could not be done, for a reason that the human must know. */
export const givenUp = (why: string, subject: string, from: "running" | "done" = "running"): LineContent => ({
  ...{ kind: "state", of: "run", from, to: "given-up", why },
  subject: subject.slice(0, LONGEST_WORDS),
});
/** All the pages of these runs, and of their wave, by their names. */
export function everyPage(
  lines: readonly Line[],
  state: State,
  resultsOf: ResultsOf,
  of: readonly Run[] = state.what === "run" ? [state] : everyRun(state),
): Map<string, string> {
  const pages = new Map<string, string>();
  for (const run of of)
    for (const [name, text] of pagesOf(lines, run, resultsOf(run)))
      pages.set((run.within ? `runs/${run.within.run}/` : "") + name, text);
  if (state.what === "wave") {
    const runs = everyRun(state).map((one) => [one, resultsOf(one)] as const);
    pages.set("wave.md", pageOfWave(lines, state, resultsOf(state), runs));
  }
  return pages;
}

/** Those of the last run, of the one that waits, or did until the wave closed, and of its wave. */
function writePages(begun: Begun, resultsOf: ResultsOf): void {
  const { journal } = begun;
  const { lines } = journal.read();
  const state = stateAfter(lines);
  if (!state) return;
  const last =
    state.what === "run"
      ? [state]
      : [
          ...state.runs.slice(-1),
          ...everyRun(state).filter(({ state: is, why }) => is === "waiting" || why === "closed"),
        ];
  for (const [name, text] of everyPage(lines, state, resultsOf, last)) journal.keepPage(name, text);
}

/** The branch of a work whose objective is reached, if the settings asked for it at the start (WV-81). */
export async function pushWork(begun: Begun): Promise<void> {
  const { journal } = begun;
  const state = stateAfter(journal.read().lines);
  if (state?.created.settings.exit !== "push") return;
  const reached =
    state.what === "wave"
      ? state.state === "closed" && state.result === "reached" && state.runs.some((one) => one.committed)
      : state.state === "done" && state.committed;
  if (!reached) return;
  journal.leavePush(await pushed(begun, state));
  // A hook of the push may have written there.
  journal.putBack();
}

/** Only what was verified, and only where it would have gone at the start (WV-81). */
async function pushed({ top, journal }: Begun, state: State): Promise<string> {
  const { origin, branch, push_to } = state.created.repositories.main;
  const to = await pushTarget(top, origin);
  if ((to ? hashOf(to.target) : undefined) !== push_to) return pushHeld("moved", to?.remote ?? null, branch);
  if (!to) return pushHeld("nowhere", null, branch);
  // Alone, or in a run of the wave: what the commit holds is not what was read.
  const { lines } = journal.read();
  const altered = lines.some(
    (one) =>
      (one.kind === "noted" && one.what === "commit-changed") ||
      (one.kind === "state" && one.of === "run" && one.why === "commit-changed"),
  );
  if (altered) return pushHeld("altered", to.remote, branch);
  if (lines.some((one) => one.kind === "resumed" && one.commits))
    return pushHeld("others", to.remote, branch);
  const commit = journal.verified;
  if (!commit || (await tipOf(top, branch)) !== commit) return pushHeld("tip", to.remote, branch);
  const { failed, unconfirmed } = await pushCommit(top, to.remote, commit, branch);
  return pushSaid(branch, to.remote, failed, unconfirmed);
}

/** The pages; then nothing is left to go back to (CG-85), and the folder is free (CG-06). */
export function finish(begun: Begun, resultsOf: ResultsOf): void {
  const { top, journal } = begun;
  writePages(begun, resultsOf);
  // The first time it ends only: a need that the human deletes does not come back.
  if (isFolder(join(top, RESTORE))) fileNeeds(begun, resultsOf, false);
  forgetRestore(top);
  const { lines } = journal.read();
  const state = stateAfter(lines);
  // The clock goes on until its last launch; and a stop may have left the copy there.
  if (state) dropCopy(state);
  keepMemory(top, journal);
  if (state && leavesNothing(state, lines)) freeLock(top);
}

/** What a work files when it ends: of a wave, once closed, that of its runs too (CG-09). */
function needsOf(state: State, resultsOf: ResultsOf): Filed[] {
  if (state.what === "run") return state.within ? [] : filedOfRun(state, resultsOf(state));
  if (state.state !== "closed") return [];
  const ofRuns = state.runs.flatMap((run) => filedOfRun(run, resultsOf(run)));
  return [...filedOfWave(state, resultsOf(state)), ...ofRuns];
}

/**
 * Once, when the work ends: a file for each need that it met, from which a work may start (CG-09). Returns their paths,
 * for its commit. What is there under one of these names and does not say it is not ours.
 */
function fileNeeds(begun: Begun, resultsOf: ResultsOf, committing = true): string[] {
  const { top, journal } = begun;
  const state = stateAfter(journal.read().lines);
  return (state ? needsOf(state, resultsOf) : []).flatMap(({ name, title, from, why, text }) => {
    const path = `${NEEDS}/${name}.md`;
    // Never through a link, nor out of the project.
    const place = placeOf(top, path);
    if (!place) return [];
    // Once committed, a hook may have put it in the form of the project.
    if (committing ? !place.old?.endsWith(`---\n${text}\n`) : place.old === undefined) {
      const head = `form: 1\ntitle: ${JSON.stringify(title)}\nfrom: ${from}\nat: ${now()}\nwhy: ${why}`;
      write(place.path, `---\n${head}\n---\n${text}\n`);
      // Ours, as the item of the test command: no change of a set-up file.
      const held = setUpOf(top, journal).get(path);
      if (held) begun.set_up.set(path, held);
      keepSetUp(begun);
    }
    return [path];
  });
}
