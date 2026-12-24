// How git is spoken to.
import { type Ended, run, sleep, stopwatch } from "../process/index.ts";

/** How long somebody else may hold the index: an editor, or the human in a terminal. */
const LOCKED_AT_MOST_MS = 10_000;

/**
 * Git, told nothing by the variables of the one who launched us (a hook of git sets `GIT_DIR`, for instance),
 * and answering in English. No program that the project names runs by the way, but the hooks of a commit:
 * they find the language of the human, and nothing of ours.
 */
export async function git(
  folder: string,
  args: readonly string[],
  how: { input?: string; plus?: Record<string, string> } = {},
): Promise<Ended> {
  const isCommit = args[0] === "commit";
  const quiet = ["-c", "core.fsmonitor=false", ...(isCommit ? [] : ["-c", "core.hooksPath=/dev/null"])];
  const once = () =>
    run("git", [...quiet, ...args], {
      folder,
      ...(how.input === undefined ? {} : { input: how.input }),
      without: (name) => name.startsWith("GIT_") && !/^GIT_(AUTHOR|COMMITTER|CONFIG)_/.test(name),
      plus: isCommit ? {} : { LC_ALL: "C", GIT_OPTIONAL_LOCKS: "0", ...how.plus },
    });
  const elapsed = stopwatch();
  for (;;) {
    const ended = await once();
    // Before a commit, the index was just taken; and a hook that refuses is not asked again.
    if (isCommit || ended.exit === 0 || !/index\.lock/.test(ended.err) || elapsed() > LOCKED_AT_MOST_MS)
      return ended;
    await sleep(100);
  }
}

/** What git says, or an error with its words: a defect, or a project that git no longer reads. */
export async function said(folder: string, ...args: string[]): Promise<string> {
  return words(args, await git(folder, args));
}
export function words(args: readonly string[], ended: Ended): string {
  if (ended.exit !== 0) throw new Error(`git ${args[0]}: ${ended.err.trim() || "failed"}`);
  return ended.out;
}
