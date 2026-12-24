// What a pass of the tests says (CG-A0): a test is seen only if its name is among those that passed.
import type { Named, See } from "../statements.ts";

export interface TestsSeen {
  /** `null`: stopped, or never started. */
  readonly exit: number | null;
  readonly passed: readonly string[];
  readonly failed: readonly string[];
  /** The report was written. */
  readonly reported: boolean;
  /** The end of the output, for the human. */
  readonly words: string;
}

/** `see.test` is "<file> › <name>": the runner knows the name (spec-06, section 8). */
export function nameOf(test: string): string {
  const [first = "", ...rest] = test.split(" › ");
  return rest.length === 0 ? first : rest.join(" › ");
}

/** Why all the tests cannot be the departure of a run, or nothing. */
export function whyNotGreen({ exit, passed, failed, reported, words }: TestsSeen): string | null {
  if (exit === null || exit === 126 || exit === 127) return `the test command cannot run: ${words}`;
  if (!reported) return `the test command wrote no report: ${words}`;
  if (failed.length > 0) return `tests are red: ${failed.slice(0, 5).join(", ")}`;
  if (exit !== 0) return `the test command ends with ${exit}, and no test failed: ${words}`;
  return passed.length === 0 ? "the report names no test" : null;
}

/** Why one named test could not be looked for, or nothing. That it is absent, or fails, is an answer. */
export function whyNotSeen({ exit, words }: TestsSeen): string | null {
  return exit === null || exit === 126 || exit === 127
    ? `the command for one test cannot run: ${words}`
    : null;
}

/**
 * A name that may be given to a command: an agent wrote it. Quotes protect it from the shell, but not from
 * what the shell starts, which may read it a second time; and a hyphen in front would make it an option.
 */
export const SPEAKABLE = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} _.,:/+=@%›-]*$/u;

/** The tests named by a criterion or a check that no command may be given. */
export const namesRefused = (all: readonly (Named & { readonly see: See })[]): string[] =>
  all
    .filter(({ see }) => "test" in see && !SPEAKABLE.test(nameOf(see.test)))
    .map(
      ({ id }) =>
        `${id}: see.test: a name starts with a letter or a figure, and holds only letters, figures, spaces and _ . , : / + = @ % -`,
    );

/** One known test, by which the way to run one test is tried: a name of plain words, if there is one. */
export const sampleOf = (passed: readonly string[]): string =>
  passed.find((name) => /^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u.test(name)) ??
  passed.find((name) => SPEAKABLE.test(name)) ??
  "";
