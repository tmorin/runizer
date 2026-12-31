// What a work takes from the one before it (FM-55), and what the project was where it began (CG-A9).
import { join } from "node:path";
import {
  apart,
  type Known,
  LOCAL,
  longest,
  type Memory,
  memoryOf,
  readMemory,
  SPEAKABLE,
  type State,
  type Suite,
  stateAfter,
  whyNotGreen,
} from "../domain/index.ts";
import { read, remove, removeFolder, write } from "../files/index.ts";
import type { Journal } from "../journal/index.ts";
import { stateHome } from "../process/index.ts";
import { runCommand, runTests } from "../shell/index.ts";
import { copyAt } from "../workspace/index.ts";

const memoryIn = (top: string): string => join(top, LOCAL, "tests", "main.json");
/** What the last work left, for these suites. */
export const remembered = (top: string, test: readonly Suite[]): Memory | null =>
  readMemory(read(memoryIn(top)) ?? "", test);

/** Always from the journal, and never from what is there: an agent may have written it, and what the journal cannot say
 * is not left to the next work. */
export function keepMemory(top: string, journal: Journal): void {
  const { lines } = journal.read();
  const state = stateAfter(lines);
  const memory = state && memoryOf(state, lines, (pass) => journal.raw(pass));
  if (memory) write(memoryIn(top), JSON.stringify(memory));
  else remove(memoryIn(top));
}

const copyOf = ({ created, ...state }: State): string =>
  join(stateHome(), "runizer", "copies", (state.what === "run" && state.within?.wave) || created.id);
export const dropCopy = (state: State): void => removeFolder(copyOf(state));

/** Beyond, one pass of all the suites is quicker than one test after the other. */
const MOST_ALONE = 10;
/**
 * These tests are newly red: were they so where the work began? Run in a copy of its commit, that is ready only if a test
 * green here is green there: `samples`, one of each suite. `not_ready`: why nothing can be said; `words`: what the
 * program said, that stays on the machine (FM-09).
 */
export async function lookBefore(
  top: string,
  state: State,
  known: Known,
  names: readonly string[],
  samples: readonly string[],
  mark: string,
): Promise<
  | { readonly red: string[]; readonly green: string[] }
  | { readonly not_ready: string; readonly words: string }
> {
  const { created } = state;
  const { test, prepare } = created.settings;
  const place = copyOf(state);
  const most_ms = longest(state);
  const commit = (state.what === "run" && state.within?.started) || created.repositories.main.commit;
  try {
    const failed = await copyAt(top, commit, place);
    if (failed !== null) return { not_ready: `git makes no copy of ${commit}`, words: failed };
    if (prepare) {
      const { run: command, in: folder } = prepare;
      const made = await runCommand(place, { command, in: folder, expects: { exit: 0 } }, mark, most_ms);
      if (made.showed !== "met") return { not_ready: `it does not end well: ${command}`, words: made.words };
    }
    const each = [...new Set(names)];
    const alone = each.length <= MOST_ALONE && [...each, ...samples].every((one) => SPEAKABLE.test(one));
    const red: string[] = [];
    for (const [index, suite] of test.entries()) {
      const run = (name: string | null) => runTests(place, suite, name, mark, most_ms);
      const sample = samples[index] ?? "";
      const seen = await run(alone ? sample : null);
      const shown = seen.passed.includes(sample);
      const why = shown
        ? !alone && whyNotGreen(seen)
        : `${sample || "no test"} passes in the project, and not there`;
      if (why) return { not_ready: `${suite.run}: ${why}`, words: seen.words };
      if (!alone) red.push(...seen.failed);
      else for (const name of each) red.push(...(await run(name)).failed.filter((one) => one === name));
    }
    return apart(names, red, known);
  } finally {
    removeFolder(place);
  }
}
