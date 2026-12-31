// Restore points (CG-85): all the files of the project, as they are on disk, kept in `.runizer/local/restore/`.
// Git stores them there, apart from the project: no branch, no reference, no object of the project changes.
import { join, relative } from "node:path";
import { LOCAL, WAVES } from "../domain/index.ts";
import {
  allIn,
  blobId,
  copy,
  isFolder,
  isLink,
  isReadable,
  type Kind,
  kindOf,
  makeFolder,
  moveAside,
  names,
  readLink,
  remove,
  removeFolder,
  rightsOf,
  USUAL,
  writeAs,
} from "../files/index.ts";
import { git, said, words } from "./git.ts";

/** Ours: no work of anybody, so in no restore point. An older wave that changes is seen by CG-24. */
export const isOurs = (path: string): boolean =>
  [LOCAL, WAVES].some((folder) => path.startsWith(`${folder}/`));

/**
 * The name of a restore point, a tree of git that holds: `files`; `ignores`, the files `.gitignore`; `rights`, those
 * of the files that git would not keep.
 */
export type Point = string;

export interface Change {
  readonly path: string;
  readonly how: "added" | "changed" | "removed";
}

const KINDS = ["file", "program", "link"] as const;
const MODE: Record<Kind, string> = { file: "100644", program: "100755", link: "120000" };

/**
 * Without the filters of git: byte for byte. Ignored files and the inside of submodules are not covered.
 * `since`: files are ignored as they were at that point. Otherwise a change of `.gitignore` would make files come and go.
 */
export async function takePoint(top: string, since: Point | null = null): Promise<Point> {
  const seen = await visible(top);
  const now = await ignoresNow(top, seen);
  const listed = since === null ? seen : await visibleAsIn(top, since, now, seen);
  const files = found(top, listed);
  const rights = files.flatMap(({ path, kind }) => {
    const mine = kind === "link" ? USUAL.link : rightsOf(join(top, path));
    return mine === USUAL[kind] ? [] : [[path, mine] as const];
  });
  return tree(top, [
    ["files", await treeOf(top, files)],
    ["rights", await keptRights(top, rights), "100644 blob"],
    ["ignores", since === null ? now : `${since}:ignores`],
  ]);
}

async function tree(top: string, parts: readonly (readonly [string, string, string?])[]): Promise<string> {
  const lines: string[] = [];
  for (const [name, object, what = "040000 tree"] of parts) {
    const hash = object.includes(":") ? (await always(top, ["rev-parse", object])).trim() : object;
    lines.push(`${what} ${hash}\t${name}\n`);
  }
  return (await always(top, ["mktree"], lines.join(""))).trim();
}

/** `point`, but for these files, that are as in `now`. */
export async function withThose(
  top: string,
  point: Point,
  now: Point,
  paths: readonly string[],
): Promise<Point> {
  if (paths.length === 0) return point;
  const each = await entriesIn(top, `${now}:files`);
  const gone = paths.map((path) => `0 ${"0".repeat(now.length)}\t${path}\0`);
  const there = paths.flatMap((path) => {
    const { kind, hash } = each.get(path) ?? {};
    return kind && hash ? [`${MODE[kind]} ${hash}\t${path}\0`] : [];
  });
  await inRoom(top, ["read-tree", `${point}:files`]);
  await inRoom(top, ["update-index", "-z", "--replace", "--index-info"], [...gone, ...there].join(""));
  const files = (await inRoom(top, ["write-tree"])).trim();
  const rights = new Map([...(await rightsIn(top, point))].filter(([path]) => !paths.includes(path)));
  for (const [path, mine] of await rightsIn(top, now)) if (paths.includes(path)) rights.set(path, mine);
  return tree(top, [
    ["files", files],
    ["rights", await keptRights(top, rights), "100644 blob"],
    ["ignores", `${point}:ignores`],
  ]);
}
const keptRights = async (top: string, rights: Iterable<readonly [string, number]>): Promise<string> => {
  const text = [...rights].map(([path, mine]) => `${mine.toString(8)} ${path}\0`).join("");
  return (await always(top, ["hash-object", "-w", "--stdin"], text)).trim();
};

const list = async (top: string, ...options: string[]): Promise<string[]> =>
  (await said(top, "ls-files", "-z", ...options)).split("\0").filter((path) => path !== "");
export const namesFollowed = (top: string) => list(top, "-c");
/** Followed by git, or new and not ignored. */
const visible = (top: string) => list(top, "-c", "-o", "--exclude-standard");
/** What git ignores: a folder ignored whole is one name, that ends with `/`, and git does not go there. */
const hidden = (top: string) => list(top, "-o", "-i", "--exclude-standard", "--directory");
export const namesThere = async (top: string) => [...(await visible(top)), ...(await hidden(top))];

