// The commands of the project: its tests, seen by their names (CG-A0).
import { join } from "node:path";
import { type Suite, type TestsSeen, together, wasStopped } from "../domain/index.ts";
import { isFolder, isWithin, matching, read, remove } from "../files/index.ts";
import { type Ended, HOME, run } from "../process/index.ts";
import { readReport } from "./report.ts";

/** All the tests of a suite, or the one that has this name. `mark`: on all that they start; after `most_ms`, all of it is
 * killed (CG-AG). */
export async function runTests(
  top: string,
  suite: Suite,
  name: string | null,
  mark: string,
  most_ms: number,
): Promise<TestsSeen> {
  const command = name === null ? suite.run : withName(suite.one, name);
  // A report left by another pass would speak for this one.
  const before = removeResults(top, suite);
  if (before) return before;
  const ended = await run("sh", ["-c", command], { folder: join(top, suite.in), mark, most_ms });
  const texts = resultsOf(top, suite)
    .filter((path) => !isFolder(path) && isWithin(top, path))
    .flatMap((path) => read(path) ?? []);
  const after = removeResults(top, suite);
  if (after) return after;
  return {
    exit: ended.exit,
    // What was written before it was stopped proves nothing.
    ...together(ended.stopped ? [] : texts.map(readReport)),
    reported: texts.length > 0,
    ...(ended.stopped ? { stopped: wasStopped(command, most_ms) } : {}),
    words: lastWords(ended),
  };
}

const resultsOf = (top: string, suite: Suite): string[] => matching(join(top, suite.in), suite.report);
/** Removes the result files, or says why the tests cannot be run: nothing else is removed, nor outside the project. */
export function removeResults(top: string, suite: Suite): TestsSeen | null {
  const files = resultsOf(top, suite);
  const barred = (why: string): TestsSeen => ({
    ...{ exit: null, passed: [], failed: [], reported: false, words: `${suite.report} ${why}` },
  });
  if (files.some(isFolder)) return barred("is a folder");
  // Before the command writes there, too.
  if ([join(top, suite.in, suite.report), ...files].some((path) => !isWithin(top, path)))
    return barred("leads out of the project");
  files.forEach(remove);
  return null;
}

const TELL_MOST_MS = 10_000;
/** Gives the message to the command of the human, on its standard input (CG-6B, CG-6C). Throws why it failed. In their
 * home folder: a relative name in it is never a file of the project. */
export async function runTell(command: string, message: string, mark: string): Promise<void> {
  const how = { folder: HOME, input: `${message}\n`, mark, most_ms: TELL_MOST_MS, despite_pause: true };
  const ended = await run("sh", ["-c", command], how);
  if (ended.stopped) throw new Error("stopped after 10 seconds");
  if (ended.exit !== 0) throw new Error(`exit ${ended.exit}: ${lastWords(ended)}`);
}

/** `{test}` receives the name, quoted for the shell (FM-12). The settings have it out of any quote. */
export function withName(command: string, name: string): string {
  const quoted = `'${name.replaceAll("'", `'\\''`)}'`;
  return command.replaceAll("{test}", () => quoted);
}

/** Enough to see what happened; the whole output is the business of the runner. */
const lastWords = ({ out, err }: Ended): string => `${out}\n${err}`.trim().slice(-300);
