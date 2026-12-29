import assert from "node:assert/strict";
import { test } from "node:test";
import { acceptStart, Refusal, type Seen } from "../../src/domain/index.ts";

const TODAY = "2026-12-22T10:00:00.000Z";
const MODELS = { small: "haiku", medium: "sonnet", large: "opus" };
const claude = { name: "claude-code", version: "2.1.357", around: false, models: MODELS };
const other = { name: "other", version: "1", around: false, models: MODELS };
const good: Seen = {
  platform: "linux",
  node: "26.15.1",
  place: "/work/shop",
  top: "/work/shop",
  branch: "main",
  commit: "3f2a9c1",
  changed: [],
  unknown: ["notes.txt"],
  author: true,
  local_not_ours: false,
  out_of_reach: [],
  settings: {
    harness: null,
    profile: "LOW",
    instruction: null,
    test: [{ run: "npm test", in: ".", one: "npm test {test}", report: "junit.xml" }],
    commit_trailer: null,
    cost: null,
    models: {},
  },
  settings_problems: [],
  harnesses: [claude],
  known_harnesses: ["claude-code", "other"],
  under_way: null,
};
const start = (
  seen: Partial<Seen>,
  need = "Fix the total",
  title: string | null = null,
  cost = null as number | null,
) => acceptStart({ what: "run", need, title, cost }, { ...good, ...seen }, TODAY, "91bd");
const named = (harness: string) => (good.settings ? { settings: { ...good.settings, harness } } : {});

test("WV-02 a start with all it needs gives the first line of the journal", () => {
  const line = start({});
  assert.equal(line.id, "20261222-fix-the-total-91bd");
  assert.equal(line.need, "Fix the total");
  assert.equal(line.harness, "claude-code");
  assert.deepEqual(line.repositories.main, {
    path: ".",
    origin: "main",
    commit: "3f2a9c1",
    branch: "runizer/20261222-fix-the-total-91bd",
    foreign: ["notes.txt"],
    foreign_count: 1,
  });
});

test("CG-22 CG-75 a start may set a limit of cost, or tighten that of the settings, never loosen it", () => {
  const set = good.settings ? { settings: { ...good.settings, cost: 5 } } : {};
  const limit = (seen: Partial<Seen>, cost: number | null) => start(seen, "x", null, cost).settings.cost;
  assert.deepEqual([limit({}, 3), limit(set, 3), limit(set, null)], [3, 3, 5]);
  assert.throws(() => limit(set, 6), /may only make a limit tighter/);
});

const REFUSED: [string, Partial<Seen>, RegExp][] = [
  ["CG-B0 another system", { platform: "darwin" }, /Linux only/],
  ["CG-B6 an old Node", { node: "22.1.0" }, /too old/],
  ["CG-B6 no project of git", { top: null, branch: null, commit: null }, /not in a project/],
  ["CG-B6 no commit yet", { commit: null }, /no commit yet/],
  ["CG-B6 no branch", { branch: null }, /no branch/],
  ["CG-83 changes not committed", { changed: ["a.js", "b.js"] }, /a\.js, b\.js/],
  ["CG-B6 no author", { author: false }, /who makes the commits/],
  ["CG-21 bad settings", { settings: null, settings_problems: [{ found: "profil is unknown" }] }, /profil/],
  ["CG-05 a folder that is not ours", { local_not_ours: true }, /local is a link/],
  [
    "CG-06 a run not over",
    { under_way: { id: "x-91bd", where: "given up", moves: false, over: false } },
    /x-91bd is not over/,
  ],
  ["CG-26 no harness", { harnesses: [] }, /No harness.*/],
  ["CG-26 several harnesses", { harnesses: [claude, other] }, /claude-code, other/],
  ["CG-26 a harness nobody knows", named("dream"), /dream is not known/],
  ["CG-26 a harness known, not installed", named("other"), /other is not installed/],
];
for (const [what, seen, expected] of REFUSED)
  test(`${what} is refused`, () =>
    assert.throws(
      () => start(seen),
      (error) => error instanceof Refusal && expected.test(error.message),
    ));

test("CG-B6 all the problems are shown at once", () => {
  assert.throws(
    () => start({ branch: null, author: false, harnesses: [], changed: ["a.js"] }, " "),
    (error) => error instanceof Refusal && error.problems.length === 5,
  );
});

test("CG-26 the harness: the one named, else the one around us, else the only one", () => {
  const both = { harnesses: [claude, other] };
  assert.equal(start({ ...both, ...named("other") }).harness, "other");
  assert.equal(start({ harnesses: [claude, { ...other, around: true }] }).harness, "other");
  assert.equal(start({}).harness, "claude-code");
});

test("CG-33 HA-30 the models are those of the harness, but for the sizes that the settings name", () => {
  const models = { "claude-code": { medium: "mine" }, other: { small: "theirs" } };
  const { settings } = good;
  assert.ok(settings);
  assert.deepEqual(start({ settings: { ...settings, models } }).models, { ...MODELS, medium: "mine" });
  assert.deepEqual(start({}).models, MODELS);
  assert.throws(
    () => start({ settings: { ...settings, models: { dream: { small: "x" } } } }),
    (error) => error instanceof Refusal && /harness dream is not known/.test(error.problems[0]?.found ?? ""),
  );
});

test("CG-08 the short name is safe for a branch and a folder", () => {
  const id = (need: string, title: string | null = null) => start({}, need, title).id.slice(9, -5);
  assert.equal(id("A naïve résumé, ../../etc: déjà vu !"), "a-naive-resume-etc-deja-vu");
  assert.equal(id("数を直す"), "run");
  assert.equal(id("x".repeat(90)), "x".repeat(30));
  assert.equal(id("a long need", "Total"), "total");
});

test("CG-08 the title is the first line of the need, cut between two words", () => {
  const title = (need: string) => start({}, need).title;
  assert.equal(title("Fix the total\nand the rest"), "Fix the total");
  const cut = title(`${"word ".repeat(15)}another.long.word and more`);
  assert.equal(cut, `${"word ".repeat(15).trim()}…`);
  const long = "x".repeat(200);
  assert.equal(title(`Fix ${long}`), `Fix ${long.slice(0, 76)}…`);
});
