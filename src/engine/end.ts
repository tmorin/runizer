// The end of a run, or of a wave: the commit of what was verified, and the pages for the human.
import { join, relative } from "node:path";
import {
  type LineContent,
  type LineOf,
  LOCAL,
  leavesNothing,
  type Results,
  type Run,
  type State,
  stateAfter,
  stopped,
  type Wave,
  workOf,
} from "../domain/index.ts";
import { removeFolder, write } from "../files/index.ts";
import { freeLock } from "../journal/index.ts";
import { closingMessage, commitMessage, markOf, pageOfWave, pagesOf } from "../report/index.ts";
import {
  between,
  type Change,
  changedSince,
  commit,
  kept,
  position,
  putBack,
  setAside,
  takePoint,
  unseenSince,
  unstage,
} from "../workspace/index.ts";
import { type Begun, movedSince, movedTo, noLonger, setUpChanged, setUpOf } from "./compare.ts";

type ResultsOf = (state: State) => Results;

/** A run of a wave starts from the commit of the one before (WV-50). */
export async function doBegin(begun: Begun, state: State, run: string, resultsOf: ResultsOf): Promise<void> {
  if (state.what !== "wave") throw new Error("only a wave has runs");
  // One that ended without a commit has its pages here, before the next one.
  writePages(begun, resultsOf);
  const moved = await movedSince(begun.top, state);
  const { commit } = await position(begun.top);
  begun.journal.add(
    moved !== null || commit === null
      ? stopped(state, "project-moved", moved ?? "the project has no commit any more")
      : {
          ...{ kind: "state", of: "run", run, commit },
          ...{ from: "not-started", to: "running", phase: "needs", why: "its-turn" },
        },
  );
}

/** What a run given up left goes away with a copy: the next one starts from the last commit (WV-50, WV-51). */
export async function doPutBack({ top, journal }: Begun, state: State): Promise<void> {
  const last = state.what === "wave" ? state.runs.at(-1) : state;
  if (!last?.began) throw new Error("nothing to put back");
  const moved = await movedSince(top, state);
  if (moved !== null) {
    journal.add(stopped(state, "project-moved", moved));
    return;
  }
  // The second time, beside the first.
  const run = `${last.within?.run ?? "work"}${last.directions.length > 0 ? `-${last.directions.length + 1}` : ""}`;
  const { restore, at } = last.began;
  const { files = [], after = restore } = last.changed ?? {};
  // All of them: the journal holds the first ones only.
  const { ignored } = await unseenSince(top, at, after);
  const copies = join(journal.folder, "saved", run);
  const paths = files.map((one) => one.path);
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
  if (shown.length > 0) await putBack(top, restore, shown, `${copies}-hidden`);
  const copied = files.some((one) => one.how !== "removed");
  const where = ref ?? (copied ? relative(top, copies) : null);
  const who = last.within?.run ?? "the run";
  const what = files.length > 0 ? `What ${who} left is put back` : `${who} left nothing`;
  const text = `${what}${where ? `; it is kept in ${where}` : ""}.`;
  journal.add({ kind: "noted", what: "put-back", text, ...(where ? { kept: where } : {}) });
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
  const results = resultsOf(run);
  const work = workOf(results);
  const { changed, created } = run;
  if (!changed || !results.needs || !work) throw new Error("a commit without a change that was read");
  const paths = changed.files.map((one) => one.path);

  const away = await movedTo(top, run);
  if (away) {
    journal.add(givenUp("project-moved", away));
    return;
  }
  // The tests have told theirs; what is left comes from somebody else (CG-88).
  const said = journal.read().lines.flatMap((one) => (one.kind === "foreign-change" ? one.files : []));
  const more = (await others(top, changed)).map((one) => one.path).filter((path) => !said.includes(path));
  if (more.length > 0)
    journal.add({ kind: "foreign-change", files: more.slice(0, 10), put_back: false, saved: null });
  const gone = noLonger(journal, run);
  if (gone.length > 0) {
    const who = run.within ? `${run.within.run}: ` : "";
    const text = `${who}Tests that passed before the change, and that no pass shows now (${gone.length}): ${gone.slice(0, 10).join(", ")}${gone.length > 10 ? "…" : ""}`;
    journal.add({ kind: "noted", what: "tests-gone", text });
  }
  journal.add(line);
  writePages(begun, resultsOf);
  const made = await commitWith(begun, paths, {
    verified: changed.after,
    message: commitMessage(run, results.needs, work),
    mark: markOf(created, "run"),
  });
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
  const { top, journal } = begun;
  const moved = await movedSince(top, wave);
  journal.add(line);
  writePages(begun, resultsOf);
  const no = (why: string) =>
    journal.add({ kind: "noted", what: "commit-refused", text: `The closing is in no commit: ${why}.` });
  if (moved) {
    no(moved);
    return;
  }
  if ((await toKeep(begun)).length === 0) return;
  const made = await commitWith(begun, [], {
    verified: await takePoint(top),
    message: closingMessage(wave),
    mark: markOf(wave.created, "closing"),
  });
  if ("refused" in made) {
    journal.leaveWords(made.refused);
    no("the project refuses it");
  } else if ("other" in made)
    journal.add({
      ...{ kind: "noted", what: "commit-changed" },
      text: `A hook changed the commit of the closing: ${made.other.join(", ")}.`,
    });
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
  const file = join(journal.folder, "commit.txt");
  write(file, message);
  const made = await commit(top, [...paths, ...ours], { ...how, apart: ours, message: file });
  // A hook may have written there: what goes in the commit was compared, and what is here is ours again.
  if ("commit" in made) {
    journal.takePages();
    // Those of the works before, which this commit held.
    for (const [path, now] of setUpOf(top, journal)) if (ours.includes(path)) begun.set_up.set(path, now);
  }
  journal.putBack();
  // A hook that stages files leaves them so, whatever the commit holds.
  if ("commit" in made) await unstage(top);
  return made;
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
/** The rest is in the raw output. */
export const LONGEST_WORDS = 1000;

/** The pages of the last run, and of its wave. */
function writePages({ journal }: Begun, resultsOf: ResultsOf): void {
  const { lines } = journal.read();
  const state = stateAfter(lines);
  if (!state) return;
  const run = state.what === "run" ? state : state.runs.at(-1);
  const folder = run?.within ? `runs/${run.within.run}/` : "";
  for (const [name, text] of run ? pagesOf(lines, run, resultsOf(run)) : [])
    journal.keepPage(folder + name, text);
  if (state.what === "wave") {
    const runs = state.runs.map((one) => [one, resultsOf(one)] as const);
    journal.keepPage("wave.md", pageOfWave(lines, state, resultsOf(state), runs));
  }
}

/** The pages; then nothing is left to go back to (CG-85), and the folder is free (CG-06). */
export function finish(begun: Begun, resultsOf: ResultsOf): void {
  const { top, journal } = begun;
  writePages(begun, resultsOf);
  removeFolder(join(top, LOCAL, "restore"));
  const { lines } = journal.read();
  const state = stateAfter(lines);
  if (state && leavesNothing(state, lines)) freeLock(top);
}
