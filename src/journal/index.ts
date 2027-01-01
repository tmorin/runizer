// The journal of a wave or of a run alone: the only source of the state (CG-01).
import { basename, dirname, join } from "node:path";
import {
  fromJson,
  fromJsonOrNothing,
  JOURNAL_FORM,
  type Line,
  type LineContent,
  LOCAL,
  type Promised,
  Refusal,
  readLine,
  readPromised,
  UnknownKind,
  WAVES,
} from "../domain/index.ts";
import {
  allIn,
  append,
  hashOf,
  isNoFolder,
  kindOf,
  makePrivate,
  moveAway,
  names,
  read,
  remove,
  write,
} from "../files/index.ts";
import { withoutPlaces } from "./places.ts";

export { freeLock, keepLock, lockOf, signOfLife, takeLock, takeOver, works } from "./lock.ts";

const JOURNAL = "journal.jsonl";

/** What is longer goes in a file of `raw/`, by the care of the one who writes the line (FM-51). */
export const LONGEST_LINE = 512 * 1024;

export interface Read {
  readonly lines: readonly Line[];
  /** Lines cut or unreadable: ignored, and named (CG-04). */
  readonly unreadable: readonly string[];
}

/** The end of it says why. */
const LONGEST_WORDS = 1000;

export class Journal {
  /** `.runizer/waves/<id>`: what the project keeps. */
  readonly kept: string;
  /** `.runizer/local/waves/<id>`: what stays on this machine. */
  readonly folder: string;
  readonly #path: string;
  readonly #now: () => string;
  readonly #top: string;
  /** The number of the last line, once this process has written one. */
  #last: number | undefined;
  /** In memory only: a file of the folder could be written by an agent. */
  #verified = "";
  /** What the file holds, once this process has written: nobody else changes it (FM-53). */
  #held: string | undefined;
  /** The pages that this process wrote beside it, and as they are now: there is nothing else in this folder. */
  readonly #pages = new Map<string, { readonly made: string; readonly now: string }>();

  constructor(top: string, id: string, now: () => string) {
    this.kept = join(top, WAVES, id);
    this.folder = join(top, LOCAL, "waves", id);
    this.#path = join(this.kept, JOURNAL);
    this.#now = now;
    this.#top = top;
  }

