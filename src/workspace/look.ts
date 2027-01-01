// What a project is, seen by git. Only our own line of exclusion is written here.
import { join } from "node:path";
import { isRunName, LOCAL, NEEDS, WAVES } from "../domain/index.ts";
import {
  append,
  blobId,
  changedAfter,
  exists,
  isNoFolder,
  kindOf,
  makePrivate,
  read,
} from "../files/index.ts";
import { position } from "./branch.ts";
import { git, said } from "./git.ts";
import { isClosed, isOurs, namesIn, type Point } from "./point.ts";

/** What a project is before a start. Nothing is changed by looking. */
export interface Project {
  /** The working folder; nothing if the place is in no project of git. */
  readonly top: string | null;
  readonly branch: string | null;
  readonly commit: string | null;
  /** Files known to git, changed and not committed (CG-83). */
  readonly changed: readonly string[];
  /** New files, not ignored. */
  readonly unknown: readonly string[];
  readonly author: boolean;
  /** Our folder came with the project, or leads elsewhere: what it holds is not from us. */
  readonly local_not_ours: boolean;
  readonly submodules: boolean;
  /** Other repositories inside, not followed, names that are not UTF-8, files that we may not read: no restore point holds them (CG-87). */
  readonly out_of_reach: readonly string[];
}

export async function look(place: string): Promise<Project> {
  const found = await git(place, ["rev-parse", "--show-toplevel"]);
  if (found.exit !== 0)
    return {
      top: null,
      branch: null,
      commit: null,
      changed: [],
      unknown: [],
      author: false,
      local_not_ours: false,
      submodules: false,
      out_of_reach: [],
    };
  const top = found.out.replace(/\n$/, "");
  const author = await git(top, ["var", "GIT_AUTHOR_IDENT"]);
  const { branch, commit } = await position(top);
  return { top, branch, commit, ...(await lookInside(top)), author: author.exit === 0 };
}

/** What may change while a work goes on: looked at around each launch, with as few programs as it takes. */
export async function lookInside(
  top: string,
): Promise<Omit<Project, "top" | "branch" | "commit" | "author">> {
  const seen = files(await said(top, "status", "--porcelain=v2", "-z", "--untracked-files=all"));
  const followed = await followedIn(top);
  const under = (path: string, folder: string) => path === folder || path.startsWith(`${folder}/`);
  return {
    ...seen,
    submodules: followed.some((one) => one.mode === "160000"),
    out_of_reach: [
      ...[...followed.map((one) => one.path), ...seen.unknown].filter(
        (path) => path.endsWith("/") || path.includes("\ufffd") || isClosed(join(top, path)),
      ),
      ...(await hiddenEdits(top, followed)),
    ],
    local_not_ours:
      [".runizer", WAVES, LOCAL, `${LOCAL}/waves`].some((folder) => isNoFolder(join(top, folder))) ||
      followed.some(
        ({ mode, path }) =>
          under(path, LOCAL) ||
          // Another project of git put at this place (a submodule).
          (mode === "160000" && under(path, ".runizer")),
      ),
  };
}

type Followed = Readonly<Record<"tag" | "mode" | "hash" | "path", string>>;
async function followedIn(top: string): Promise<Followed[]> {
  const rows = (await said(top, "ls-files", "-v", "--stage", "-z")).split("\0");
  return rows.flatMap((row) => {
    const [, tag = "", mode = "", hash = "", path = ""] =
      row.match(/^(\S) (\d+) ([0-9a-f]+) \d\t([\s\S]*)$/) ?? [];
    return path ? [{ tag, mode, hash, path }] : [];
  });
}

/** Changes that somebody asked git not to show (`--skip-worktree`, `--assume-unchanged`): nothing would say whose they are. */
async function hiddenEdits(top: string, followed: readonly Followed[]): Promise<string[]> {
  const edits: string[] = [];
  for (const { tag, hash, path } of followed) {
    const kind = /[a-zS]/.test(tag) ? kindOf(join(top, path)) : null;
    if (kind === null || kind === "link" || isClosed(join(top, path))) continue;
    if ((await said(top, "hash-object", "--", path)).trim() !== hash) edits.push(path);
  }
  return edits;
}

