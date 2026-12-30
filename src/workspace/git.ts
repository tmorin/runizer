// How git is spoken to.
import { type Ended, MARK_OF_GIT, myself, run, sleep, stopwatch } from "../process/index.ts";

/** How long somebody else may hold the index: an editor, or the human in a terminal. */
const LOCKED_AT_MOST_MS = 10_000;

const { pid, since } = myself();
const MARK = { [MARK_OF_GIT]: `${pid}-${since}` };

/**
 * Git, told nothing by the variables of the one who launched us (a hook of git sets `GIT_DIR`, for instance),
 * and answering in English. No program that the project names runs by the way, but the hooks of a commit and of a push:
 * they find the language of the human, and nothing of ours but the mark by which it is waited for after a stop.
 */
export async function git(
  folder: string,
  args: readonly string[],
  how: {
    input?: string;
    plus?: Record<string, string>;
    hooks?: boolean;
    most_ms?: number;
    group?: boolean;
  } = {},
): Promise<Ended> {
  const isCommit = args[0] === "commit";
  const quiet = [
    "-c",
    "core.fsmonitor=false",
    ...(isCommit || how.hooks ? [] : ["-c", "core.hooksPath=/dev/null"]),
  ];
  const once = () =>
    run("git", [...quiet, ...args], {
      folder,
      ...(how.most_ms === undefined ? {} : { most_ms: how.most_ms }),
      ...(how.group ? { group: true } : {}),
      ...(how.input === undefined ? {} : { input: how.input }),
      without: (name) => name.startsWith("GIT_") && !/^GIT_(AUTHOR|COMMITTER|CONFIG)_/.test(name),
      plus: { ...MARK, ...(isCommit ? {} : { LC_ALL: "C", GIT_OPTIONAL_LOCKS: "0", ...how.plus }) },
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