  /** Only the working process adds lines, one after the other. */
  add(said: LineContent): Line {
    // The settings are run as they are written, and are already in the project.
    const content =
      said.kind === "created" ? { ...this.clean(said), settings: said.settings } : this.clean(said);
    this.#mustBeOurs();
    this.#last ??= this.read().lines.at(-1)?.n ?? 0;
    const held = this.#held ?? read(this.#path) ?? "";
    const line: Line = { n: this.#last + 1, at: this.#now(), ...content };
    readLine(line);
    const row = JSON.stringify(line);
    if (Buffer.byteLength(row) > LONGEST_LINE)
      throw new Error(`a line of ${line.kind} is too long for the journal`);
    // Known before it is written: cut in the middle, it is ended by the next program.
    const promised: Promised = { length: held.length, hash: hashOf(held), row };
    write(this.#promised, JSON.stringify(promised));
    append(this.#path, `\n${row}\n`);
    this.#last = line.n;
    this.#held = `${held}\n${row}\n`;
    return line;
  }

  get #promised(): string {
    return join(this.folder, "next.json");
  }

  /**
   * After a stop, before anything else: the line that was cut is ended. Anything else that is not as the last
   * program left it, a git that went back for instance, would make a false state (EN-38).
   */
  takeUp(): readonly Line[] {
    const text = read(this.#path) ?? "";
    const promised = readPromised(read(this.#promised) ?? "");
    if (!promised && text === "") return [];
    const whole = `\n${promised?.row}\n`;
    // Cut in the middle of a letter, it ends with what is no letter.
    const added = text.slice(promised?.length).replace(/\uFFFD$/, "");
    if (!promised || hashOf(text.slice(0, promised.length)) !== promised.hash || !whole.startsWith(added))
      throw new Refusal("EN-38", [
        {
          found: `${this.#path} is not as Runizer left it`,
          type_this: `Go back to its branch, or take it back from git stash if it is there, then start again. ${HOW_TO_DROP}`,
        },
      ]);
    if (added !== whole) write(this.#path, text.slice(0, promised.length) + whole);
    return this.read().lines;
  }

  /** The pages that are there become ours again: made from the journal, or as the project has put them in its commit. */
  takePagesUp(made: ReadonlyMap<string, string>, inCommit: readonly string[]): void {
    // What was being written beside them, when the last program was cut.
    for (const name of allIn(this.kept))
      if (/^\..+\.[0-9a-f]{8}$/.test(basename(name))) remove(join(this.kept, name));
    for (const [name, text] of made) {
      const now = kindOf(join(this.kept, name)) === "file" ? read(join(this.kept, name)) : undefined;
      if (now === undefined) continue;
      if (inCommit.includes(name)) this.#pages.set(name, { made: text, now });
      else this.keepPage(name, text);
    }
    this.#held = read(this.#path);
  }

  /** What the journal and the accepted results may hold (FM-09). What is judged is cleaned first: it is what is kept. */
  clean<T>(value: T): T {
    return withoutPlaces(value, this.#top);
  }

  /** Stops if somebody else wrote in it: an agent, the tests, or a git that went back (FM-53). */
  read(): Read {
    this.#mustBeOurs();
    const text = read(this.#path) ?? "";
    return readJournal(text, this.#path);
  }

  #mustBeOurs(): void {
    const wrong = this.putBack();
    if (wrong) throw new Error(`${wrong} was changed by something else than Runizer; it is as it was again`);
  }

  /** What was not as this process left it, if anything: it is again. */
  putBack(): string | null {
    const held = this.#held;
    if (held === undefined) return null;
    // Behind a link, all would be read and written elsewhere.
    const above = [dirname(dirname(this.kept)), dirname(this.kept)];
    const links = [...above, this.kept, ...this.#folders()].filter(isNoFolder);
    const moved = links.length > 0;
    const ours = [JOURNAL, ...this.#pages.keys()];
    const strange = moved
      ? []
      : allIn(this.kept).filter((name) => !ours.some((one) => one === name || one.startsWith(`${name}/`)));
    for (const link of links) remove(link);
    const whole = strange.filter((name) => !strange.some((one) => name.startsWith(`${one}/`)));
    const texts = [
      [JOURNAL, held],
      ...[...this.#pages].map(([name, { now }]) => [name, now] as const),
    ] as const;
    const other = texts.filter(([name, text]) => !this.#holds(name, text));
    for (const [name, text] of other) write(join(this.kept, name), text);
    // After the journal is as it was: whatever a copy meets, it is restored already.
    const aside = whole.length > 0 ? this.#aside(whole) : "";
    if (whole.length > 0) return `${this.kept}, where ${whole.join(", ")} was put (moved to ${aside}),`;
    if (moved) return this.#path;
    return other.length > 0 ? other.map(([name]) => join(this.kept, name)).join(", ") : null;
  }

  /** Out of the folder of the wave, to where the copies are: moved, so that nothing is lost. */
  #aside(whole: readonly string[]): string {
    // A link on the way would take them outside the project.
    const local = join(this.#top, LOCAL);
    const saved = join(this.folder, "saved");
    for (const link of [local, dirname(this.folder), this.folder, saved].filter(isNoFolder)) remove(link);
    makePrivate(local);
    const place = this.copiesOf("put-there");
    if (isNoFolder(place)) remove(place);
    for (const name of whole) moveAway(join(this.kept, name), join(place, name));
    return place;
  }

  /** Where the pages are, each after the one that holds it: `runs`, then `runs/r01`. */
  #folders(): string[] {
    const all = [...this.#pages.keys()].flatMap((name) => {
      const parents = name.split("/").slice(0, -1);
      return parents.map((_, index) => join(this.kept, ...parents.slice(0, index + 1)));
    });
    return [...new Set(all)];
  }

  #holds(name: string, text: string): boolean {
    const path = join(this.kept, name);
    return kindOf(path) === "file" && read(path) === text;
  }

  /** A page made from the journal, beside it. Made the same again, it stays as the project has put it (RN-72). */
  keepPage(name: string, text: string): void {
    if (this.#pages.get(name)?.made === text) return;
    write(join(this.kept, name), text);
    this.#pages.set(name, { made: text, now: text });
  }
  /** Just after a commit: a hook may have put the pages in the form of the project. */
  takePages(): void {
    for (const [name, { made }] of this.#pages) {
      const now = kindOf(join(this.kept, name)) === "file" ? read(join(this.kept, name)) : undefined;
      if (now !== undefined) this.#pages.set(name, { made, now });
    }
  }

  /** What a launch received and gave back. */
  rawFolder(launch: string): string {
    return join(this.folder, "raw", launch);
  }
  keepRaw(launch: string, result: unknown, file = "result.json"): void {
    write(join(this.rawFolder(launch), file), JSON.stringify(result, null, 1));
  }
  raw(launch: string, file = "result.json"): unknown {
    return fromJson(read(join(this.rawFolder(launch), file)) ?? "null");
  }

  /** What the action of this line printed, which no line says (FM-09). */
  outputOf(action: number): string {
    return join(this.rawFolder(`action-${action}`), "output.txt");
  }

  /** What the last program said, the harness, the tests or a hook: it may hold a secret, and is never in the journal (FM-09). */
  leaveWords(text: string): void {
    write(join(this.folder, "words.txt"), text.slice(-LONGEST_WORDS));
  }
  get words(): string {
    return read(join(this.folder, "words.txt")) ?? "";
  }

  /** The last commit that this work made and compared with what was verified: the only one that is pushed. */
  keepVerified(commit: string): void {
    this.#verified = commit;
  }
  get verified(): string {
    return this.#verified;
  }

  /** What became of the push: after the last commit, so not a line (CG-03). */
  leavePush(text: string): void {
    write(join(this.folder, "push.txt"), text);
  }
  get pushed(): string {
    return read(join(this.folder, "push.txt")) ?? "";
  }

  /** A new folder for copies: a stop may have left one half full. */
  copiesOf(name: string): string {
    return this.#copies(name, this.copies(name).length + 1);
  }
  /** Those of this name that hold something. */
  copies(name: string): string[] {
    const full: string[] = [];
    while (names(this.#copies(name, full.length + 1)).length > 0)
      full.push(this.#copies(name, full.length + 1));
    return full;
  }
  #copies(name: string, number: number): string {
    return join(this.folder, "saved", number === 1 ? name : `${name}-again-${number}`);
  }

  /** The message of a working process that failed: nobody sees it otherwise (EN-34). */
  leaveDefect(text: string): void {
    write(join(this.folder, "defect.txt"), text);
  }
  forgetDefect(): void {
    remove(join(this.folder, "defect.txt"));
  }
  get defect(): string | undefined {
    return read(join(this.folder, "defect.txt"));
  }
}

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
    const before = lines.at(-1)?.n ?? 0;
    if (line.n !== before + 1 && !(line.n > before && hole))
      throw new Error(`${path}, line ${index + 1}: number ${line.n} after ${before}`);
    lines.push(line);
    hole = false;
  }
  return { lines, unreadable };
}

function known(value: unknown, place: string): Line {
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

export const HOW_TO_DROP = `To drop the work: git switch <your branch>, then rm ${LOCAL}/lock`;
const otherVersion = (what: string): Refusal =>
  new Refusal("CG-90", [
    {
      found: `${what}: this version of Runizer cannot read this journal`,
      type_this: `Go on with the version that wrote it. ${HOW_TO_DROP}`,
    },
  ]);
