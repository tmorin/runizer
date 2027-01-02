// The branch of a run. Nothing is fetched.
import { join, resolve } from "node:path";
import { LOCAL, WAVES } from "../domain/index.ts";
import { exists, kindOf } from "../files/index.ts";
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
  /** Somebody has begun a merge and not committed it: no commit of ours can be made through it. */
  readonly merging: boolean;
  readonly branch: string | null;
  readonly commit: string | null;
}
export async function position(top: string): Promise<Position> {
  const both = await git(top, ["rev-parse", "-q", "HEAD^{commit}", "--symbolic-full-name", "HEAD", ...MERGE]);
  const [hash = "", ref = "", merge = ""] = both.out.trim().split("\n");
  const merging = both.exit === 0 && exists(resolve(top, merge));
  if (both.exit === 0) return { branch: /^refs\/heads\/(.+)$/.exec(ref)?.[1] ?? null, commit: hash, merging };
  const branch = await git(top, ["symbolic-ref", "--short", "-q", "HEAD"]);
  const commit = await git(top, ["rev-parse", "-q", "--verify", "HEAD^{commit}"]);
  return {
    branch: branch.exit === 0 ? branch.out.trim() : null,
    commit: commit.exit === 0 ? commit.out.trim() : null,
    merging,
  };
}
const MERGE = ["--git-path", "MERGE_HEAD"];

/** What was committed on top of `from`: how it is said, and the files that differ. Null if the project is not on it any more. */
export async function madeOn(top: string, from: string) {
  if ((await git(top, ["merge-base", "--is-ancestor", from, "HEAD"])).exit !== 0) return null;
  const log = await said(top, "log", "-10", "--format=%h (%an) %s", `${from}..HEAD`);
  const names = ["diff", "--name-only", "--no-renames", "-z", from, "HEAD", "--", ".", `:!${WAVES}`];
  const files = await said(top, ...names);
  return { said: log.trim().replaceAll("\n", "; ").slice(0, 500), files: files.split("\0").filter(Boolean) };
}

/** These files are again as the last commit has them; those that it does not hold are left. */
export async function asCommitted(top: string, paths: readonly string[]): Promise<void> {
  for (const path of paths) await git(top, ["--literal-pathspecs", "checkout", "HEAD", "--", path]);
}

/**
 * How many commits of the origin, its local branch and the remote one as last fetched, the branch of a work lacks, or
 * its `commit` before there is a branch; and the name of the remote one, if some of them are only there. Null if
 * neither can be read.
 */
export async function lacked(
  top: string,
  origin: string,
  branch: string,
  commit: string,
): Promise<{ readonly count: number; readonly remote: string | null } | null> {
  const at = async (ref: string) =>
    (await git(top, ["rev-parse", "-q", "--verify", `${ref}^{commit}`])).out.trim();
  const [local = "", remote = ""] = await Promise.all([
    at(`refs/heads/${origin}`),
    at(`${origin}@{upstream}`),
  ]);
  const theirs = [local, remote].filter(Boolean);
  if (theirs.length === 0) return null;
  const mine = `^${(await at(`refs/heads/${branch}`)) || commit}`;
  const counted = async (...from: string[]) => Number(await said(top, "rev-list", "--count", ...from, mine));
  const only = local && remote && (await counted(remote, `^${local}`)) > 0;
  return {
    count: await counted(...theirs),
    remote: only ? (await said(top, "rev-parse", "--abbrev-ref", `${origin}@{upstream}`)).trim() : null,
  };
}

const PUSH_AT_MOST_MS = 120_000;

const config = async (top: string, key: string) => (await git(top, ["config", "--get", key])).out.trim();

/**
 * Where a push of the work of `origin` goes: the remote of its upstream, and `target`, its push addresses as git
 * resolves them, and every entry of the config of git that may change a push. Null if there is no such remote, ".", a
 * branch of this repository, included. `target` may hold a login: it is only compared, by its hash.
 */
export async function pushTarget(
  top: string,
  origin: string,
): Promise<{ readonly remote: string; readonly target: string } | null> {
  const remote = await config(top, `branch.${origin}.remote`);
  if (remote === "" || remote === ".") return null;
  const urls = await git(top, ["remote", "get-url", "--push", "--all", "--", remote]);
  if (urls.exit !== 0) return null;
  // Each entry: its key, a new line, its value.
  const entries = (await said(top, "config", "--list", "--includes", "-z")).split("\0");
  return { remote, target: JSON.stringify([urls.out, entries.filter((one) => OF_A_PUSH.test(one))]) };
}
/** git writes in small letters the names of the sections and of the keys. */
const OF_A_PUSH =
  /^(?:(?:remote|url|http|credential|ssh|protocol|push|include|includeif)\.|core\.(?:sshcommand|gitproxy|hookspath)\n|branch\..*\.(?:remote|pushremote)\n)/;