/** The files `.gitignore`, those that git ignores too; not those of a folder where git does not go. */
async function ignoresNow(top: string, seen: readonly string[]): Promise<string> {
  const all = [...seen, ...(await hidden(top))];
  const ignores = found(
    top,
    all.filter((path) => /(^|\/)\.gitignore$/.test(path)),
  ).filter((one) => one.kind !== "link");
  // They seldom change: git is asked once for the same ones.
  const held = ignores.map(({ path, kind }) => `${kind} ${blobId(join(top, path), "")} ${path}`);
  return once(top, `ignores\0${held.join("\0")}`, () => treeOf(top, ignores));
}

/** What was ignored at that point is, and nothing else; what it holds stays seen, whatever git now says of it. */
async function visibleAsIn(
  top: string,
  since: Point,
  now: string,
  seen: readonly string[],
): Promise<string[]> {
  const before = await namesIn(top, since);
  if ((await always(top, ["rev-parse", `${since}:ignores`])).trim() === now) return [...seen, ...before];
  const others = await list(top, "-o");
  // The files `.gitignore` of then are written apart, in a folder that git takes for the project.
  const folder = join(top, LOCAL, "restore", "ignores");
  removeFolder(folder);
  makeFolder(folder);
  await bringOut(top, `${since}:ignores`, await namesIn(top, since, "ignores"), folder);
  const plus = {
    GIT_DIR: (await said(top, "rev-parse", "--absolute-git-dir")).replace(/\n$/, ""),
    GIT_WORK_TREE: folder,
    GIT_INDEX_FILE: join(top, LOCAL, "restore", "no-index"),
  };
  // `./`: a name that starts with `:` is a name.
  const input = others.map((path) => `./${path}\0`).join("");
  const args = ["check-ignore", "--no-index", "--stdin", "-z"];
  const ended = await git(folder, args, { input, plus });
  // 1: none is ignored.
  const ignored = new Set((ended.exit === 1 ? "" : words(args, ended)).split("\0"));
  return [...(await namesFollowed(top)), ...others.filter((path) => !ignored.has(`./${path}`)), ...before];
}

/** A point of which the objects are gone is of no use. */
export const isKept = (top: string, point: Point): Promise<boolean> =>
  namesIn(top, point).then(
    () => true,
    () => false,
  );

/** `<mode> <hash>` of these files at that point, as a commit would hold them: with the filters of git. */
export async function committedAs(
  top: string,
  point: Point,
  paths: readonly string[],
): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  if (paths.length === 0) return found;
  const kept = await entriesIn(top, `${point}:files`);
  const there = paths.filter((path) => kept.has(path));
  const folder = join(top, LOCAL, "restore", "filtered");
  removeFolder(folder);
  makeFolder(folder);
  await bringOut(top, `${point}:files`, there, folder);
  for (const path of there) {
    const { kind = "file", hash = "" } = kept.get(path) ?? {};
    const as =
      kind === "link" ? hash : await said(top, "hash-object", `--path=${path}`, "--", join(folder, path));
    found.set(path, `${MODE[kind]} ${as.trim()}`);
  }
  return found;
}

/** What is staged, and is not what the disk holds, is copied in `saved`: a reset of the index would lose it (CG-90). */
export async function saveStaged(top: string, saved: string): Promise<void> {
  const list = async (...options: string[]) =>
    (await said(top, "diff", "--name-only", "-z", ...options)).split("\0").filter(Boolean);
  const staged = new Set(await list("--cached", "--diff-filter=d"));
  const lost = (await list()).filter((one) => staged.has(one));
  if (lost.length > 0) newFolder(top, saved);
  for (const path of lost) {
    const args = ["cat-file", "blob", `:0:${path}`];
    const ended = await git(top, args);
    words(args, ended);
    writeAs("file", join(saved, path), ended.bytes, USUAL.file);
  }
}

/** Copies in `saved` what these files hold now, those behind a link left out; says how many. */
export function saveAsNow(top: string, paths: readonly string[], saved: string): number {
  const there = found(top, paths);
  if (there.length > 0) newFolder(top, saved);
  for (const { path } of there) copy(join(top, path), join(saved, path));
  return there.length;
}

/** The names that a point holds. */
export async function namesIn(top: string, point: Point, part = "files"): Promise<string[]> {
  const args = ["ls-tree", "-r", "-z", "--name-only", `${point}:${part}`];
  return (await always(top, args)).split("\0").filter((path) => path !== "");
}

