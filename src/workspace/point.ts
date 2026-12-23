// Restore points (CG-85): all the files of the project, as they are on disk, kept in `.runizer/local/restore/`.
// Git stores them there, apart from the project: no branch, no reference, no object of the project changes.
import { join, relative } from "node:path";
import {
  copy,
  isFolder,
  isLink,
  type Kind,
  kindOf,
  makeFolder,
  moveAside,
  names,
  readLink,
  remove,
  writeAs,
} from "../files/index.ts";
import { git, said, words } from "./git.ts";
import { LOCAL } from "./look.ts";

/** The name of a restore point: a tree of git. */
export type Point = string;

export interface Change {
  readonly path: string;
  readonly how: "added" | "changed" | "removed";
}

const KINDS = ["file", "program", "link"] as const;
const MODE: Record<Kind, string> = { file: "100644", program: "100755", link: "120000" };

/** Without the filters of git: byte for byte. Ignored files and the inside of submodules are not covered. */
export async function takePoint(top: string): Promise<Point> {
  const apart = await room(top);
  const listed = await said(top, "ls-files", "-z", "-c", "-o", "--exclude-standard", "--deduplicate");
  const files = listed.split("\0").flatMap((path) => {
    const kind = path === "" || path.startsWith(`${LOCAL}/`) ? null : kindIn(top, path);
    return kind ? [{ path, kind }] : [];
  });
  // One launch of git for all of them, but links, and names that it would not read as they are.
  const plain = files.filter(({ path, kind }) => kind !== "link" && !/^"|[\n\r]/.test(path));
  const args = ["hash-object", "-w", "--no-filters", "--stdin-paths"];
  const input = plain.map(({ path }) => `${path}\n`).join("");
  const hashes = words(args, await git(top, args, { ...apart, input })).split("\n");
  const kept = new Map(plain.map(({ path }, index) => [path, hashes[index] ?? ""]));
  for (const { path, kind } of files.filter((one) => !kept.has(one.path))) {
    const alone =
      kind === "link"
        ? { args: ["hash-object", "-w", "--no-filters", "--stdin"], input: readLink(join(top, path)) }
        : { args: ["hash-object", "-w", "--no-filters", "--", path], input: "" };
    kept.set(path, words(alone.args, await git(top, alone.args, { ...apart, input: alone.input })).trim());
  }
  const index = files.map(({ path, kind }) => `${MODE[kind]} ${kept.get(path)}\t${path}\0`).join("");
  await inRoom(top, ["read-tree", "--empty"]);
  await inRoom(top, ["update-index", "-z", "--index-info"], index);
  return (await inRoom(top, ["write-tree"])).trim();
}

/** What changed on disk since then. */
export const changedSince = async (top: string, point: Point): Promise<Change[]> =>
  between(top, point, await takePoint(top));

export async function between(top: string, point: Point, now: Point): Promise<Change[]> {
  const args = ["diff-tree", "-r", "-z", "--no-renames", "--name-status", point, now];
  const parts = (await inRoom(top, args)).split("\0");
  const HOW: Record<string, Change["how"]> = { A: "added", D: "removed" };
  const changes: Change[] = [];
  for (let index = 0; index + 1 < parts.length; index += 2)
    changes.push({ how: HOW[parts[index] ?? ""] ?? "changed", path: parts[index + 1] ?? "" });
  return changes;
}

/**
 * Puts files back as they were, what they hold now being first copied in `saved`: it may come from the human,
 * who works in the same folder (CG-8A).
 */
export async function putBack(
  top: string,
  point: Point,
  changes: readonly Change[],
  saved: string,
): Promise<void> {
  newFolder(top, saved);
  for (const { path } of changes) {
    const place = join(top, path);
    if (!kindIn(top, path)) continue;
    copy(place, join(saved, path));
    remove(place);
  }
  // A folder may have taken the place of a file: what it still holds, ignored by git for instance, is kept too.
  for (const { path, how } of changes)
    if (how !== "added" && !behindLink(top, path) && isFolder(join(top, path)))
      moveAside(join(top, path), join(saved, path));
  await bringOut(top, point, changes, top);
}

/** Copies in `saved` what these files held at that point; those that were not there are left out. */
export function saveAsBefore(top: string, point: Point, changes: readonly Change[], saved: string) {
  newFolder(top, saved);
  return bringOut(top, point, changes, saved);
}

/** Copies go in a folder of their own: nobody has put anything there before, nor a link in its place. */
function newFolder(top: string, saved: string): void {
  if (behindLink(top, `${relative(top, saved)}/x`) || names(saved).length > 0)
    throw new Error(`${saved} was there before the copies: none can be kept`);
}

async function bringOut(top: string, point: Point, changes: readonly Change[], to: string): Promise<void> {
  const before = changes.filter((one) => one.how !== "added");
  if (before.length === 0) return;
  const kept = new Map<string, { kind: Kind; hash: string }>();
  for (const entry of (await inRoom(top, ["ls-tree", "-r", "-z", point])).split("\0")) {
    const [, mode = "", hash = "", path = ""] = entry.match(/^(\d+) blob ([0-9a-f]+)\t([\s\S]*)$/) ?? [];
    const kind = KINDS.find((one) => MODE[one] === mode);
    if (kind) kept.set(path, { kind, hash });
  }
  for (const { path } of before) {
    const { kind, hash } = kept.get(path) ?? {};
    if (!kind || !hash) throw new Error(`${path} is not in the restore point ${point}`);
    const args = ["cat-file", "blob", hash];
    const ended = await git(top, args, await room(top));
    words(args, ended);
    if (behindLink(to, path)) throw new Error(`${path} cannot be written: one of its folders is a link`);
    writeAs(kind, join(to, path), ended.bytes);
  }
}

/** What a path is in the project. Behind a link, it is not in the project any more, whatever git lists. */
const kindIn = (top: string, path: string): Kind | null =>
  behindLink(top, path) ? null : kindOf(join(top, path));
const behindLink = (top: string, path: string): boolean =>
  path.split("/").some((_, index, parts) => index > 0 && isLink(join(top, ...parts.slice(0, index))));

async function inRoom(top: string, args: readonly string[], input = ""): Promise<string> {
  return words(args, await git(top, args, { ...(await room(top)), input }));
}

/** Where git keeps the restore points, and where it looks for nothing else. */
async function room(top: string): Promise<{ plus: Record<string, string> }> {
  const folder = join(top, LOCAL, "restore");
  makeFolder(join(folder, "objects"));
  return { plus: { GIT_OBJECT_DIRECTORY: join(folder, "objects"), GIT_INDEX_FILE: join(folder, "index") } };
}
