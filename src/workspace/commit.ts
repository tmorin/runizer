// The commit of a run: these files, and no other, whatever is staged (RN-72).

import { position } from "./branch.ts";
import { git, words } from "./git.ts";
import { changedSince, type Point } from "./point.ts";

export type Committed =
  /** These files are not those that were verified any more: nothing is committed. */
  | { readonly moved: string[] }
  | { readonly commit: string }
  /** The project refused, by one of its hooks for instance: nothing is committed. */
  | { readonly refused: string }
  /** A hook changed what goes in the commit: it is made, and is not what was verified. */
  | { readonly commit: string; readonly other: string[] };

/** `verified`: the files must still be as they were then, but those `apart`, ours; `message`: a file; `mark`: its last line, by which
 * the commit is found again (CG-84). Hooks are never bypassed. */
export async function commit(
  top: string,
  paths: readonly string[],
  {
    verified,
    apart,
    message,
    mark,
  }: { verified: Point; apart: readonly string[]; message: string; mark: string },
): Promise<Committed> {
  const input = paths.map((path) => `${path}\0`).join("");
  const named = paths.map((path) => `:(top,literal)${path}\0`).join("");
  // New files must be known to git before it can commit them alone.
  await done(top, ["update-index", "--add", "--remove", "--replace", "-z", "--stdin"], input);
  const wanted = entries(await done(top, ["ls-files", "-s", "-z"]), paths);
  // Looked at once they are staged: what is staged is what was verified.
  const moved = (await changedSince(top, verified))
    .map((one) => one.path)
    .filter((path) => paths.includes(path) && !apart.includes(path));
  if (moved.length > 0) {
    await unstage(top, named);
    return { moved };
  }
  const { commit: before } = await position(top);
  const ended = await git(
    top,
    ["commit", "--quiet", "--cleanup=verbatim", "-F", message, "--only", ...FROM_INPUT],
    { input: named },
  );
  const { commit: now } = await position(top);
  if (ended.exit !== 0 || now === null || now === before) {
    await unstage(top, named);
    return { refused: `${ended.err}\n${ended.out}`.trim() || `git commit ended with ${ended.exit}` };
  }
  const made = entries(await done(top, ["ls-tree", "-r", "-z", "HEAD"]), paths);
  const touched = (
    await done(top, ["diff-tree", "-r", "-z", "--no-renames", "--name-only", `${now}^`, now])
  ).split("\0");
  const after = (await changedSince(top, verified)).map((one) => one.path);
  const other = [
    ...after.filter((path) => paths.includes(path) && !apart.includes(path)),
    // A page may be put in the form of the project; the journal, never.
    ...paths.filter(
      (path) => made.get(path) !== wanted.get(path) && !(apart.includes(path) && path.endsWith(".md")),
    ),
    ...touched.filter((path) => path !== "" && !paths.includes(path)),
    ...((await endsWith(top, mark)) ? [] : ["the last line of its message"]),
  ];
  // A hook may have changed our files and left them so: they are here as the commit holds them.
  const held = apart.filter((path) => made.has(path));
  await unstage(top, named);
  await done(top, ["checkout-index", "--force", "-z", "--stdin"], held.map((path) => `${path}\0`).join(""));
  return other.length > 0 ? { commit: now, other: [...new Set(other)] } : { commit: now };
}

/** Whether the last commit is the one of this mark (CG-84). */
export const endsWith = async (top: string, mark: string): Promise<boolean> =>
  (await done(top, ["log", "-1", "--format=%(trailers)"])).split("\n").includes(mark);

/** Each name is given as `literal`: a star in it is a star. A variable would say it too, but to the hooks as well. */
const FROM_INPUT = ["--pathspec-from-file=-", "--pathspec-file-nul"];
const unstage = (top: string, input: string) => git(top, ["reset", "--quiet", ...FROM_INPUT], { input });

const done = async (top: string, args: readonly string[], input = ""): Promise<string> =>
  words(args, await git(top, args, { input }));

/** `<mode> <hash>` of each of these files, from the two ways git lists them. */
function entries(text: string, paths: readonly string[]): Map<string, string> {
  const wanted = new Set(paths);
  const found = new Map<string, string>();
  for (const entry of text.split("\0")) {
    const [, mode, hash, path = ""] = entry.match(/^(\d+) (?:blob )?([0-9a-f]+)(?: \d)?\t([\s\S]*)$/) ?? [];
    if (wanted.has(path)) found.set(path, `${mode} ${hash}`);
  }
  return found;
}
