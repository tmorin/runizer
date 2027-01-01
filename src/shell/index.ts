// The commands of the project: its tests, seen by their names (CG-A0).
import { join } from "node:path";
import {
  type Command,
  type PlanAction,
  type Showed,
  type Suite,
  type TestsSeen,
  together,
  wasStopped,
} from "../domain/index.ts";
import { exists, isFolder, isWithin, matching, read, remove, write } from "../files/index.ts";
import { type Ended, HOME, run, runApart } from "../process/index.ts";
import { readReport } from "./report.ts";

/** What is looked at in an output is at its end. */
const MOST_BYTES = 10_000_000;

/** All the tests of a suite, or the one that has this name. */
export const runTests = (
  top: string,
  suite: Suite,
  name: string | null,
  mark: string,
  most_ms: number,
): Promise<TestsSeen> =>
  runSuite(top, suite, name === null ? suite.run : withName(suite.one, name), mark, most_ms);

/** One of the commands of a suite. `mark`: on all that it starts; after `most_ms`, all of it is killed (CG-AG). */
export async function runSuite(
  top: string,
  suite: Suite,
  command: string,
  mark: string,
  most_ms: number,
): Promise<TestsSeen> {
  // A report left by another pass would speak for this one.
  const before = removeResults(top, suite);
  if (before) return before;
  const ended = await run("sh", ["-c", command], {
    ...{ folder: join(top, suite.in), mark, most_ms, most_bytes: MOST_BYTES },
  });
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

/**
 * One command of a check or of a fact, as its reader read it (CG-1A): by the shell, in its folder of the project,
 * killed like a test that never ends. `cannot`: not found, stopped, or no answer; but `unmet` if what it names is not there
 * yet (RN-11).
 */
export async function runCommand(
  top: string,
  { command, in: folder, expects }: Pick<Command, "command" | "in" | "expects">,
  mark: string,
  most_ms: number,
): Promise<{ showed: Showed; exit: number | null; words: string }> {
  const at = join(top, folder);
  const wrong = notInside(top, folder);
  if (wrong)
    return {
      showed: isWithin(top, join(at, "x")) && !exists(at) ? "unmet" : "cannot",
      exit: null,
      words: wrong,
    };
  const ended = await run("sh", ["-c", command], { folder: at, mark, most_ms, most_bytes: MOST_BYTES });
  const said = { exit: ended.exit, words: lastWords(ended) };
  if (ended.stopped) return { ...said, showed: "cannot", words: wasStopped(command, most_ms) };
  if (ended.exit === null || (ended.exit >= 126 && ended.exit !== expects.exit))
    return { ...said, showed: filesIn(command).every((one) => exists(join(at, one))) ? "cannot" : "unmet" };
  const held = flat(`${ended.out}\n${ended.err}`).includes(flat(expects.output ?? ""));
  return { ...said, showed: ended.exit === expects.exit && held ? "met" : "unmet" };
}
/** Its own folder too: a link may lead out of the project. */
const notInside = (top: string, folder: string): string | null =>
  isFolder(join(top, folder)) && isWithin(top, join(top, folder, "x"))
    ? null
    : `${folder} is not a folder of the project`;

/** What cannot be undone, as the human read it and nothing else (CG-65). `output`: the file that receives what it prints. */
export function runAction(
  top: string,
  { command, in: folder }: PlanAction,
  mark: string,
  output: string,
): Promise<number | null> {
  const wrong = notInside(top, folder);
  write(output, wrong ?? "");
  return wrong
    ? Promise.resolve(null)
    : runApart("sh", ["-c", command], { folder: join(top, folder), mark, output });
}
/** The words of a command that name a file of the project, by a folder or by an ending. */
const filesIn = (command: string): string[] =>
  command
    .split(/[\s"'`=;|&()<>]+/)
    .filter((one) => /^(?!-)[\w.@+-][\w.@+/-]*$/.test(one) && /\/|\.[a-z]\w*$/i.test(one));
const flat = (text: string) => text.replace(/\s+/g, " ").trim();

const TELL_MOST = { most_ms: 10_000, most_bytes: MOST_BYTES };
/** Gives the message to the command of the human, on its standard input (CG-6B, CG-6C). Throws why it failed. In their
 * home folder: a relative name in it is never a file of the project. */
export async function runTell(command: string, message: string, mark: string): Promise<void> {
  const how = { folder: HOME, input: `${message}\n`, mark, despite_pause: true, ...TELL_MOST };
  const ended = await run("sh", ["-c", command], how);
  if (ended.stopped) throw new Error("stopped after 10 seconds");
  if (ended.exit !== 0) throw new Error(`exit ${ended.exit}: ${lastWords(ended)}`);
}

/** `{test}` receives the name, quoted for the shell (FM-12). The settings have it out of any quote. */
export const withName = (command: string, name: string): string =>
  command.replaceAll("{test}", () => quoted(name));
/** `{files}` receives the paths, from the folder where the command is run: a hyphen in front would make one an option. */
export const withFiles = (command: string, files: readonly string[]): string =>
  command.replaceAll("{files}", () =>
    files.map((path) => quoted(path.startsWith("-") ? `./${path}` : path)).join(" "),
  );
const quoted = (word: string): string => `'${word.replaceAll("'", `'\\''`)}'`;

/** Enough to see what happened; the whole output is the business of the runner. */
const lastWords = ({ out, err }: Ended): string => `${out}\n${err}`.trim().slice(-300);
