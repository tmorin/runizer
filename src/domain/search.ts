// The test command, before any work: found by an agent and read by another when nobody gave it, then tried (CG-A0).
import { afterReading, READINGS, type Results } from "./document.ts";
import { type LineOf, SEARCH, type SettingsRead } from "./line.ts";
import {
  backTo,
  type Common,
  isSearching,
  type LoopAction,
  launch,
  searchedBy,
  stopped,
  write,
} from "./loop.ts";
import { beforeWork, isNotReady, isShown, type TestAction, type Tested, UNTESTED } from "./tests.ts";

/** Nothing once the tests are green, and one can be run alone. */
export function testsReady(state: Common & Tested, results: Results): LoopAction | TestAction | null {
  const attempt = state.replaced.filter((one) => one.activity === "test-command").length + 1;
  const again = (subject?: string) =>
    write({
      ...{ kind: "state", of: state.created.what, from: state.state, to: state.state, why: "rework" },
      ...(subject ? { subject } : {}),
    });
  if (isSearching(state)) {
    const next = searchedBy(state);
    if (next) return launch(state, next, attempt);
    const said = afterReading({ readings: attempt }, results, "review-test-command");
    return said && "refused" in said
      ? write(stopped(state, "test-command-refused", `the test command was ${said.refused}`))
      : again();
  }
  const next = beforeWork(state);
  // Found by an agent, now or in a work before, and it does not do what was said of it: a round. Red tests are not a
  // fault of the command.
  const failed = next?.do === "write" && next.line.kind === "state" && !isNotReady(state);
  return failed && (state.accepted["test-command"] || state.created.test_remembered) && attempt < READINGS
    ? again(next.line.subject)
    : next;
}

/** Refused by its reader, or by its try (that of knowledge too), and nothing else is done yet. */
export const isSearchedAgain = (state: Common & Tested, { from, to, why }: LineOf<"state">): boolean =>
  why === "rework" &&
  from === to &&
  from === state.state &&
  !state.launch &&
  !state.tests &&
  (state.accepted["review-test-command"] !== undefined
    ? Object.keys(state.accepted).length === SEARCH.length
    : state.created.test_remembered === true && state.complete !== null && !isShown(state));

export const searchedAgain = <S extends Common & Tested>(state: S, { subject }: LineOf<"state">): S => ({
  ...backTo(state, "test-command"),
  ...{ ...UNTESTED, passes: state.passes, tried: subject ?? null },
  created: { ...state.created, settings: without(state.created.settings) },
});
/** `prepare` was found with them. */
const without = ({ prepare: _, ...settings }: SettingsRead): SettingsRead => ({ ...settings, test: [] });
