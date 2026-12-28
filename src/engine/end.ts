// The end of a run, or of a wave: the commit of what was verified, and the pages for the human.
import { join, relative } from "node:path";
import {
  beforePause,
  type Line,
  type LineContent,
  type LineOf,
  leavesNothing,
  listOfChanges,
  makesCommit,
  type Results,
  type Run,
  type State,
  stateAfter,
  type Wave,
  workOf,
} from "../domain/index.ts";
import { write } from "../files/index.ts";
import { freeLock } from "../journal/index.ts";
import { closingMessage, commitMessage, markOf, pageOfWave, pagesOf } from "../report/index.ts";
import {
  between,
  type Change,
  type Committed,
  changedSince,
  commit,
  kept,
  madeSince,
  type Point,
  position,
  putBack,
  setAside,
  takePoint,
  unseenSince,
  unstage,
} from "../workspace/index.ts";
import {
  aboutToMove,
  type Begun,
  beingMoved,
  branchOf,
  CHANGES,
  forgetRestore,
  forgetSign,
  keepSetUp,
  LONGEST_WORDS,
  movedSince,
  namesIn,
  noLonger,
  pause,
  pausedAway,
  setUpChanged,
  setUpOf,
  spare,
  undoHalfDone,
  untaken,
} from "./compare.ts";
import { writtenDead } from "./meanwhile.ts";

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
  const { top, journal } = begun;
  const last = state.what === "wave" ? state.runs.at(-1) : state;
  if (!last?.began) throw new Error("nothing to put back");
  if (await pausedAway(begun, state)) return;
  // The second time, beside the first.
  const run = `${last.within?.run ?? "work"}${last.directions.length > 0 ? `-${last.directions.length + 1}` : ""}`;
  const { restore, at } = last.began;
  const { files: first = [], count = 0, after = restore, launch = "" } = last.changed ?? {};
  const { ignored } = await unseenSince(top, at, after);
  const files = first.length < count ? await allChanged() : first;
  const copies = journal.copiesOf(run);
  const paths = files.map((one) => one.path);
  await aboutToMove(begun, await takePoint(top), paths);
  const about = `What ${run} made, not verified\n\n${last.reason ?? last.stuck?.reason ?? ""}\n`;
  // What the project itself refused, for a secret perhaps, does not enter git by another door.
  const allowed = paths.length > 0 && last.why !== "commit-refused";
  const ref = allowed
    ? await setAside(top, `refs/runizer/${last.within?.wave ?? state.created.id}/${run}`, paths, about)
    : null;
  await putBack(top, restore, files, copies);
  // Hidden by a rule that this run wrote, which is not there any more: the next one would take it for the human's.
  const shown = (await between(top, restore, await takePoint(top, restore))).filter(
    ({ how, path }) => how === "added" && ignored.includes(path),
  );
  if (shown.length > 0) await putBack(top, restore, shown, journal.copiesOf(`${run}-hidden`));
  const copied = files.some((one) => one.how !== "removed");
  const where = ref ?? (copied ? relative(top, copies) : null);
  const who = last.within?.run ?? "the run";
  const what = files.length > 0 ? `What ${who} left is put back` : `${who} left nothing`;
  const text = `${what}${where ? `; it is kept in ${where}` : ""}.`;
  journal.add({ kind: "noted", what: "put-back", text, ...(where ? { kept: where } : {}) });

  /**
   * The journal holds the first ones only. The whole list is beside it, where an agent may have written since: it takes
   * away from what really changed, and adds nothing.
   */
  async function allChanged() {
    const listed = listOfChanges(journal.raw(launch, CHANGES)).map((one) => one.path);
    return (await between(top, restore, after)).filter(
      ({ how, path }) => listed.includes(path) && !(how === "added" && ignored.includes(path)),
    );
  }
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
  const { changed } = run;
  if (!changed) throw new Error("a commit without a change that was read");
  if (await pausedAway(begun, run)) return;
  // The tests have told theirs; what is left comes from somebody else (CG-88).
  const said = journal.read().lines.flatMap((one) => (one.kind === "foreign-change" ? one.files : []));
  const more = (await others(top, changed)).map((one) => one.path).filter((path) => !said.includes(path));
  if (more.length > 0)
    journal.add({ kind: "foreign-change", files: more.slice(0, 10), put_back: false, saved: null });
  const gone = noLonger(journal, run);
  if (gone.length > 0) {
    const who = run.within ? `${run.within.run}: ` : "";
    const text = `${who}Tests that passed before the change, and that no pass shows now (${gone.length}): ${gone.slice(0, 10).join(", ")}${gone.length > 10 ? "…" : ""}`;
    // Said already, if a stop came between this line and the next one.
    if (!journal.read().lines.some((one) => one.kind === "noted" && one.text === text))
      journal.add({ kind: "noted", what: "tests-gone", text });
  }
  journal.add(line);
  await makeRun(begun, run, resultsOf);
}

