// The commit of a run: these files, and no other, whatever is staged (RN-72).

import { join } from "node:path";
import { INDEX, TEST_ITEM } from "../domain/index.ts";
import { read, write } from "../files/index.ts";
import { position } from "./branch.ts";
import { git, words } from "./git.ts";
import { changedSince, committedAs, isOurs, type Point } from "./point.ts";

export type Committed =
  /** These files are not those that were verified any more: nothing is committed. */
  | { readonly moved: string[] }
  | { readonly commit: string }
  /** The project refused, by one of its hooks for instance: nothing is committed. `wrote`: and something else changed. */
  | { readonly refused: string; readonly wrote: boolean }
  /** A hook changed what goes in the commit: it is made, and is not what was verified. */
  | { readonly commit: string; readonly other: string[] }
  /** A hook changed these files of the change, and nothing else: no commit is left, to verify them again (RN-72). */
  | { readonly reformatted: string[] };

/** `verified`: the files must still be as they were then, but those `apart`, ours; `message`: a file; `mark`: its last line, by which
 * the commit is found again (CG-84). `again`: whether files changed by a hook may be verified once more. Hooks are never
 * bypassed. */
export async function commit(
  top: string,
  paths: readonly string[],
  {
    verified,
    apart,
    message,
    mark,
    keeps,
    again,
  }: {
    verified: Point;
    apart: readonly string[];
    message: string;
    mark: string;
    keeps: Keeps;
    again: boolean;
  },
): Promise<Committed> {
  const named = paths.map((path) => `:(top,literal)${path}\0`).join("");
  const wanted = await staged(top, paths);
  // Looked at once they are staged: what is staged is what was verified.
  const ours = (path: string) => paths.includes(path) && !apart.includes(path);
  const found = (await changedSince(top, verified)).map((one) => one.path);
  const moved = found.filter(ours);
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
  /** What a hook changed. */
  const written = async () =>
    (await changedSince(top, verified)).filter(({ path }) => !apart.includes(path) && !found.includes(path));
  /** Those of its files that a hook rewrote; none if it did more: no formatter removes, adds, or writes elsewhere. */
  const rewritten = async (): Promise<string[]> => {
    const since = await written();
    return since.every(({ path, how }) => how === "changed" && ours(path))
      ? since.map((one) => one.path)
      : [];
  };
  /** What Runizer wrote is here as it wrote it, to be found again by the next try. */
  const asWritten = async () => {
    for (const path of apart.filter((one) => one.endsWith(".md"))) {
      const blob = wanted.get(path)?.split(" ")[1];
      if (blob) write(join(top, path), await done(top, ["cat-file", "blob", blob]));
    }
  };
  if (ended.exit !== 0 || now === null || now === before) {
    const files = again ? await rewritten() : [];
    const wrote = now !== before || (await written()).length > 0;
    await unstage(top, named);
    if (files.length === 0)
      return {
        refused: `${ended.err}\n${ended.out}`.trim() || `git commit ended with ${ended.exit}`,
        wrote,
      };
    await asWritten();
    return { reformatted: files };
  }
  const made = await seen(top, { before, now }, paths, { verified, apart, mark, keeps }, wanted);
  // Anything else that a hook did stays said, and the commit with it.
  if (!again || before === null || !("other" in made) || !made.other.every(ours)) return made;
  if ((await rewritten()).length === 0) return made;
  // The commit that was just made, on the one that was there: it is taken back, and the files stay.
  await done(top, ["reset", "--quiet", "--soft", before]);
  await unstage(top, named);
  await asWritten();
  return { reformatted: made.other };
}

/** As they are on disk. New files must be known to git before it can commit them alone. */
async function staged(top: string, paths: readonly string[]): Promise<ReadonlyMap<string, string>> {
  const input = paths.map((path) => `${path}\0`).join("");
  await done(top, ["update-index", "--add", "--remove", "--replace", "-z", "--stdin"], input);
  return entries(await done(top, ["ls-files", "-s", "-z"]), paths);
}

