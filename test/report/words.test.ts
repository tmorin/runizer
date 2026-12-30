import assert from "node:assert/strict";
import { test } from "node:test";
import { originSaid, pushSaid, statusOf } from "../../src/report/index.ts";
import { seconds, told } from "../../src/report/words.ts";
import { exampleOf } from "../tools/lines.ts";

test("CG-70 a time is read at a glance", () => {
  assert.deepEqual([0, 9_940, 10_400, 119_400, 119_600, 1_687_000].map(seconds), [
    "0.0 s",
    "9.9 s",
    "10 s",
    "119 s",
    "2 min 0 s",
    "28 min 7 s",
  ]);
});

test("a text from elsewhere stays a text on a page, and what it marks as code stays code", () => {
  const each: [string, string][] = [
    ["in `a_b.yaml` and c_d", "in `a_b.yaml` and c\\_d"],
    ["`<img>` <img>", "`<img>` \\<img\\>"],
    ["one ` alone [x](y)", "one \\` alone \\[x\\](y)"],
    ["``a`` *b*", "\\`\\`a\\`\\` \\*b\\*"],
    ["`a\n# b`", "`a # b`"],
  ];
  for (const [text, expected] of each) assert.equal(told(text), expected);
});

test("CG-91 a wave of which only the first line is written is said to be at its start", () => {
  const line = { n: 1, at: "2026-12-24T10:00:00.000Z", ...exampleOf("created"), what: "wave" as const };
  const said = statusOf({ id: line.id, lines: [line], works: false, defect: null, words: "" });
  assert.match(said, / stopped at its start\./);
});

test("WV-47 the origin: no test is claimed without a test command, and no command moves the next one", () => {
  const said = (...suites: object[]) =>
    originSaid(
      { created: { repositories: { main: { origin: "main" } }, settings: { test: suites } } } as never,
      1,
      null,
    );
  assert.doesNotMatch(said(), /tests/);
  assert.match(said({ run: "a", in: "web" }, { run: "b", in: "." }), /again: `a` \(in `web`\), `b`\.$/);
});

test("WV-81 no login nor token of a URL is shown with a push that fails", () => {
  const said = pushSaid(
    "runizer/x",
    "https://me:s3cret@example.invalid/r.git",
    "fatal: unable to access 'https://tok3n@example.invalid/r.git?key=k3y': refused",
  );
  assert.doesNotMatch(said, /s3cret|tok3n|k3y|me:/);
  assert.match(said, /https:\/\/\*\*\*@example\.invalid/);
  const slash = pushSaid("runizer/x", "up", "unable to access 'https://me:pa/ss w@rd@host/r.git'");
  assert.doesNotMatch(slash, /me:|pa\/ss|rd@/);
  // Stopped for its time, it may have arrived.
  const late = pushSaid("runizer/x", "up", "no answer in 2 minutes", true);
  assert.match(late, /^Push not confirmed/);
});
