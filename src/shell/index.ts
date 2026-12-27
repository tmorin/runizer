// The commands of the project: its tests, seen by their names (CG-A0).
import { join } from "node:path";
import { type Suite, type TestsSeen, together } from "../domain/index.ts";
import { isFolder, matching, read, remove } from "../files/index.ts";
import { type Ended, run } from "../process/index.ts";
import { readReport } from "./report.ts";

/** All the tests of a suite, or the one that has this name. `mark`: on all that they start. */
export async function runTests(
  top: string,
  suite: Suite,
  name: string | null,
  mark: string,
): Promise<TestsSeen> {
  const command = name === null ? suite.run : withName(suite.one, name);
  // A report left by another pass would speak for this one.
  const before = removeResults(top, suite);
  if (before) return before;
  const ended = await run("sh", ["-c", command], { folder: join(top, suite.in), mark });
  const texts = resultsOf(top, suite)
    .filter((path) => !isFolder(path))
    .flatMap((path) => read(path) ?? []);
  const after = removeResults(top, suite);
  if (after) return after;
  return {
    exit: ended.exit,
    ...together(texts.map(readReport)),
    reported: texts.length > 0,
    words: lastWords(ended),
  };
}

const resultsOf = (top: string, suite: Suite): string[] => matching(join(top, suite.in), suite.report);
/** Removes the result files, or says why the tests cannot be run: a folder is in the place of one of them. */
export function removeResults(top: string, suite: Suite): TestsSeen | null {
  const files = resultsOf(top, suite);
  if (files.some(isFolder))
    return { exit: null, passed: [], failed: [], reported: false, words: `${suite.report} is a folder` };
  files.forEach(remove);
  return null;
}

/** `{test}` receives the name, quoted for the shell (FM-12). The settings have it out of any quote. */
export function withName(command: string, name: string): string {
  const quoted = `'${name.replaceAll("'", `'\\''`)}'`;
  return command.replaceAll("{test}", () => quoted);
}

/** Enough to see what happened; the whole output is the business of the runner. */
const lastWords = ({ out, err }: Ended): string => `${out}\n${err}`.trim().slice(-300);