/** A file as a point holds it: one of `namesIn`. */
export const textAt = (top: string, point: Point, path: string): Promise<string> =>
  always(top, ["cat-file", "blob", `${point}:files/${path}`]);

/** We may not read it. A link is kept as a link: what it leads to is not read. */
export const isClosed = (path: string): boolean => {
  const kind = kindOf(path);
  return kind !== null && kind !== "link" && !isReadable(path);
};

interface Found {
  readonly path: string;
  readonly kind: Kind;
}
const found = (top: string, listed: readonly string[]): Found[] =>
  [...new Set(listed)].flatMap((path) => {
    // One that cannot be read is in no point: `look` says it.
    const kind = isOurs(path) || isClosed(join(top, path)) ? null : kindIn(top, path);
    return kind ? [{ path, kind }] : [];
  });

/** Keeps these files, as they are on disk. */
async function treeOf(top: string, files: readonly Found[]): Promise<string> {
  const apart = await room(top);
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
  return once(top, index, async () => {
    await inRoom(top, ["read-tree", "--empty"]);
    await inRoom(top, ["update-index", "-z", "--index-info"], index);
    return (await inRoom(top, ["write-tree"])).trim();
  });
}

/** What changed on disk since then. */
export const changedSince = async (top: string, point: Point): Promise<Change[]> =>
  between(top, point, await takePoint(top, point));

export async function between(top: string, point: Point, now: Point): Promise<Change[]> {
  const args = ["diff-tree", "-r", "-z", "--no-renames", "--name-status", `${point}:files`, `${now}:files`];
  const parts = (await always(top, args)).split("\0");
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
    if (!isClosed(place)) copy(place, join(saved, path));
    remove(place);
  }
  // A folder may have taken the place of a file: what it still holds, ignored by git for instance, is kept too.
  for (const { path, how } of changes)
    if (how !== "added" && !behindLink(top, path) && isFolder(join(top, path)))
      moveAside(join(top, path), join(saved, path));
  await bringOut(top, `${point}:files`, thoseBefore(changes), top, await rightsIn(top, point));
}

/**
 * Puts what `mine` made of these files, since `base`, on the project as it is, `now`: whole where nobody else changed
 * them, else line by line, as git does (WV-52). If one does not fit, nothing is written, and their names are returned.
 */
export async function fitOn(
  top: string,
  { base, mine, now }: Readonly<Record<"base" | "mine" | "now", Point>>,
  paths: readonly string[],
  saved: string,
): Promise<string[]> {
  const [before, made, there] = await Promise.all(
    [base, mine, now].map((point) => entriesIn(top, `${point}:files`)),
  );
  const at = (all: typeof made, path: string) => all?.get(path);
  const same = (one: ReturnType<typeof at>, other: typeof one) =>
    one?.kind === other?.kind && one?.hash === other?.hash;
  const left = paths.filter((path) => !same(at(made, path), at(there, path)));
  const goes = new Set(left.filter((path) => !at(made, path)));
  const taken = left.filter((path) => at(made, path) && isTaken(top, path, goes, !at(there, path)));
  const both = left.filter((path) => !taken.includes(path) && !same(at(before, path), at(there, path)));
  const merged = new Map<string, Buffer>();
  const clash = [...taken];
  const folder = join(top, LOCAL, "restore", "fit");
  removeFolder(folder);
  for (const path of both) {
    const sides = [at(made, path), at(before, path), at(there, path)];
    const texts = sides.every((one) => one && one.kind !== "link");
    if (texts)
      for (const [side, point] of [mine, base, now].entries())
        await bringOut(top, `${point}:files`, [path], join(folder, `${side}`));
    const names = [0, 1, 2].map((side) => join(folder, `${side}`, path));
    const ended = texts ? await git(top, ["merge-file", "-p", "--", ...names]) : null;
    // Above zero: how many places differ; it cannot, if it is no text.
    if (ended?.exit === 0) merged.set(path, ended.bytes);
    else clash.push(path);
  }
  removeFolder(folder);
  if (clash.length > 0) return clash;
  const changes = left.map((path) => ({ path, how: at(made, path) ? "changed" : "added" }) as const);
  await putBack(top, mine, changes, saved);
  for (const [path, bytes] of merged) {
    const place = join(top, path);
    writeAs("file", place, bytes, rightsOf(place));
  }
  return [];
}

