// What a work leaves of the tests to the next one in this folder (FM-55): `local/tests/main.json`.
import { z } from "zod";
import { fromJsonOrNothing } from "./json.ts";
import { passBefore, type Suite, settingsRead } from "./line.ts";
import { SPEAKABLE } from "./tests.ts";
import { keptIn, type State } from "./wave/state.ts";

const names = z.array(z.string());
const memory = z.strictObject({
  form: z.literal(1),
  /** Of another test command, it says nothing (CG-A3). */
  test: settingsRead.shape.test,
  pass: passBefore,
  /** As its raw output has them: `slowest`, all those that have a duration. */
  names: z.object({
    ...{ passed: names, failed: names, skipped: names.optional() },
    slowest: z.array(z.strictObject({ name: z.string(), duration_ms: z.number() })).optional(),
  }),
});
export type Memory = z.infer<typeof memory>;

/** `related`, `fast` and `share` take no part in a complete pass: they change nothing of what it says. */
const commandsOf = (test: readonly Suite[]): string =>
  JSON.stringify(test.map(({ related: _, fast: __, share: ___, ...one }) => one));

/** Nothing if it is not there, is cut, is of another form or command, or does not agree with itself. */
export function readMemory(text: string, test: readonly Suite[]): Memory | null {
  const { data } = memory.safeParse(fromJsonOrNothing(text));
  // Without a command yet, the one to be found needs its own pass.
  if (!data || test.length === 0 || commandsOf(data.test) !== commandsOf(test)) return null;
  const { passed, failed } = data.names;
  const { red, unstable } = data.pass.known;
  const agrees =
    passed.length > 0 &&
    passed.length === data.pass.passed &&
    failed.length === data.pass.failed &&
    ![...failed, ...red].some((one) => passed.includes(one)) &&
    failed.every((one) => red.includes(one) || unstable.includes(one)) &&
    // They go in a command, and whoever wrote the file chose them (FM-12).
    data.pass.samples.length === test.length &&
    data.pass.samples.every((one) => one === "" || (SPEAKABLE.test(one) && passed.includes(one)));
  return agrees ? data : null;
}

/** The last complete pass that this work keeps, what is not green in it, and the clock since. `raw`: the names of a pass. */
export function memoryOf(state: State, raw: (pass: string) => unknown): Memory | null {
  const kept = keptIn(state);
  if (!kept) return null;
  const { pass, known, at_ms } = kept;
  const { files, duration_ms, samples = [], slowest } = pass;
  const { data } = memory.shape.names.safeParse(raw(pass.tests));
  if (!data) return null;
  // Seen by a partial pass since: repaired, it counts like any other from then on (CG-A8); broken by a run done, and that
  // nobody may repair, it is on the list (WV-66).
  const isRed = (name: string) => known.red.includes(name);
  const isKnown = (name: string) => isRed(name) || known.unstable.includes(name);
  const failed = [...data.failed.filter(isKnown), ...data.passed.filter(isRed)];
  const green = [...data.passed, ...data.failed.filter((name) => !isKnown(name))];
  const passed = [...new Set(green)].filter((name) => !isRed(name));
  return {
    ...{ form: 1, test: state.created.settings.test, names: { ...data, passed, failed } },
    pass: {
      ...{ files, duration_ms, passed: passed.length, failed: failed.length, samples, known },
      ...(slowest ? { slowest } : {}),
      worked_ms: state.worked_ms - at_ms,
    },
  };
}