async function makeRun(begun: Begun, run: Run, resultsOf: ResultsOf): Promise<void> {
  const { changed, created } = run;
  const results = resultsOf(run);
  const work = workOf(results);
  if (!changed || !results.needs || !work) throw new Error("a commit without a change that was read");
  writePages(begun, resultsOf);
  const made = await commitWith(
    begun,
    changed.files.map((one) => one.path),
    {
      verified: changed.after,
      message: commitMessage(run, results.needs, work),
      mark: markOf(created, "run"),
    },
  );
  saidOfRun(begun, made);
}

function saidOfRun({ journal }: Begun, made: Committed): void {
  const refused = (why: string, subject: string) => journal.add(givenUp(why, subject, "done"));
  if ("moved" in made) refused("changed-since", `changed after they were verified: ${made.moved.join(", ")}`);
  else if ("refused" in made) {
    journal.leaveWords(made.refused);
    refused("commit-refused", "the project refuses the commit");
  } else if ("other" in made)
    refused(
      "commit-changed",
      `a hook changed the commit, or its files, after they were verified: ${made.other.join(", ")}`,
    );
}

/** The closing holds the folder of the wave, and nothing else (WV-95). Nothing blocks it (WV-91). */
async function commitWave(begun: Begun, wave: Wave, line: LineContent, resultsOf: ResultsOf): Promise<void> {
  begun.journal.add(line);
  writePages(begun, resultsOf);
  await makeWave(begun, wave);
}

const noClosing = (why: string): LineContent => ({
  ...{ kind: "noted", what: "commit-refused" },
  text: `The closing is in no commit: ${why}.`,
});

async function makeWave(begun: Begun, wave: Wave): Promise<void> {
  const { top, journal } = begun;
  const moved = await movedSince(top, wave);
  if (moved) {
    journal.add(noClosing(moved));
    return;
  }
  if ((await toKeep(begun)).length === 0) return;
  const made = await commitWith(begun, [], {
    verified: await takePoint(top),
    message: closingMessage(wave),
    mark: markOf(wave.created, "closing"),
  });
  saidOfWave(begun, made);
}

