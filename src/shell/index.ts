// The commands of the project: its tests, seen by their names (CG-A0).
import { join } from "node:path";
import type { SettingsRead, TestsSeen } from "../domain/index.ts";
import { isFolder, read, remove } from "../files/index.ts";
import { type Ended, run } from "../process/index.ts";
import { readReport } from "./report.ts";

type TestSettings = SettingsRead["test"];

/** All the tests, or the one that has this name. `mark`: on all that they start. */
export async function runTests(
  top: string,
  test: TestSettings,
  name: string | null,
  mark: string,
): Promise<TestsSeen> {
  const folder = join(top, test.in);
  const report = join(folder, test.report);
  const command = name === null ? test.run : withName(test.one, name);
  const barred = { exit: null, passed: [], failed: [], reported: false, words: `${test.report} is a folder` };
  if (isFolder(report)) return barred;
  // A report left by another pass would speak for this one.
  remove(report);
  const ended = await run("sh", ["-c", command], { folder, mark });
  if (isFolder(report)) return barred;
  const text = read(report);
  remove(report);
  const seen = text === undefined ? { passed: [], failed: [] } : readReport(text);
  return { exit: ended.exit, ...seen, reported: text !== undefined, words: lastWords(ended) };
}

/** `{test}` receives the name, quoted for the shell (FM-12). The settings have it out of any quote. */
export function withName(command: string, name: string): string {
  const quoted = `'${name.replaceAll("'", `'\\''`)}'`;
  return command.replaceAll("{test}", () => quoted);
}

/** Enough to see what happened; the whole output is the business of the runner. */
const lastWords = ({ out, err }: Ended): string => `${out}\n${err}`.trim().slice(-300);
