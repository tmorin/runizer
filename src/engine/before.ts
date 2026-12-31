// What a work takes from the one before it (FM-55), and what the project was before this one (CG-A9).
import { join } from "node:path";
import {
  apart,
  isStartUnseen,
  type Known,
  LOCAL,
  longest,
  type Memory,
  memoryOf,
  newNames,
  PASS_BEFORE,
  passedIn,
  readMemory,
  SPEAKABLE,
  type State,
  type Suite,
  sampleOf,
  stateAfter,
  type TestsSeen,
  together,
  tooMany,
  whyNotGreen,
} from "../domain/index.ts";
import { read, remove, removeFolder, write } from "../files/index.ts";
import type { Journal } from "../journal/index.ts";
import { stateHome } from "../process/index.ts";
import { runCommand, runTests } from "../shell/index.ts";
import { copyAt } from "../workspace/index.ts";
import { LONGEST_WORDS } from "./compare.ts";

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
 * These tests are newly red: were they so at this commit? Run in a copy of it, that is ready only if a test
 * green here is green there: `samples`, one of each suite. `not_ready`: why nothing can be said; `words`: what the
 * program said, that stays on the machine (FM-09).
 */
export async function lookBefore(
  top: string,
  state: State,
  commit: string,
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

type NotReady = Extract<Awaited<ReturnType<typeof lookBefore>>, { not_ready: string }>;
/**
 * Whoever broke a test that is red now: this run, a run done before it, or nobody of this work, if the files where it
 * began were tested by nobody (CG-A9). One that a pass has seen green is never cleared by the copy of the start: it may
 * only lack something.
 */
export async function redBefore(
  { top, journal }: { readonly top: string; readonly journal: Journal },
  state: State,
  suites: readonly Pick<TestsSeen, "passed" | "failed">[],
  mark: string,
) {
  const { known, green_before } = state;
  const { commit } = state.created.repositories.main;
  const within = state.what === "run" ? state.within : null;
  const started = within?.started ?? commit;
  // Runs done before this one; one that was added repairs what they broke, and accuses nobody.
  const later = commit !== started && !within?.added.some((one) => one.id === within.run);
  const names = known && (later || isStartUnseen(state)) ? newNames(together(suites).failed, known) : [];
  if (!known || tooMany({ red: names, unstable: [] })) return null;
  const left = names.filter((one) => !green_before.includes(one));
  if (left.length === 0) return null;
  const passedAt = (pass: string) => passedIn(journal.raw(pass));
  const complete = journal
    .read()
    .lines.flatMap((one) => (one.kind === "tests-ended" && one.samples ? [one] : []));
  const first = state.created.tests ? PASS_BEFORE : (complete[0]?.tests ?? "");
  const last = new Set(passedAt(first));
  // Green when the work began, before this run and here: it is in the commits too, where a test of this run is not.
  const near = later && within ? new Set(passedAt((state.what === "run" && state.departure) || first)) : last;
  const samples = suites.map(({ passed }) => {
    const both = passed.filter((one) => last.has(one) && near.has(one));
    return sampleOf(both) || (both[0] ?? "");
  });
  const look = async (at: string, which: readonly string[]) =>
    journal.clean(await lookBefore(top, state, at, known, which, samples, mark));
  const note = (which: readonly string[], why: string) =>
    journal.add({
      ...{ kind: "noted", what: "copy-not-ready" },
      text: `${which.slice(0, 5).join(", ")}: red now, and counted as broken here, as nobody knows if they were so ${later ? "before this run" : "where this work began"}: ${why}`.slice(
        0,
        LONGEST_WORDS,
      ),
    });
  const unready = (which: readonly string[], green: string[], { not_ready, words }: NotReady) => {
    note(which, `a copy of it is not ready: ${not_ready}`);
    return { before: { red: [], green, ...(later ? { unsure: [...which] } : {}) }, words };
  };
  // Green before this run, it is its own: no other copy is made.
  const before = later ? await look(commit, left) : { red: left, green: [] };
  if ("not_ready" in before) return unready(left, [], before);
  if (before.red.length === 0) return { before, words: "" };
  const looked = await look(started, before.red);
  if ("not_ready" in looked) return unready(before.red, before.green, looked);
  const seen = new Set([...last, ...complete.map((one) => one.tests).flatMap(passedAt)]);
  const doubtful = looked.red.filter((one) => seen.has(one));
  if (doubtful.length > 0) note(doubtful, "red in a copy of it too, but a pass has seen them green");
  const red = looked.red.filter((one) => !seen.has(one));
  const green = [...before.green, ...doubtful];
  if (!later) return { before: { red, green: [...green, ...looked.green] }, words: "" };
  // One that nobody may repair counts against nobody (WV-66).
  const joined = within?.may_add ? red : [...red, ...looked.green];
  const earlier = looked.green;
  return { before: { red: joined, green, ...(earlier.length > 0 ? { earlier } : {}) }, words: "" };
}
