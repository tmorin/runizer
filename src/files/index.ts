// The only place that writes files (DR-07): beside, safe on disk, then renamed, folder included.
import { createHash, randomBytes } from "node:crypto";
import {
  accessSync,
  chmodSync,
  closeSync,
  constants,
  copyFileSync,
  cpSync,
  existsSync,
  fchmodSync,
  fsyncSync,
  linkSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  readSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";

/** The text of a file, or nothing if it does not exist. */
export function read(path: string): string | undefined {
  return existsSync(path) ? readFileSync(path, "utf8") : undefined;
}

export const hashOf = (text: string): string => createHash("sha256").update(text).digest("hex");

/** Larger, a file is not a text that somebody quotes. */
const LONGEST_TEXT = 2_000_000;
/** The id that git gives these very bytes, in a repository whose ids are as long as `like`. */
export function blobId(path: string, like: string): string {
  const bytes = readFileSync(path);
  const made = createHash(like.length === 40 ? "sha1" : "sha256").update(`blob ${bytes.length}\0`);
  return made.update(bytes).digest("hex");
}

/** The text of a file of this folder, links included, or nothing: never what is outside, nor in the folders `but`. */
export function readInside(top: string, path: string, but: readonly string[]): string | undefined {
  const whole = join(top, path);
  if (!existsSync(whole)) return undefined;
  const real = realpathSync(whole);
  const inside = realpathSync(top) + sep;
  if (!real.startsWith(inside) || but.some((one) => real.startsWith(join(inside, one) + sep)))
    return undefined;
  const { size } = statSync(real);
  return statSync(real).isFile() && size <= LONGEST_TEXT && isReadable(real)
    ? readFileSync(real, "utf8")
    : undefined;
}

/** Whether this text, read from there, would be written back with the same bytes: a file that is not UTF-8 would not. */
export const isWhole = (path: string, text: string): boolean => readFileSync(path).equals(Buffer.from(text));

/** Where this path of a folder is once the links are followed, from that folder, even outside; nothing if it leads nowhere. */
export function realFrom(top: string, path: string): string | undefined {
  const whole = join(top, path);
  return existsSync(whole) ? relative(realpathSync(top), realpathSync(whole)) : undefined;
}

/** Nothing if it does not exist, or if one of its parents is a file. */
function lookAt(path: string) {
  if (!existsSync(dirname(path)) || !statSync(dirname(path)).isDirectory()) return undefined;
  return lstatSync(path, { throwIfNoEntry: false });
}
export const isFolder = (path: string): boolean => lookAt(path)?.isDirectory() ?? false;
export const isLink = (path: string): boolean => lookAt(path)?.isSymbolicLink() ?? false;

/** Something is there, and it is not a folder of its own. */
export function isNoFolder(path: string): boolean {
  if (existsSync(path) && !lstatSync(path).isDirectory()) return true;
  return isLink(path);
}

/** Or one of the files of a folder. By the date that the system keeps: the date of the content could be written by anybody. */
export const changedAfter = (path: string, time: string): boolean =>
  isFolder(path)
    ? readdirSync(path, { encoding: "utf8", recursive: true }).some((name) => written(join(path, name), time))
    : written(path, time);
const written = (path: string, time: string): boolean => (lookAt(path)?.ctime.toISOString() ?? "") > time;

/** When it was written last, by the date that a program may set. */
export const lastWritten = (path: string): string => lookAt(path)?.mtime.toISOString() ?? "";

/** Links included, whoever may read it. */
export const isFile = (path: string): boolean => existsSync(path) && statSync(path).isFile();
export const sizeOf = (path: string): number => statSync(path).size;

export const exists = (path: string): boolean => lookAt(path) !== undefined;

/** The names in a folder, sorted; none if it does not exist. */
export function names(folder: string): string[] {
  return existsSync(folder) ? readdirSync(folder).sort() : [];
}

/** Its folder is in this one, once the links are followed: the last part that exists, and that is without a `*`. */
export function isWithin(top: string, path: string): boolean {
  const folder = dirname(path);
  if (folder.includes("*") || !existsSync(folder)) return isWithin(top, folder);
  return `${realpathSync(folder)}${sep}`.startsWith(realpathSync(top) + sep);
}

/** The files, or folders, that this path names from a folder. `*` is any part of one name, never of a link. */
export const matching = (folder: string, path: string): string[] =>
  path.split("/").reduce<string[]>(
    (places, step) => {
      const like = new RegExp(`^${step.split("*").map(asText).join(".*")}$`, "s");
      const found = places.flatMap((place) => {
        if (!step.includes("*")) return [join(place, step)].filter((one) => existsSync(one));
        const all = isFolder(place) ? names(place) : [];
        return all.filter((name) => like.test(name)).map((name) => join(place, name));
      });
      return path.includes("*") ? found.filter((one) => !isLink(one)) : found;
    },
    [folder],
  );
const asText = (text: string): string => text.replace(/[\\^$.+?()[\]{}|]/g, "\\$&");

/** All that is under a folder, by its path from there, but what is named in `passed`. No link is followed: a
 * recursive `readdir` of Node follows them, and may never end. */
export const allIn = (folder: string, passed: readonly string[] = []): string[] =>
  existsSync(folder)
    ? readdirSync(folder, { withFileTypes: true })
        .filter((one) => !passed.includes(one.name))
        .flatMap((one) => [
          one.name,
          ...(one.isDirectory()
            ? allIn(join(folder, one.name), passed).map((name) => join(one.name, name))
            : []),
        ])
    : [];

/** Writes a whole file, with the rights of the one that was there: a reader sees the old one or the new one, never a part. */
export function write(path: string, text: string): void {
  makeFolder(dirname(path));
  const beside = join(dirname(path), `.${basename(path)}.${randomBytes(4).toString("hex")}`);
  try {
    const file = openSync(beside, "wx");
    try {
      // Before its text: a private file is never open to others, even for a moment.
      if (kindOf(path) === "file" || kindOf(path) === "program") fchmodSync(file, rightsOf(path));
      writeFileSync(file, text);
      fsyncSync(file);
    } finally {
      closeSync(file);
    }
    renameSync(beside, path);
  } catch (error) {
    rmSync(beside, { force: true });
    throw error;
  }
  keepFolder(dirname(path));
}

/** Writes a new file, or says that it is there already: of two at the same moment, one only makes it. */
export function create(path: string, text: string): boolean {
  const beside = `${path}.${randomBytes(4).toString("hex")}`;
  write(beside, text);
  try {
    // Whole as soon as it is there, and never over another one.
    linkSync(beside, path);
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST") return false;
    throw error;
  } finally {
    remove(beside);
  }
}

/** Adds at the end of a file in one single write, safe on disk when it returns (CG-04). */
export function append(path: string, text: string): void {
  const isNew = !existsSync(path);
  if (isNew) makeFolder(dirname(path));
  const bytes = Buffer.from(text, "utf8");
  const file = openSync(path, "a");
  try {
    const written = writeSync(file, bytes);
    if (written !== bytes.length) throw new Error(`${path}: ${written} bytes written out of ${bytes.length}`);
    fsyncSync(file);
  } finally {
    closeSync(file);
  }
  if (isNew) keepFolder(dirname(path));
}

/** Its last bytes only: a program may have written more than a text can hold. */
export function readEnd(path: string, most_bytes: number): string | undefined {
  if (!isFile(path)) return undefined;
  const bytes = Buffer.alloc(Math.min(most_bytes, sizeOf(path)));
  const file = openSync(path, "r");
  try {
    readSync(file, bytes, 0, bytes.length, sizeOf(path) - bytes.length);
  } finally {
    closeSync(file);
  }
  return bytes.toString("utf8");
}

/** Nothing if it does not exist. */
export const remove = (path: string): void => rmSync(path, { force: true });

/** A folder of ours, and all that it holds. */
export const removeFolder = (path: string): void => rmSync(path, { recursive: true, force: true });

/** What a path is: nothing for a folder, or if it does not exist. */
export type Kind = "file" | "program" | "link";
export function kindOf(path: string): Kind | null {
  const seen = lookAt(path);
  if (seen?.isSymbolicLink()) return "link";
  if (!seen?.isFile()) return null;
  return seen.mode & 0o100 ? "program" : "file";
}
export const readLink = (path: string): string => readlinkSync(path, "utf8");

/** Copies one file, or one link as a link. */
export function copy(from: string, to: string): void {
  makeFolder(dirname(to));
  remove(to);
  if (kindOf(from) === "link") symlinkSync(readLink(from), to);
  else copyFileSync(from, to);
}

/** At once for those who look, even if it is cut in the middle. */
export function removeWhole(folder: string): void {
  const away = `${folder}.over`;
  removeFolder(away);
  if (isFolder(folder)) renameSync(folder, away);
  removeFolder(away);
}

/** As it is, whatever it is, a pipe too: nothing is read, and nothing deleted. */
export function moveAway(from: string, to: string): void {
  makeFolder(dirname(to));
  renameSync(from, to);
}

/** What a folder still holds joins the copies; the place is free. */
export function moveAside(folder: string, to: string): void {
  makeFolder(dirname(to));
  cpSync(folder, to, { recursive: true, verbatimSymlinks: true });
  removeFolder(folder);
}

/** Who may read, write and run a file. */
export const rightsOf = (path: string): number => (lookAt(path)?.mode ?? 0) & 0o7777;
export const USUAL: Record<Kind, number> = { file: 0o644, program: 0o755, link: 0o777 };

export function isReadable(path: string): boolean {
  try {
    accessSync(path, constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

/** Nobody else on the machine may look in: it holds copies of private files. */
export function makePrivate(folder: string): void {
  makeFolder(folder);
  chmodSync(folder, 0o700);
}

/** Writes a file as it was: its bytes, its rights, and whether it is a link. */
export function writeAs(kind: Kind, path: string, bytes: Buffer, rights: number = USUAL[kind]): void {
  makeFolder(dirname(path));
  remove(path);
  if (kind === "link") {
    symlinkSync(bytes, path);
    return;
  }
  // Never open to others, even for a moment.
  writeFileSync(path, bytes, { mode: 0o600 });
  chmodSync(path, rights);
}

export function makeFolder(folder: string): void {
  const first = mkdirSync(folder, { recursive: true });
  if (first === undefined) return;
  for (let made = folder; made !== dirname(first); made = dirname(made)) keepFolder(dirname(made));
}

/** The name of a new file is itself safe on disk only once its folder is. */
function keepFolder(folder: string): void {
  const opened = openSync(folder, "r");
  try {
    fsyncSync(opened);
  } finally {
    closeSync(opened);
  }
}

/**
 * What these files and folders hold, by the path of each file, that of no link: one put aside a folder cannot hide
 * its name. `but` is left out. A link says where it goes, and is
 * followed inside `top` only: outside, others may write at any time. What cannot be read is said so.
 */
export function imprint(top: string, paths: readonly string[], but: readonly string[]): Map<string, string> {
  const held = new Map<string, string>();
  const inside = realpathSync(top) + sep;
  /** Links can cross: each folder is walked once. */
  const walked = new Set<string>();
  const add = (path: string): void => {
    const whole = join(top, path);
    if (but.includes(path) || !lookAt(whole)) return;
    const link = kindOf(whole) === "link" ? `link to ${readLink(whole)}` : "";
    if (link) held.set(path, link);
    if (link && !existsSync(whole)) return;
    const real = realpathSync(whole);
    if (!real.startsWith(inside) || walked.has(real)) return;
    const seen = statSync(real);
    try {
      if (seen.isDirectory()) {
        walked.add(real);
        for (const name of names(real)) add(join(relative(inside, real), name));
      } else if (seen.isFile())
        held.set(
          path,
          `${link} ${kindOf(real)} ${createHash("sha256").update(readFileSync(real)).digest("hex")}`,
        );
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "EACCES")) throw error;
      held.set(path, `${link} unreadable`);
    }
  };
  for (const path of paths) add(path);
  return held;
}
