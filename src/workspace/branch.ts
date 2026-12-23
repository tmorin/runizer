// The branch of a run. Nothing is fetched, and nothing is pushed.
import { git, said } from "./git.ts";

/** The name is taken, or a branch stands where its folder must be: `runizer` forbids `runizer/x` (FM-31). */
export async function branchTaken(top: string, branch: string): Promise<string | null> {
  for (const name of [branch, ...parents(branch)]) {
    const found = await git(top, ["show-ref", "--verify", "--quiet", `refs/heads/${name}`]);
    if (found.exit === 0) return name;
  }
  return null;
}
const parents = (branch: string): string[] =>
  branch.split("/").flatMap((_, index, parts) => (index === 0 ? [] : [parts.slice(0, index).join("/")]));

/** Where the project is: its branch, or nothing out of any, and its commit. */
export interface Position {
  readonly branch: string | null;
  readonly commit: string | null;
}
export async function position(top: string): Promise<Position> {
  const branch = await git(top, ["symbolic-ref", "--short", "-q", "HEAD"]);
  const commit = await git(top, ["rev-parse", "-q", "--verify", "HEAD^{commit}"]);
  return {
    branch: branch.exit === 0 ? branch.out.trim() : null,
    commit: commit.exit === 0 ? commit.out.trim() : null,
  };
}

/** Nothing was staged at the start (CG-83): what is staged now goes back to the files only, where it stays. */
export async function unstage(top: string): Promise<void> {
  await said(top, "reset", "--quiet");
}

/** Makes the branch at the current commit, and goes on it: no file moves, no hook runs. */
export async function onNewBranch(top: string, branch: string): Promise<void> {
  await said(top, "branch", "--no-track", branch, "HEAD");
  await said(top, "symbolic-ref", "-m", "runizer: start of the run", "HEAD", `refs/heads/${branch}`);
}
