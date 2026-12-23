// The only place that writes files (DR-07): beside, safe on disk, then renamed, folder included.
import { createHash, randomBytes } from "node:crypto";
import {
  closeSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";

/** The text of a file, or nothing if it does not exist. */
export function read(path: string): string | undefined {
  return existsSync(path) ? readFileSync(path, "utf8") : undefined;
}

/** The names in a folder, sorted; none if it does not exist. */
export function names(folder: string): string[] {
  return existsSync(folder) ? readdirSync(folder).sort() : [];
}

/** Writes a whole file: a reader sees the old one or the new one, never a part. */
export function write(path: string, text: string): void {
  makeFolder(dirname(path));
  const beside = join(dirname(path), `.${basename(path)}.${randomBytes(4).toString("hex")}`);
  try {
    const file = openSync(beside, "wx");
    try {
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

function makeFolder(folder: string): void {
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

export const hashOf = (text: string): string => createHash("sha256").update(text).digest("hex");