/** What Runizer writes there while an agent works. But for it and the page of the dashboard,
 * what is there is of nobody: a test could hide in it. */
const OURS = [WAVES, ...["waves", "restore", "try", "lock", "set-up.json"].map((name) => `${LOCAL}/${name}`)];

/** The files written after this time that the restore point does not hold (CG-85). */
export interface Unseen {
  /** Git ignores them. */
  readonly ignored: string[];
  /** Git ignored them when the point was taken, and does not any more. */
  readonly shown: string[];
}
export async function unseenSince(top: string, time: string, point: Point): Promise<Unseen> {
  const hidden = await ignoredBy(top);
  const known = new Set(await namesIn(top, point));
  const recent = (await unknownTo(top)).filter(
    (path) =>
      // The page is one file: nothing under its name is ours.
      path !== `${LOCAL}/dashboard.html` &&
      !OURS.some((one) => path === one || path.startsWith(`${one}/`)) &&
      (hidden.has(path) || !known.has(path)) &&
      changedAfter(join(top, path), time),
  );
  return {
    ignored: recent.filter((path) => hidden.has(path)),
    shown: recent.filter((path) => !hidden.has(path)),
  };
}

const unknownTo = async (top: string, ...more: string[]) =>
  (await said(top, "ls-files", "-z", "--others", ...more)).split("\0").filter((path) => path !== "");
/** The files that git ignores now: they go in no commit, whoever wrote them. */
export const ignoredBy = async (top: string): Promise<ReadonlySet<string>> =>
  new Set(await unknownTo(top, "--ignored", "--exclude-standard"));

/** What the human has not committed: files changed, and files unknown to git. */
export async function uncommitted(top: string): Promise<string[]> {
  const { changed, unknown } = files(
    await said(top, "status", "--porcelain=v2", "-z", "--untracked-files=all"),
  );
  return [...changed, ...unknown];
}

/** The journals and pages that no commit holds yet, or not as they are: of this work, and of those before it. */
export async function kept(top: string): Promise<string[]> {
  const list = await said(top, "ls-files", "-z", "--others", "--modified", "--exclude-standard", "--", WAVES);
  return list.split("\0").filter((path) => {
    const found = KEPT.exec(path);
    return found && (!found[1] || isRunName(found[1])) && kindOf(join(top, path)) === "file";
  });
}
const KEPT = new RegExp(
  `^${WAVES}/\\d{8}-[\\w-]+/(?:journal\\.jsonl|wave\\.md|(?:runs/([^/]+)/)?(?:result|needs|design|plan)\\.md)$`,
);

/** New, or not as the last commit holds it, and not ignored. */
export const isUncommitted = async (top: string, path: string): Promise<boolean> =>
  (await said(top, "ls-files", "--others", "--modified", "--exclude-standard", "--", path)) !== "";

/** Git follows this file: it is a part of the project. */
export const follows = async (top: string, path: string): Promise<boolean> =>
  (await said(top, "ls-files", "--", path)) !== "";

/** Git would leave a new file of this name out of the project. */
export const ignores = async (top: string, path: string): Promise<boolean> =>
  (await git(top, ["check-ignore", "-q", "--no-index", "--", path])).exit === 0;

/** But ours. Reads `git status --porcelain=v2 -z`: a file moved takes two places, the second one is its old name. */
export function files(status: string): Pick<Project, "changed" | "unknown"> {
  const changed: string[] = [];
  const unknown: string[] = [];
  const parts = status.split("\0");
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index] ?? "";
    const fields = part.split(" ");
    if (part.startsWith("? ")) unknown.push(part.slice(2));
    else if (part.startsWith("1 ")) changed.push(fields.slice(8).join(" "));
    else if (part.startsWith("u ")) changed.push(fields.slice(10).join(" "));
    else if (part.startsWith("2 ")) {
      changed.push(fields.slice(9).join(" "));
      index += 1;
    }
  }
  // A need filed is the human's to complete or to delete: that stops nothing (CG-09).
  const theirs = (path: string) => !isOurs(path) && !path.startsWith(`${NEEDS}/`);
  return { changed: changed.filter(theirs), unknown: unknown.filter(theirs) };
}