/** The commit of this branch, and of nothing else of the same name, a tag for instance. */
export const tipOf = async (top: string, branch: string): Promise<string> =>
  (await git(top, ["rev-parse", "-q", "--verify", `refs/heads/${branch}^{commit}`])).out.trim();

/**
 * Sends this commit to this branch of the remote, and nothing else, never forced (WV-81, CG-81). Nothing may wait for
 * somebody: no login is asked. `failed`: what git said. `unconfirmed`: stopped for its time, it may have arrived.
 */
export async function pushCommit(
  top: string,
  remote: string,
  commit: string,
  branch: string,
): Promise<{ readonly failed: string | null; readonly unconfirmed: boolean }> {
  const ssh = (await config(top, "core.sshCommand")) || "ssh";
  const ended = await git(
    top,
    // With an empty `core.askPass`, git asks no program, and the terminal is refused below.
    [
      ...["-c", "core.askPass=", "push", "--no-follow-tags", "--recurse-submodules=no"],
      ...["--", remote, `${commit}:refs/heads/${branch}`],
    ],
    {
      hooks: true,
      most_ms: PUSH_AT_MOST_MS,
      group: true,
      plus: {
        ...{ GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "never", SSH_ASKPASS_REQUIRE: "never" },
        GIT_SSH_COMMAND: `${ssh} -o BatchMode=yes`,
      },
    },
  );
  const why = ended.stopped ? "no answer in 2 minutes" : ended.err.trim() || "git failed";
  return { failed: ended.exit === 0 ? null : why, unconfirmed: ended.stopped };
}

/** Nothing was staged at the start (CG-83): what is staged now goes back to the files only, where it stays. */
export async function unstage(top: string): Promise<void> {
  // With a path, a merge that the human has begun is not forgotten.
  await said(top, "reset", "--quiet", "--", ".");
}

/** Makes the branch at the current commit, and goes on it: no file moves, no hook runs. Made by a program that was cut, it is there. */
export async function onNewBranch(top: string, branch: string): Promise<void> {
  const { commit } = await position(top);
  const there = await git(top, ["rev-parse", "-q", "--verify", `refs/heads/${branch}`]);
  if (there.exit !== 0 || there.out.trim() !== commit)
    await said(top, "branch", "--no-track", branch, "HEAD");
  await said(top, "symbolic-ref", "-m", "runizer: start of the run", "HEAD", `refs/heads/${branch}`);
}

const treeIn = async (top: string, ref: string): Promise<string> =>
  (await git(top, ["rev-parse", "-q", "--verify", `${ref}^{tree}`])).out.trim();

/**
 * Keeps these files, as they are now, in one commit made on the current one, under `ref`: where the project is, its
 * files and its index do not move (WV-51). No hook of the project has read it: `ref` is no branch, so that no ordinary
 * push sends it. Null if git refuses, for want of an author for instance.
 */
export async function setAside(
  top: string,
  ref: string,
  paths: readonly string[],
  message: string,
): Promise<string | null> {
  const index = join(top, LOCAL, "restore", "aside-index");
  let last = "";
  for (const [args, input] of [
    [["read-tree", "HEAD"]],
    [
      ["update-index", "--add", "--remove", "--replace", "-z", "--stdin"],
      paths.map((one) => `${one}\0`).join(""),
    ],
    [["write-tree"]],
    [() => ["commit-tree", last, "-p", "HEAD"], message],
    [() => ["update-ref", ref, last, ""]],
  ] as const) {
    const asked = typeof args === "function" ? args() : args;
    // Kept by a program that was cut just after.
    if (asked[0] === "commit-tree" && (await treeIn(top, ref)) === last) return ref;
    const ended = await git(top, asked, { input: input ?? "", plus: { GIT_INDEX_FILE: index } });
    if (ended.exit !== 0) return null;
    last = ended.out.trim();
  }
  return ref;
}

/** A lock of git that is still there once no git works was left by one that was ended: git changes nothing under it. */
export async function indexLock(top: string): Promise<string | null> {
  const path = (await said(top, "rev-parse", "--git-path", "index.lock")).trim();
  return kindOf(resolve(top, path)) ? path : null;
}

/** The commit of this mark (CG-84) made since `from`, wherever the branch is now. */
export async function markedCommit(top: string, mark: string, from: string): Promise<string | null> {
  const asked = ["log", "-1", "--format=%H", "--fixed-strings", `--grep=${mark}`, `${from}..HEAD`];
  const found = await said(top, ...asked);
  return found.trim() || null;
}