function saidOfWave({ journal }: Begun, made: Committed): void {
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
 * After a stop just before the commit, or during it (EN-35): it is looked for in git, and made if it is not there, from the files as they
 * were before it. Returns where the copies are of what was half done, then or in any other action.
 */
export async function endCommit(begun: Begun, state: State, resultsOf: ResultsOf): Promise<string | null> {
  const { top, journal } = begun;
  const last = beforePause(journal.read().lines);
  const work = state.what === "wave" && state.state !== "closed" ? state.runs.at(-1) : state;
  const ended = last?.kind === "state" && ["done", "closed"].includes(last.to) && last.of !== "task";
  if (!ended || !work || !makesCommit(work)) return undoHalfDone(begun, state);
  const { commit: start } = work.created.repositories.main;
  const from = work.what === "run" ? start : (work.closes_at ?? start);
  const paths = work.what === "run" ? (work.changed?.files ?? []).map((one) => one.path) : [];
  const verified = (work.what === "run" && work.changed?.after) || (await takePoint(top));
  const mark = markOf(work.created, work.what === "run" ? "run" : "closing");
  const found = await madeSince(top, from, paths, { verified, mark });
  if (found) {
    // What somebody staged on another branch is theirs.
    const here = (await position(top)).branch === branchOf(work);
    await afterCommit(begun, found.ours, here);
    if (work.what === "run") saidOfRun(begun, found.made);
    else saidOfWave(begun, found.made);
    return null;
  }
  if (work.what === "run" && (await pausedAway(begun, work, untaken(begun)))) return null;
  // What the human wrote after the program died is neither put back nor lost without a word (CG-89).
  if (work.what === "run") {
    const theirs = await theirsAtCommit(begun, verified, paths);
    if (theirs.length > 0) {
      spare(top, theirs);
      const text = `files of this work were changed during the stop, just before its commit: ${namesIn(begun, theirs, "taken")}. Put them back as they were, then \`start\` makes the commit; left so, the work is given up, and they stay${untaken(begun)}`;
      // Named: from now on, what is written after this pause is looked for.
      forgetSign(begun);
      await pause(begun, "files-changed", text);
      return null;
    }
  }
  const saved = await undoHalfDone(begun, state);
  if (work.what === "run") await makeRun(begun, work, resultsOf);
  else await makeWave(begun, work);
  return saved;
}

/** What is kept of this work, and of those before that made no commit: but for what somebody changed there (CG-24). */
async function toKeep(begun: Begun): Promise<string[]> {
  const wrong = setUpChanged(begun);
  return (await kept(begun.top)).filter((path) => !wrong.includes(path));
}

async function commitWith(
  begun: Begun,
  paths: readonly string[],
  { message, ...how }: { verified: string; message: string; mark: string },
) {
  const { top, journal } = begun;
  const ours = await toKeep(begun);
  await aboutToMove(begun, how.verified, paths);
  const file = join(journal.folder, "commit.txt");
  write(file, message);
  const made = await commit(top, [...paths, ...ours], { ...how, apart: ours, message: file });
  // A hook may have written there: what goes in the commit was compared, and what is here is ours again.
  if ("commit" in made) await afterCommit(begun, ours);
  journal.putBack();
  return made;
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
  of: readonly Run[] = state.what === "run" ? [state] : state.runs,
): Map<string, string> {
  const pages = new Map<string, string>();
  for (const run of of)
    for (const [name, text] of pagesOf(lines, run, resultsOf(run)))
      pages.set((run.within ? `runs/${run.within.run}/` : "") + name, text);
  if (state.what === "wave") {
    const runs = state.runs.map((one) => [one, resultsOf(one)] as const);
    pages.set("wave.md", pageOfWave(lines, state, resultsOf(state), runs));
  }
  return pages;
}

/** Those of the last run, and of its wave. */
function writePages({ journal }: Begun, resultsOf: ResultsOf): void {
  const { lines } = journal.read();
  const state = stateAfter(lines);
  if (!state) return;
  const last = state.what === "run" ? [state] : state.runs.slice(-1);
  for (const [name, text] of everyPage(lines, state, resultsOf, last)) journal.keepPage(name, text);
}

/** The pages; then nothing is left to go back to (CG-85), and the folder is free (CG-06). */
export function finish(begun: Begun, resultsOf: ResultsOf): void {
  const { top, journal } = begun;
  writePages(begun, resultsOf);
  forgetRestore(top);
  const { lines } = journal.read();
  const state = stateAfter(lines);
  if (state && leavesNothing(state, lines)) freeLock(top);
}

/** Changed at the commit by the human: written after the death, or removed, which no program does there. */
async function theirsAtCommit({ top, last_sign }: Begun, point: Point, paths: readonly string[]) {
  const changed = (await changedSince(top, point)).filter((one) => paths.includes(one.path));
  const half = last_sign ? beingMoved(top) : [];
  const gone = changed
    .filter((one) => one.how === "removed" && half.includes(one.path))
    .map((one) => one.path);
  const there = changed.filter((one) => one.how !== "removed").map((one) => one.path);
  return [...writtenDead(top, last_sign, there), ...gone];
}
