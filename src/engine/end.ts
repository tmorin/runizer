// The end of a run: the commit of what was verified, and the page for the human.
import { join } from "node:path";
import {
  type Line,
  type LineContent,
  type LineOf,
  type Results,
  type Returned,
  type Run,
  readingOf,
  reads,
  type State,
  stateAfter,
  workOf,
} from "../domain/index.ts";
import { isNoFolder, kindOf, names, read, remove, removeFolder, write } from "../files/index.ts";
import type { Journal } from "../journal/index.ts";
import { commitMessage, measuresOf, pageOf, pageOfWave, runMark } from "../report/index.ts";
import { type Change, changedSince, commit, LOCAL, position, unstage } from "../workspace/index.ts";
import type { Begun } from "./work.ts";

export const METRICS = ".runizer/metrics";
/** Where the measures wait for a commit. */
const WAITING = `${LOCAL}/metrics`;

/** An agent may write there: only files named as ours are, that are no link, and that replace nothing. */
function waitingIn(top: string): string[] {
  for (const folder of [METRICS, WAITING])
    if (isNoFolder(join(top, folder))) throw new Error(`${folder} is not a folder`);
  return names(join(top, WAITING)).filter(
    (name) =>
      /^\d{8}-[\w-]+\.jsonl$/.test(name) &&
      kindOf(join(top, WAITING, name)) === "file" &&
      kindOf(join(top, METRICS, name)) === null,
  );
}

/** Only what was tested and read goes in the commit (CG-8B), with the measures of the run. */
export async function doCommit(
  { top, journal, harness_version }: Begun,
  run: Run,
  results: Returned,
): Promise<void> {
  const { needs } = results;
  const work = workOf(results);
  const { changed, created } = run;
  if (!changed || !needs || !work) throw new Error("a commit without a change that was read");
  const { main } = created.repositories;
  const paths = changed.files.map((one) => one.path);
  const say = (line: LineContent) => journal.add(line);

  const here = await position(top);
  if (here.branch !== main.branch || here.commit !== main.commit) {
    say(givenUp("project-moved", `the project is now on ${here.branch ?? "no branch"} at ${here.commit}`));
    return;
  }
  const { lines } = journal.read();
  // Those of the runs that made no commit go with this one (CG-07).
  const waiting = waitingIn(top);
  for (const name of waiting) write(join(top, METRICS, name), read(join(top, WAITING, name)) ?? "");
  write(
    join(top, METRICS, `${created.id}.jsonl`),
    measuresOf(lines, run, readings(journal, lines), harness_version),
  );
  const measures = [...waiting, `${created.id}.jsonl`].map((name) => `${METRICS}/${name}`);
  const message = join(journal.folder, "commit.txt");
  write(message, commitMessage(created, needs, work));
  const made = await commit(top, [...paths, ...measures], {
    verified: changed.after,
    apart: measures,
    message,
    mark: runMark(created),
  });
  if ("moved" in made || "refused" in made) {
    for (const path of measures) remove(join(top, path));
    say(
      "moved" in made
        ? givenUp("changed-since", `changed after they were verified: ${made.moved.join(", ")}`)
        : givenUp("commit-refused", `the project refuses the commit: ${made.refused}`),
    );
    return;
  }
  // Said at once: whatever happens next, the commit is there.
  say({ kind: "committed", commit: made.commit, files: [...paths, ...measures] });
  removeFolder(join(top, WAITING));
  // A hook that stages files leaves them so, whatever the commit holds.
  await unstage(top);
  // The tests have told theirs; what is left comes from a hook, or from somebody else meanwhile (CG-88).
  const said = lines.flatMap((one) => (one.kind === "foreign-change" ? one.files : []));
  const more = (await others(top, changed)).map((one) => one.path);
  const rest = more.filter((path) => !said.includes(path) && !measures.includes(path));
  if (rest.length > 0)
    say({ kind: "foreign-change", files: rest.slice(0, 10), put_back: false, saved: null });
  if ("other" in made)
    say(
      givenUp(
        "commit-changed",
        `a hook changed the commit, or its files, after they were verified: ${made.other.join(", ")}`,
      ),
    );
}

/** What changed since the code was written, and is not a part of it: by somebody else, or by the tests. */
export async function others(top: string, { after, files }: LineOf<"changed">): Promise<Change[]> {
  const ours = files.map((one) => one.path);
  return (await changedSince(top, after)).filter((one) => !ours.includes(one.path));
}

/** An action that could not be done, for a reason that the human must know. */
export const givenUp = (why: string, subject: string): LineContent => ({
  ...{ kind: "state", of: "run", from: "running", to: "given-up", why },
  subject: subject.slice(0, LONGEST_WORDS),
});
/** The rest is in the raw output. */
export const LONGEST_WORDS = 1000;

/** What each reader said, those of the rounds before included. */
const readings = (journal: Journal, lines: readonly Line[]) =>
  new Map(
    lines.flatMap((one) =>
      one.kind === "accepted" && reads(one.activity)
        ? [[one.launch, readingOf(journal.result(one.launch, one.sha256))]]
        : [],
    ),
  );

/** The page; then nothing is left to go back to (CG-85). */
export function finish({ top, journal, harness_version }: Begun, resultsOf: (state: State) => Results): void {
  const { lines } = journal.read();
  const state = stateAfter(lines);
  if (!state) return;
  const all = resultsOf(state);
  const page = state.what === "run" ? pageOf(lines, state, all) : pageOfWave(lines, state, all);
  write(join(journal.folder, `${state.what}.md`), page);
  if (state.what === "wave" || !state.committed)
    write(
      join(top, WAITING, `${state.created.id}.jsonl`),
      measuresOf(lines, state, readings(journal, lines), harness_version),
    );
  removeFolder(join(top, LOCAL, "restore"));
}
