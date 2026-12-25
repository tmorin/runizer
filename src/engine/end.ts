// The end of a run: the commit of what was verified, and the page for the human.
import { join } from "node:path";
import {
  beforeCode,
  DONE,
  isOver,
  type LineContent,
  type LineOf,
  LOCAL,
  type Results,
  type Run,
  type State,
  stateAfter,
  workOf,
} from "../domain/index.ts";
import { removeFolder, write } from "../files/index.ts";
import { freeLock } from "../journal/index.ts";
import { commitMessage, pageOfWave, pagesOf, runMark } from "../report/index.ts";
import { type Change, changedSince, commit, kept, position, unstage } from "../workspace/index.ts";
import type { Begun } from "./compare.ts";

/** Only what was tested and read goes in the commit (CG-8B), with what is kept of this work (CG-07). */
export async function doCommit(begun: Begun, run: Run, resultsOf: (state: State) => Results): Promise<void> {
  const { top, journal } = begun;
  const results = resultsOf(run);
  const work = workOf(results);
  const { changed, created } = run;
  if (!changed || !results.needs || !work) throw new Error("a commit without a change that was read");
  const { main } = created.repositories;
  const paths = changed.files.map((one) => one.path);

  const here = await position(top);
  if (here.branch !== main.branch || here.commit !== main.commit) {
    const where = `the project is now on ${here.branch ?? "no branch"} at ${here.commit}`;
    journal.add(givenUp("project-moved", where));
    return;
  }
  // The tests have told theirs; what is left comes from somebody else (CG-88).
  const said = journal.read().lines.flatMap((one) => (one.kind === "foreign-change" ? one.files : []));
  const more = (await others(top, changed)).map((one) => one.path).filter((path) => !said.includes(path));
  if (more.length > 0)
    journal.add({ kind: "foreign-change", files: more.slice(0, 10), put_back: false, saved: null });
  // The commit holds the journal: nothing is written there afterwards, but if the project refuses it (CG-03).
  journal.add(DONE);
  writePages(begun, resultsOf);
  const ours = await kept(top);
  const message = join(journal.folder, "commit.txt");
  write(message, commitMessage(run, results.needs, work));
  const mark = runMark(created);
  const made = await commit(top, [...paths, ...ours], {
    verified: changed.after,
    apart: ours,
    message,
    mark,
  });
  // A hook may have written there: what goes in the commit was compared, and what is here is ours again.
  journal.putBack();
  const refused = (why: string, subject: string) => journal.add(givenUp(why, subject, "done"));
  if ("moved" in made) refused("changed-since", `changed after they were verified: ${made.moved.join(", ")}`);
  else if ("refused" in made) {
    journal.leaveWords(made.refused);
    refused("commit-refused", "the project refuses the commit");
  }
  // A hook that stages files leaves them so, whatever the commit holds.
  else await unstage(top);
  if ("other" in made)
    refused(
      "commit-changed",
      `a hook changed the commit, or its files, after they were verified: ${made.other.join(", ")}`,
    );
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

function writePages({ journal }: Begun, resultsOf: (state: State) => Results): void {
  const { lines } = journal.read();
  const state = stateAfter(lines);
  if (!state) return;
  const all = resultsOf(state);
  const pages =
    state.what === "run" ? pagesOf(lines, state, all) : [["wave.md", pageOfWave(lines, state, all)] as const];
  for (const [name, text] of pages) journal.keepPage(name, text);
}

/** The page, unless its commit holds it; then nothing is left to go back to (CG-85), and the folder is free (CG-06). */
export function finish(begun: Begun, resultsOf: (state: State) => Results): void {
  const { top, journal } = begun;
  const { lines } = journal.read();
  const state = stateAfter(lines);
  if (!state) return;
  if (state.what === "wave" || !state.committed || state.state !== "done") writePages(begun, resultsOf);
  removeFolder(join(top, LOCAL, "restore"));
  if (leavesNothing(state) && !lines.some((one) => one.kind === "state" && one.why === "set-up-changed"))
    freeLock(top);
}

/**
 * Nothing to go on with, nothing to lose: only a run given up once its code began leaves files. Until the human has
 * looked at them, set-up files changed are not those of a new start either (CG-24).
 */
const leavesNothing = (state: State): boolean =>
  isOver(state) && (state.what === "wave" || state.state === "done" || beforeCode(state));
