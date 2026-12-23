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
import { append, hashOf, read, write } from "../files/index.ts";

/** What is longer than this goes in a file of `raw/`, named by the line (FM-51). */
const LONGEST_LINE = 64 * 1024;

const keptResult = z.looseObject({ form: z.literal(1), launch: z.string(), activity: z.string() });

export interface Read {
  readonly lines: readonly Line[];
  readonly byCommands: readonly CommandLine[];
  /** Lines cut or unreadable: ignored, and named (CG-04). */
  readonly unreadable: readonly string[];
}

export class Journal {
  readonly folder: string;
  readonly #path: string;
  readonly #now: () => string;
  /** The number of the last line that this process wrote or read. */
  #last: number | undefined;

  /** `folder` is the one of the wave, `.runizer/local/waves/<id>`. */
  constructor(folder: string, now: () => string) {
    this.folder = folder;
    this.#path = join(folder, "journal.jsonl");
    this.#now = now;
  }

  /** Only the working process adds lines, one after the other. */
  add(content: LineContent): Line {
    this.#last ??= this.read().lines.at(-1)?.n ?? 0;
    const line: Line = { n: this.#last + 1, at: this.#now(), ...content };
    this.#write(line);
    this.#last = line.n;
    return line;
  }

  addByCommand(line: Omit<CommandLine, "at">): void {
    this.#write({ at: this.#now(), ...line });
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
    const text = `${JSON.stringify({ form: 1, launch, activity, ...result }, null, 1)}\n`;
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

  #resultPath(launch: string): string {
    return join(this.folder, "results", `${launch}.json`);
  }
}

export function readJournal(text: string, path: string): Read {
  const lines: Line[] = [];
  const byCommands: CommandLine[] = [];
  const unreadable: string[] = [];
  for (const [index, row] of text.split("\n").entries()) {
    if (row === "") continue;
    const value = fromJsonOrNothing(row);
    if (value === undefined) {
      unreadable.push(`line ${index + 1}: ${row.slice(0, 80)}`);
      continue;
    }
    const line = known(value, `${path}, line ${index + 1}`);
    if (byCommand(line)) {
      byCommands.push(line);
      continue;
    }
    const before = lines.at(-1)?.n ?? 0;
    if (line.n !== before + 1 && !(line.n > before && unreadable.length > 0))
      throw new Error(`${path}, line ${index + 1}: number ${line.n} after ${before}`);
    lines.push(line);
  }
  return { lines, byCommands, unreadable };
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
  new Refusal("CG-90", [{ found: `${what}: this version of Runizer cannot read this journal` }]);
