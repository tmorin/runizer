// The tests that a change can break, when they are run one by one (CG-A5, CG-A6).
import { SPEAKABLE, type TestsSeen } from "./tests.ts";

/** A file of the change, as the code found it and as it left it; nothing where it is not. */
export interface Texts {
  readonly old: string;
  readonly now: string;
}
export interface Sources {
  /** Those of the checks of the run, that are always run. */
  readonly checks: readonly string[];
  /** Red in a pass, the last complete one or since. */
  readonly failed: readonly string[];
  /** Of the plan, or of the author of a light work. */
  readonly planned: readonly string[];
  readonly changed: readonly Texts[];
  /** The names and the durations that the last complete pass gave. */
  readonly names: readonly string[];
  readonly slowest: NonNullable<TestsSeen["slowest"]>;
}

/** Those that failed, those just written, then from the fastest to the slowest; one without a duration is the last. */
export function touchedTests({ checks, failed, planned, changed, names, slowest }: Sources) {
  const lasts = new Map(slowest.map((one) => [one.name, one.duration_ms]));
  const lines = changed.map(({ old, now }) => `${others(old, now)}\n${others(now, old)}`).join("\n");
  const files = changed.map(({ old, now }) => `${old}\n${now}`).join("\n");
  const written = names.filter((one) => holds(lines, one));
  const rest = [...planned, ...names.filter((one) => holds(files, one))].toSorted(
    (one, other) => (lasts.get(one) ?? UNKNOWN) - (lasts.get(other) ?? UNKNOWN),
  );
  return [...new Set([...failed, ...checks, ...written, ...rest])].map((name) => ({
    name,
    lasts_ms: lasts.get(name) ?? 0,
    // By this name, no command could look for it.
    speakable: SPEAKABLE.test(name),
    always: checks.includes(name),
  }));
}
const UNKNOWN = Number.MAX_SAFE_INTEGER;

/** The lines of the first text that the second one does not have. */
function others(text: string, other: string): string {
  const there = new Set(other.split("\n"));
  return text
    .split("\n")
    .filter((line) => !there.has(line))
    .join("\n");
}

/** A report writes the names of the groups before that of the test, and its values after it. */
const titleOf = (name: string): string => name.replace(/^.* [>›] /, "").replace(/(?<=\S)\s*\[.*\]$/, "");
const LETTER = /[\p{L}\p{N}_]/u;
/** As words of their own: `add` is not in `address`. */
function holds(text: string, name: string): boolean {
  const title = titleOf(name);
  for (let at = text.indexOf(title); at >= 0; at = text.indexOf(title, at + 1))
    if (!LETTER.test(text[at - 1] ?? " ") || !LETTER.test(title[0] ?? " "))
      if (!LETTER.test(text[at + title.length] ?? " ") || !LETTER.test(title.at(-1) ?? " ")) return true;
  return false;
}
