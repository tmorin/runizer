// What a project is, seen by git. Only our own line of exclusion is written here.
import { join } from "node:path";
import { append, changedAfter, isNoFolder, read } from "../files/index.ts";
import { position } from "./branch.ts";
import { git, said } from "./git.ts";

/** Where Runizer keeps what is never committed, from the top of the project. */
export const LOCAL = ".runizer/local";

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
  /** Other repositories inside, not followed, and names that are not UTF-8: no restore point holds them (CG-87). */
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
  const seen = files(await said(top, "status", "--porcelain=v2", "-z", "--untracked-files=all"));
  const followed = (await said(top, "ls-files", "--stage", "-z")).split("\0");
  return {
    top,
    ...(await position(top)),
    ...seen,
    submodules: followed.some((one) => one.startsWith("160000 ")),
    out_of_reach: [...followed.map((one) => one.slice(one.indexOf("\t") + 1)), ...seen.unknown].filter(
      (path) => path.endsWith("/") || path.includes("\ufffd"),
    ),
    author: author.exit === 0,
    local_not_ours:
      [".runizer", ".runizer/metrics", LOCAL, `${LOCAL}/waves`, `${LOCAL}/metrics`].some((folder) =>
        isNoFolder(join(top, folder)),
      ) ||
      (await said(top, "ls-files", "--", LOCAL)) !== "" ||
      // Another project of git put at this place (a submodule).
      /^160000 /m.test(await said(top, "ls-files", "--stage", "--", ".runizer")),
  };
}

/** The files that git ignores and that changed after this time: no restore point holds them (CG-85). */
export async function ignoredSince(top: string, time: string): Promise<string[]> {
  const listed = await said(top, "ls-files", "-z", "--others", "--ignored", "--exclude-standard");
  return listed
    .split("\0")
    .filter((path) => path !== "" && !path.startsWith(`${LOCAL}/`) && changedAfter(join(top, path), time));
}

/** What the human has not committed: files changed, and files unknown to git. */
export async function uncommitted(top: string): Promise<string[]> {
  const { changed, unknown } = files(
    await said(top, "status", "--porcelain=v2", "-z", "--untracked-files=all"),
  );
  return [...changed, ...unknown];
}

/** Git follows this file: it is a part of the project. */
export const follows = async (top: string, path: string): Promise<boolean> =>
  (await said(top, "ls-files", "--", path)) !== "";

/** Reads `git status --porcelain=v2 -z`: a file moved takes two places, the second one is its old name. */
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
  return { changed, unknown };
}

/** Hides our folder from git, once, without touching a file of the project (CG-05). */
export async function hideLocal(top: string): Promise<void> {
  const path = (await said(top, "rev-parse", "--git-path", "info/exclude")).replace(/\n$/, "");
  const file = path.startsWith("/") ? path : join(top, path);
  const line = `/${LOCAL}/`;
  const text = read(file) ?? "";
  if (text.split("\n").includes(line)) return;
  append(file, `${text === "" || text.endsWith("\n") ? "" : "\n"}${line}\n`);
}
