// When all the tests are run, and when only those that the change can break (CG-A1, CG-A3), in whole works.
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Line, stateAfter } from "../../src/domain/index.ts";
import { exampleOf } from "../tools/lines.ts";
import { played } from "../tools/player.ts";
import { ALL_WELL, NEED, work } from "../tools/results.ts";
import { blames, END, HIDDEN, PASS, ROADMAP, repairs, run } from "../tools/wave.ts";

/** The passes of the tests, without the try of one test. */
const scopes = (lines: readonly Line[]) =>
  lines.flatMap((one) =>
    one.kind === "tests-started" && ["complete", "partial"].includes(one.scope) ? [one.scope] : [],
  );
const OWED =
  /^\*\*(Done\.|Closed, objective reached\.)\*\*\n\n\*\*A complete pass of the tests is owed:\*\*/m;

test("CG-A1 CG-A3 RN-50 all the tests are run at 4 times their duration, at 1 for an effect not known and in a run alone, before its reader", () => {
  const [asks, codes, reads] = ALL_WELL;
  const clock = (tests: number, share?: number) => ({ launch: 100, tests, ...(share ? { share } : {}) });
  const alone = (...given: Parameters<typeof clock>) => {
    const answers = [asks ?? {}, { ...codes, result: work({ effect: "known" }) }, reads ?? {}];
    return scopes(played({ clock: clock(...given), remembers: true }, ...answers).lines).join(" ");
  };
  // Two launches come before the tests; its reader, after them, makes no other pass.
  assert.deepEqual([alone(200), alone(201)], ["complete", "partial"]);
  // `share`: all of the time makes no clock.
  assert.equal(alone(9000, 100), "complete");
  /** The verification of r01, after the seven launches of the steps and two of its own. */
  const inWave = (tests: number, effect: string, share?: number) => {
    const [needs, codes, reads] = run("one");
    const result = work({ subject: "feat: one", effect });
    const told = [...ROADMAP, needs, { ...codes, result }, reads];
    return scopes(played({ what: "wave", need: NEED, clock: clock(tests, share) }, ...told).lines)[1];
  };
  assert.deepEqual([inWave(225, "known"), inWave(226, "known")], ["complete", "partial"]);
  for (const effect of ["wide", "unknown"])
    assert.deepEqual([inWave(900, effect), inWave(901, effect)], ["complete", "partial"]);
  assert.deepEqual([inWave(900, "known", 50), inWave(901, "known", 50)], ["complete", "partial"]);
});

test("CG-A3 S-49 a run alone of 20 minutes, a suite of one hour, a pass of yesterday: the pass is owed, and the page says it first", () => {
  const one = played({ clock: { launch: 400, tests: 3600 }, remembers: true }, ...ALL_WELL);
  assert.deepEqual(scopes(one.lines), ["partial"]);
  assert.match(one.pages.get("result.md") ?? "", OWED);
  assert.match(one.said, /The last one took 60 min.*, and the agents have worked .* since/);
});

/** The state of this wave once somebody else has committed (CG-91), just before the line that is so. */
const committedAt = (lines: readonly Line[], is: (one: Line) => boolean, more: object, ...then: Line[]) => {
  const resumed = { ...exampleOf("resumed"), n: 0, at: "", commits: { to: "c2", said: "mine" }, ...more };
  return stateAfter([...lines.slice(0, lines.findIndex(is)), resumed as Line, ...then]);
};
const WAVE = [...ROADMAP, ...run("one"), ...run("two"), ...run("three"), ...END];

test("CG-A3 CG-91 committed by somebody else between two runs, it makes the next run owe a complete pass", () => {
  const { lines } = played({ what: "wave", need: NEED }, ...WAVE);
  const begins = (one: Line) => one.kind === "state" && "run" in one && one.run === "r02";
  const whole = (more: object) => {
    const state = committedAt(lines, begins, more, ...lines.filter(begins).slice(0, 1));
    return state?.what === "wave" ? state.runs[1]?.whole : undefined;
  };
  assert.ok(whole({ commits: undefined }));
  assert.equal(whole({}), null);
});

