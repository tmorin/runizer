// How git is spoken to.
import { type Ended, run } from "../process/index.ts";

/**
 * Git, told nothing by the variables of the one who launched us (a hook of git sets `GIT_DIR`, for instance),
 * and answering in English. No program that the project names runs by the way, but the hooks of a commit.
 */
export function git(
  folder: string,
  args: readonly string[],
  how: { input?: string; plus?: Record<string, string> } = {},
): Promise<Ended> {
  const quiet = [
    "-c",
    "core.fsmonitor=false",
    ...(args[0] === "commit" ? [] : ["-c", "core.hooksPath=/dev/null"]),
  ];
  return run("git", [...quiet, ...args], {
    folder,
    ...(how.input === undefined ? {} : { input: how.input }),
    without: (name) => name.startsWith("GIT_") && !/^GIT_(AUTHOR|COMMITTER|CONFIG)_/.test(name),
    plus: { LC_ALL: "C", GIT_OPTIONAL_LOCKS: "0", ...how.plus },
  });
}

/** What git says, or an error with its words: a defect, or a project that git no longer reads. */
export async function said(folder: string, ...args: string[]): Promise<string> {
  return words(args, await git(folder, args));
}
export function words(args: readonly string[], ended: Ended): string {
  if (ended.exit !== 0) throw new Error(`git ${args[0]}: ${ended.err.trim() || "failed"}`);
  return ended.out;
}