/** Our folder is closed to others, and hidden from git, once, without touching a file of the project (CG-05). */
export async function hideLocal(top: string): Promise<void> {
  makePrivate(join(top, LOCAL));
  const path = (await said(top, "rev-parse", "--git-path", "info/exclude")).replace(/\n$/, "");
  const file = path.startsWith("/") ? path : join(top, path);
  const line = `/${LOCAL}/`;
  const text = read(file) ?? "";
  if (text.split("\n").includes(line)) return;
  append(file, `${text === "" || text.endsWith("\n") ? "" : "\n"}${line}\n`);
}

/**
 * Whether this commit holds that file with the very bytes that are on disk. Git is not asked what changed: a
 * mark in its index, or a filter, would hide it. Not a link: what it leads to may have changed.
 */
export async function unchangedSince(top: string, commit: string): Promise<{ has(path: string): boolean }> {
  const listed = (await said(top, "--no-replace-objects", "ls-tree", "-r", "-z", commit)).split("\0");
  const held = new Map<string, string>();
  for (const one of listed) {
    const [, id, path] = /^100\d+ blob (\w+)\t([\s\S]+)$/.exec(one) ?? [];
    if (id && path) held.set(path, id);
  }
  return {
    has: (path) => {
      const id = held.get(path);
      if (!id || [null, "link"].includes(kindOf(join(top, path))) || isClosed(join(top, path))) return false;
      return blobId(join(top, path), id) === id;
    },
  };
}

/** A file as the last commit holds it, or another one, or nothing. What `git replace` puts in its place is not read. */
export async function atHead(top: string, path: string, commit = "HEAD"): Promise<string | undefined> {
  const held = await git(top, ["--no-replace-objects", "cat-file", "blob", `${commit}:${path}`]);
  return held.exit === 0 ? held.out : undefined;
}

/** The commits that touched this folder, the last one first, each with one of its files; none in a project without commit. */
async function touched(top: string, folder: string, ...which: string[]) {
  // With `-z`, a name that is not ASCII is given as it is written, not quoted.
  const log = await git(top, ["log", "-z", ...which, "--format=%x01%H", "--name-only", "--", folder]);
  const found: { commit: string; path: string }[] = [];
  let commit = "";
  for (const row of log.exit === 0 ? log.out.split("\0") : []) {
    if (row.startsWith("\u0001")) commit = row.slice(1);
    else if (row.trim()) found.push({ commit, path: row.replace(/^\n/, "") });
  }
  return found;
}

/** The files of this folder that a commit of somebody else removed, and that are not there now (KN-25). */
export async function removedByHand(top: string, folder: string): Promise<{ path: string; text: string }[]> {
  const found = new Map<string, string>();
  const removed = ["--diff-filter=D", "--no-renames", "--invert-grep", "--grep=^Runizer: "];
  for (const { commit, path } of await touched(top, folder, ...removed))
    if (!found.has(path) && !exists(join(top, path)))
      found.set(path, (await atHead(top, path, `${commit}^`)) ?? "");
  return [...found].map(([path, text]) => ({ path, text }));
}

/** Each file of this folder as the last of these commits that touched it holds it. */
async function lastHeld(top: string, folder: string, ...which: string[]): Promise<Map<string, string>> {
  const texts = new Map<string, string>();
  for (const { commit, path } of await touched(top, folder, ...which))
    if (!texts.has(path)) texts.set(path, (await atHead(top, path, commit)) ?? "");
  return texts;
}
/** By Runizer (KN-53). */
export const asWritten = (top: string, folder: string) => lastHeld(top, folder, "--grep=^Runizer: ");
/** When somebody last touched a line with these words: those of a confirmation (KN-54). A new name is a new file. */
export const asMarked = (top: string, folder: string, words: string) =>
  // Whatever the attributes of the project say: with `-diff`, git would skip the file.
  lastHeld(top, folder, "--no-renames", "--text", "--no-textconv", `-G${words}`);