/** What the commit just made holds is what was verified, or it is said. `wanted`: what was staged for it. */
async function seen(
  top: string,
  { before, now }: { before: string | null; now: string },
  paths: readonly string[],
  { verified, apart, mark, keeps }: { verified: Point; apart: readonly string[]; mark: string; keeps: Keeps },
  wanted: ReadonlyMap<string, string>,
): Promise<Extract<Committed, { commit: string }>> {
  const named = paths.map((path) => `:(top,literal)${path}\0`).join("");
  const made = entries(await done(top, ["ls-tree", "-r", "-z", "HEAD"]), paths);
  const touched = await touchedBy(top, now);
  const after = (await changedSince(top, verified)).map((one) => one.path);
  const other = [
    ...after.filter((path) => paths.includes(path) && !apart.includes(path)),
    // A page may be put in the form of the project; the journal, never.
    ...paths.filter(
      (path) => made.get(path) !== wanted.get(path) && !(apart.includes(path) && path.endsWith(".md")),
    ),
    ...touched.filter((path) => !paths.includes(path)),
    // As any page, the item may be put in form; its command is run by the next work, and is the one tried (KN-27).
    ...(paths.includes(TEST_ITEM) && !(await holdsTried(top, keeps)) ? [TEST_ITEM] : []),
    ...((await endsWith(top, mark)) ? [] : ["the last line of its message"]),
    // Ours is the one made on the commit that was there: another one is a hook's, whatever it says.
    ...((await done(top, ["rev-parse", `${now}^@`])).trim() === before ? [] : ["a commit of its own"]),
  ];
  // A hook may have changed our files and left them so: they are here as the commit holds them.
  const held = apart.filter((path) => made.has(path));
  await unstage(top, named);
  await done(top, ["checkout-index", "--force", "-z", "--stdin"], held.map((path) => `${path}\0`).join(""));
  return other.length > 0 ? { commit: now, other: [...new Set(other)] } : { commit: now };
}

const touchedBy = async (top: string, commit: string): Promise<string[]> =>
  (await done(top, ["diff-tree", "-r", "-z", "--no-renames", "--name-only", `${commit}^`, commit]))
    .split("\0")
    .filter(Boolean);

/**
 * After a stop, the commit of this mark is looked for since `from` (CG-84, EN-35): nothing if it was not made. The
 * commit itself is compared with what was verified, unless others were made on it: the folder is not looked at, and
 * nothing is checked out. Of the items of knowledge, those that the run learnt are ours; any other one comes from a hook.
 */
export async function madeSince(
  top: string,
  from: string,
  paths: readonly string[],
  {
    verified,
    learnt,
    mark,
    keeps,
  }: { verified: Point; learnt: readonly string[]; mark: string; keeps: Keeps },
): Promise<{ made: Extract<Committed, { commit: string }>; ours: string[] } | null> {
  const { commit: now } = await position(top);
  if (now === null || now === from) return null;
  if (!(await endsWith(top, mark))) {
    const all = await git(top, ["log", "--format=%H%n%(trailers)", `${from}..HEAD`]);
    return all.out.split("\n").includes(mark) ? { made: { commit: now }, ours: [] } : null;
  }
  const touched = await touchedBy(top, now);
  const ours = touched.filter((path) => isOurs(path) || [INDEX, TEST_ITEM, ...learnt].includes(path));
  const made = entries(await done(top, ["ls-tree", "-r", "-z", "HEAD"]), paths);
  const wanted = await committedAs(top, verified, paths);
  const other = [
    ...paths.filter((path) => made.get(path) !== wanted.get(path)),
    ...touched.filter((path) => !paths.includes(path) && !ours.includes(path)),
    ...(touched.includes(TEST_ITEM) && !(await holdsTried(top, keeps)) ? [TEST_ITEM] : []),
  ];
  // Lines may have been added since; the pages may be in the form of the project.
  for (const path of ours.filter((one) => one.endsWith(".jsonl"))) {
    const held = await git(top, ["cat-file", "blob", `HEAD:${path}`]);
    if (held.exit === 0 && !read(join(top, path))?.startsWith(held.out)) other.push(path);
  }
  return { made: other.length > 0 ? { commit: now, other } : { commit: now }, ours };
}

/** Whether this item of knowledge keeps what was tried. */
type Keeps = (item: string) => boolean;
async function holdsTried(top: string, keeps: Keeps): Promise<boolean> {
  const held = await git(top, ["cat-file", "blob", `HEAD:${TEST_ITEM}`]);
  return held.exit === 0 && keeps(held.out);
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