test("CG-A3 CG-91 the pass owed after a commit of somebody else is not forgotten when the code of the run is given up, or undone", () => {
  const reads = (one: Line) => one.kind === "launch-started" && one.activity === "verification";
  const { lines } = played({ what: "wave", need: NEED }, ...WAVE);
  const second = lines.findLastIndex(reads);
  const wave = committedAt(lines, (one) => one === lines[second], {});
  assert.ok(wave?.what === "wave" && wave.runs.length === 3);
  assert.deepEqual(
    wave.runs.map((one) => one.whole),
    [null, null, null],
  );
  const alone = committedAt(played({}, ...ALL_WELL).lines, reads, {});
  assert.ok(alone?.what === "run");
  assert.equal(alone.whole_before, null);
});

test("CG-91 CG-8B committed once the tests have passed, a file that the run does not touch replays nothing in a wave, and all in a run alone", () => {
  const reads = (one: Line) => one.kind === "launch-started" && one.activity === "verification";
  const passed = (lines: readonly Line[]) => {
    const code = lines.find((one) => one.kind === "changed" && one.count > 0);
    assert.ok(code?.kind === "changed");
    const { files, count } = code;
    const others = { taken: null, left: "README.md", changed: { files, count, after: "f9" } };
    const state = committedAt(lines, reads, { others });
    const last = state?.what === "wave" ? state.runs.at(-1) : state;
    return last?.what === "run" && last.complete !== null;
  };
  assert.equal(passed(played({ what: "wave", need: NEED }, ...WAVE).lines), true);
  assert.equal(passed(played({}, ...ALL_WELL).lines), false);
});

test("CG-91 WV-90 committed while the closing is paused: the criteria are looked at again, on what is there now", () => {
  const { lines } = played({ what: "wave", need: NEED }, ...WAVE);
  const reads = (one: Line) => one.kind === "launch-started" && one.activity === "review-observation";
  const state = committedAt(lines, reads, {});
  assert.ok(state?.what === "wave" && state.state === "closing");
  assert.deepEqual([state.complete, state.checks, state.accepted.observation], [null, {}, undefined]);
});

test("CG-AB WV-66 a complete pass finds in r02 what the partial one of r01 had missed: it is counted, and a run is added", () => {
  const late = [{ earlier: ["the page"] }];
  const hidden = { ...run("one")[1], files: { ...run("one")[1].files, [HIDDEN.path]: HIDDEN.text } };
  const told = [run("one")[0], hidden, run("one")[2], ...run("two")];
  const one = played(
    { what: "wave", need: NEED, clock: { launch: 100, tests: 230 }, late },
    ...[...ROADMAP, ...told.slice(0, 5), blames("r01", "the page"), { result: PASS }],
    ...[
      ...repairs({ "src/one.js": "repaired" }, `${HIDDEN.path} › the page`),
      run("two")[2],
      ...run("three"),
      ...END,
    ],
  );
  assert.deepEqual(
    one.lines.flatMap((line) => (line.kind === "tests-ended" && line.missed?.names) || []),
    ["the page"],
  );
  assert.match(one.pages.get("wave.md") ?? "", /found by a complete one \(1\)\n\n- `the page`/);
});

test("WV-90 S-49 a wave closes without all the tests: each criterion is run by its name, and the pass is owed", () => {
  const all = [...run("one"), ...run("two"), ...run("three"), ...END];
  const one = played({ what: "wave", need: NEED, clock: { launch: 1, tests: 9000 } }, ...ROADMAP, ...all);
  assert.deepEqual(scopes(one.lines), ["complete", "partial", "partial", "partial"]);
  const page = one.pages.get("wave.md") ?? "";
  assert.match(page, OWED);
  assert.match(page, /at the end: the script saw it pass, run alone, by its name/);
});
