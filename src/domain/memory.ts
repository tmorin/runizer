// What a work leaves of the tests to the next one in this folder (FM-55): `local/tests/main.json`.
import { z } from "zod";
import { fromJsonOrNothing } from "./json.ts";
import { type Line, passBefore, type Suite, settingsRead } from "./line.ts";
import { PASS_BEFORE, SPEAKABLE, stillKnown } from "./tests.ts";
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

/** `related` and `fast` take no part in a complete pass: they change nothing of what it says. */
const commandsOf = (test: readonly Suite[]): string =>
  JSON.stringify(test.map(({ related: _, fast: __, ...one }) => one));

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
export function memoryOf(
  state: State,
  lines: readonly Line[],
  raw: (pass: string) => unknown,
): Memory | null {
  const { tests, settings } = state.created;
  const kept = keptIn(state);
  const last = kept?.complete?.tests;
  const pass =
    lines.flatMap((one) => (one.kind === "tests-ended" && one.tests === last ? [one] : []))[0] ??
    lines.flatMap((one) => (one.kind === "tests-ended" && one.known ? [one] : [])).at(-1) ??
    tests;
  // Of what was red where the work began too, the pass of the start says nothing: only one made since does.
  const known = pass && "tests" in pass && pass.tests === last && kept ? stillKnown(kept) : pass?.known;
  // Looked for again, the test command has made no pass: those of the journal are of another one.
  if (!state.known || !pass || !known) return null;
  const at = "tests" in pass ? lines.indexOf(pass) : -1;
  const since = lines.slice(at + 1).flatMap((one) => (one.kind === "launch-ended" ? [one] : []));
  const before = "worked_ms" in pass ? pass.worked_ms : 0;
  const { files, duration_ms, passed, failed, samples = [], slowest } = pass;
  const names = memory.shape.names.safeParse(raw("tests" in pass ? pass.tests : PASS_BEFORE)).data;
  return names === undefined
    ? null
    : {
        ...{ form: 1, test: settings.test, names },
        pass: {
          ...{ files, duration_ms, passed, failed, samples, known },
          ...(slowest ? { slowest } : {}),
          worked_ms: since.reduce((sum, one) => sum + one.figures.duration_ms, before),
        },
      };
}