/**
 * A file cannot be written there without what somebody else has there: a file above it, a folder that holds others than
 * those that go, or a file that the point does not hold, ignored by git for instance (`unseen`).
 */
function isTaken(top: string, path: string, goes: ReadonlySet<string>, unseen: boolean): boolean {
  const place = join(top, path);
  const above = path
    .split("/")
    .flatMap((_, index, parts) => (index > 0 ? [parts.slice(0, index).join("/")] : []));
  if (above.some((one) => kindOf(join(top, one)) && !goes.has(one))) return true;
  if (!isFolder(place)) return unseen && kindOf(place) !== null;
  return allIn(place).some((one) => !isFolder(join(place, one)) && !goes.has(`${path}/${one}`));
}

/** Copies in `saved` what these files held at that point; those that were not there are left out. */
export async function saveAsBefore(
  top: string,
  point: Point,
  changes: readonly Change[],
  saved: string,
): Promise<void> {
  newFolder(top, saved);
  await bringOut(top, `${point}:files`, thoseBefore(changes), saved, await rightsIn(top, point));
}

const thoseBefore = (changes: readonly Change[]): string[] =>
  changes.filter((one) => one.how !== "added").map((one) => one.path);

async function rightsIn(top: string, point: Point): Promise<Map<string, number>> {
  const kept = (await inRoom(top, ["cat-file", "blob", `${point}:rights`])).split("\0").filter(Boolean);
  return new Map(
    kept.map((one) => [one.slice(one.indexOf(" ") + 1), Number.parseInt(one.slice(0, one.indexOf(" ")), 8)]),
  );
}

/** Copies go in a folder of their own: nobody has put anything there before, nor a link in its place. */
function newFolder(top: string, saved: string): void {
  if (behindLink(top, `${relative(top, saved)}/x`) || names(saved).length > 0)
    throw new Error(`${saved} was there before the copies: none can be kept`);
}

async function entriesIn(top: string, from: string): Promise<Map<string, { kind: Kind; hash: string }>> {
  const entries = new Map<string, { kind: Kind; hash: string }>();
  for (const entry of (await inRoom(top, ["ls-tree", "-r", "-z", from])).split("\0")) {
    const [, mode = "", hash = "", path = ""] = entry.match(/^(\d+) blob ([0-9a-f]+)\t([\s\S]*)$/) ?? [];
    const kind = KINDS.find((one) => MODE[one] === mode);
    if (kind) entries.set(path, { kind, hash });
  }
  return entries;
}

async function bringOut(
  top: string,
  from: string,
  paths: readonly string[],
  to: string,
  rights: ReadonlyMap<string, number> = new Map(),
): Promise<void> {
  if (paths.length === 0) return;
  const kept = await entriesIn(top, from);
  for (const path of paths) {
    const { kind, hash } = kept.get(path) ?? {};
    if (!kind || !hash) throw new Error(`${path} is not in the restore point ${from}`);
    const args = ["cat-file", "blob", hash];
    const ended = await git(top, args, await room(top));
    words(args, ended);
    if (behindLink(to, path)) throw new Error(`${path} cannot be written: one of its folders is a link`);
    writeAs(kind, join(to, path), ended.bytes, rights.get(path) ?? USUAL[kind]);
  }
}

/** What a path is in the project. Behind a link, it is not in the project any more, whatever git lists. */
const kindIn = (top: string, path: string): Kind | null =>
  behindLink(top, path) ? null : kindOf(join(top, path));
const behindLink = (top: string, path: string): boolean =>
  path.split("/").some((_, index, parts) => index > 0 && isLink(join(top, ...parts.slice(0, index))));

/** Objects of git never change: what was asked once of them, by their names, is not asked again. */
const answers = new Map<string, string>();
async function once(top: string, asked: string, ask: () => Promise<string>): Promise<string> {
  const key = `${top}\0${asked}`;
  const known = answers.get(key) ?? (await ask());
  answers.set(key, known);
  return known;
}
const always = (top: string, args: readonly string[], input = ""): Promise<string> =>
  once(top, [...args, input].join("\0"), () => inRoom(top, args, input));

async function inRoom(top: string, args: readonly string[], input = ""): Promise<string> {
  return words(args, await git(top, args, { ...(await room(top)), input }));
}

/** Where git keeps the restore points, and where it looks for nothing else. */
async function room(top: string): Promise<{ plus: Record<string, string> }> {
  const folder = join(top, LOCAL, "restore");
  makeFolder(join(folder, "objects"));
  return { plus: { GIT_OBJECT_DIRECTORY: join(folder, "objects"), GIT_INDEX_FILE: join(folder, "index") } };
}
