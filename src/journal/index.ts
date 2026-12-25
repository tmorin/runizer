// The journal of a wave or of a run alone: the only source of the state (CG-01).
import { join } from "node:path";
import { z } from "zod";
import {
  type Activity,
  byCommand,
  type CommandLine,
  fromJson,
  fromJsonOrNothing,
  JOURNAL_FORM,
  type Line,
  type LineContent,
  Refusal,
  readLine,
  UnknownKind,
} from "../domain/index.ts";
import { append, hashOf, names, read, write } from "../files/index.ts";
import { withoutPlaces } from "./places.ts";

/** What is longer goes in a file of `raw/`, by the care of the one who writes the line (FM-51). */
const LONGEST_LINE = 64 * 1024;

const keptResult = z.looseObject({ form: z.literal(1), launch: z.string(), activity: z.string() });

export interface Read {
  readonly lines: readonly Line[];
  /** Lines cut or unreadable: ignored, and named (CG-04). */
  readonly unreadable: readonly string[];
}

export class Journal {
  readonly folder: string;
  readonly #path: string;
  readonly #now: () => string;
  readonly #top: string;
  /** The number of the last line, once this process has written one. */
  #last: number | undefined;

  /** `folder` is the one of the wave, `.runizer/local/waves/<id>`. */
  constructor(folder: string, now: () => string) {
    this.folder = folder;
    this.#path = join(folder, "journal.jsonl");
    this.#now = now;
    this.#top = folder.slice(0, Math.max(0, folder.lastIndexOf("/.runizer/"))) || folder;
  }

  /** Only the working process adds lines, one after the other. */
  add(said: LineContent): Line {
    // The settings are run as they are written, and are already in the project.
    const content =
      said.kind === "created" ? { ...this.clean(said), settings: said.settings } : this.clean(said);
    this.#last ??= this.read().lines.at(-1)?.n ?? 0;
    const line: Line = { n: this.#last + 1, at: this.#now(), ...content };
    this.#write(line);
    this.#last = line.n;
    return line;
  }

  addByCommand(line: Omit<CommandLine, "at">): void {
    this.#write({ at: this.#now(), ...line });
  }

  /** What the journal and the accepted results may hold (FM-09). What is judged is cleaned first: it is what is kept. */
  clean<T>(value: T): T {
    return withoutPlaces(value, this.#top);
  }

  #write(line: Line | CommandLine): void {
    readLine(line);
    const text = JSON.stringify(line);
    if (Buffer.byteLength(text) > LONGEST_LINE)
      throw new Error(`a line of ${line.kind} is too long for the journal`);
    append(this.#path, `\n${text}\n`);
  }

  read(): Read {
    return readJournal(read(this.#path) ?? "", this.#path);
  }

  /** An accepted result is kept as it is, and never changes (FM-42). Returns its hash, for the line `accepted`. */
  keepResult(launch: string, activity: Activity, result: object): string {
    const text = `${JSON.stringify({ ...result, form: 1, launch, activity }, null, 1)}\n`;
    const before = read(this.#resultPath(launch));
    if (before !== undefined && before !== text)
      throw new Error(`the result of ${launch} was already accepted`);
    write(this.#resultPath(launch), text);
    return hashOf(text);
  }

  /** The result that a line `accepted` names, if nobody edited it (FM-53). */
  result(launch: string, sha256: string): object {
    const path = this.#resultPath(launch);
    const text = read(path);
    if (text === undefined) throw new Error(`${path} is missing`);
    if (hashOf(text) !== sha256) throw new Error(`${path} was changed after it was accepted`);
    const { form: _form, launch: _launch, activity: _activity, ...result } = keptResult.parse(fromJson(text));
    return result;
  }

  /** What a launch received and gave back, as it came. */
  rawFolder(launch: string): string {
    return join(this.folder, "raw", launch);
  }
  keepRaw(launch: string, result: unknown, file = "result.json"): void {
    write(join(this.rawFolder(launch), file), JSON.stringify(result, null, 1));
  }
  raw(launch: string, file = "result.json"): unknown {
    return fromJson(read(join(this.rawFolder(launch), file)) ?? "null");
  }

  /** The message of a working process that failed: nobody sees it otherwise (EN-34). */
  leaveDefect(text: string): void {
    write(join(this.folder, "defect.txt"), text);
  }
  get defect(): string | undefined {
    return read(join(this.folder, "defect.txt"));
  }

  #resultPath(launch: string): string {
    return join(this.folder, "results", `${launch}.json`);
  }
}

/** The journals kept in this folder, the oldest first. */
export const journalsIn = (folder: string, now: () => string): Journal[] =>
  names(folder).map((id) => new Journal(join(folder, id), now));

export function readJournal(text: string, path: string): Read {
  const lines: Line[] = [];
  const unreadable: string[] = [];
  /** The line before this one could not be read: a number may be missing. */
  let hole = false;
  for (const [index, row] of text.split("\n").entries()) {
    if (row === "") continue;
    const value = fromJsonOrNothing(row);
    if (value === undefined) {
      unreadable.push(`line ${index + 1}: ${row.slice(0, 80)}`);
      hole = true;
      continue;
    }
    const line = known(value, `${path}, line ${index + 1}`);
    if (byCommand(line)) continue;
    const before = lines.at(-1)?.n ?? 0;
    if (line.n !== before + 1 && !(line.n > before && hole))
      throw new Error(`${path}, line ${index + 1}: number ${line.n} after ${before}`);
    lines.push(line);
    hole = false;
  }
  return { lines, unreadable };
}

function known(value: unknown, place: string): Line | CommandLine {
  refuseOtherForm(value, place);
  try {
    return readLine(value);
  } catch (error) {
    if (error instanceof UnknownKind) throw otherVersion(`${place}: kind of line \`${error.message}\``);
    throw new Error(`${place}: ${error instanceof Error ? error.message : error}`);
  }
}

function refuseOtherForm(value: unknown, place: string): void {
  if (typeof value !== "object" || value === null || !("kind" in value) || value.kind !== "created") return;
  const form = "form" in value ? value.form : 1;
  if (form !== JOURNAL_FORM)
    throw otherVersion(
      `${place}: form ${form}, written by Runizer ${"runizer" in value ? value.runizer : "unknown"}`,
    );
}

const otherVersion = (what: string): Refusal =>
  new Refusal("CG-90", [
    {
      found: `${what}: this version of Runizer cannot read this journal`,
      type_this: `Go on with the version that wrote it, or drop the work: git switch <your branch>, then rm ${what.split(", line ")[0]}`,
    },
  ]);
