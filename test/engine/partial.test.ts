// A pass of the tests that a change can break, made in a project whose tests are lines of a file (CG-A5, CG-A6).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import {
  decide,
  type Line,
  type Run,
  resultsOf,
  type State,
  stateAfter,
  touchedIn,
} from "../../src/domain/index.ts";
import { type Begun, noLonger } from "../../src/engine/compare.ts";
import { everyPage } from "../../src/engine/end.ts";
import { doTests } from "../../src/engine/work.ts";
import { Journal } from "../../src/journal/index.ts";
import { between, takePoint } from "../../src/workspace/index.ts";
import { exampleOf } from "../tools/lines.ts";
import { played } from "../tools/player.ts";
import { Project } from "../tools/project.ts";
import { ALL_WELL } from "../tools/results.ts";

/** Each line of `tests.txt`: a name, then `red` or `skipped`. `$1`: the names to run, all of them if it is empty; else a file is shown too, as Node does. */
const RUNNER = `echo "$1" >> .git/asked
{ echo "<testsuite>$([ -n "$1" ] && echo "<testcase name='run.sh'/>")"; while read -r name how; do
  case " $1 " in "  "|*" $name "*) ;; *) continue;; esac
  echo "<testcase name='$name'>$([ "$how" = red ] && echo "<failure/>"; [ "$how" = skipped ] && echo "<skipped/>")</testcase>"
done < tests.txt; echo "</testsuite>"; } > r.xml
`;
const SUITE = { run: "sh run.sh ''", in: ".", one: "sh run.sh {test}", report: "r.xml" };

/** The tests before the change and after it; those that the last complete pass gave are green, but \`red\`. */
async function passed(
  t: TestContext,
  {
    before,
    after,
    suite = {},
    suites = [suite],
    partial = [],
    worked_ms = 60_000,
    red = [],
    lasted_ms = 1,
    sample = null,
    closing = false,
  }: {
    readonly before: string;
    readonly after: string;
    readonly suite?: object;
    readonly suites?: readonly object[];
    readonly partial?: readonly string[];
    readonly worked_ms?: number;
    readonly red?: readonly string[];
    readonly lasted_ms?: number;
    readonly sample?: object | null;
    /** All the tests, at the closing of a wave whose only run had a partial pass. */
    readonly closing?: boolean;
  },
) {
  const project = new Project(t);
  const { top } = project;
  project.write(".gitignore", "r.xml\n.runizer/local/\n");
  project.write("run.sh", RUNNER);
  project.write("tests.txt", before);
  project.commit();
  const restore = await takePoint(top);
  project.write("tests.txt", after);
  const now = await takePoint(top);
  const created = exampleOf("created");
  const { main } = created.repositories;
  const names = before.split("\n").filter(Boolean);
  const at = { commit: project.git("rev-parse", "HEAD"), origin: project.git("branch", "--show-current") };
  const first = {
    ...{ ...created, what: closing ? ("wave" as const) : created.what },
    ...{ settings: { ...created.settings, test: suites.map((one) => ({ ...SUITE, ...one })) } },
    repositories: { main: { ...main, ...at } },
    tests: {
      ...{
        files: created.files,
        duration_ms: lasted_ms,
        passed: names.length - red.length,
        failed: red.length,
      },
      ...{ samples: ["sample"], known: { red: [], unstable: [] }, worked_ms: 0 },
    },
  };
  const journal = new Journal(top, "w", () => "2026-12-31T10:00:00.000Z");
  journal.add(first);
  const ended = exampleOf("launch-ended");
  journal.add(exampleOf("state"));
  journal.add(exampleOf("launch-started"));
  journal.add({ ...ended, figures: { ...ended.figures, duration_ms: worked_ms } });
  journal.add({ ...exampleOf("changed"), count: 0, files: [] });
  journal.add({ ...exampleOf("judged"), passed: true });
  journal.add(exampleOf("accepted"));
  journal.keepRaw("P0", { passed: names.filter((one) => !red.includes(one)), failed: red });
  const state = {
    ...stateAfter(journal.read().lines.slice(0, 1)),
    // The files where it began were tested: no copy is made.
    ...{ complete: null, sample },
    ...{ began: { restore }, changed: { files: await between(top, restore, now), after: now } },
  } as Run;
  if (closing) {
    const run = { ...state, what: "run", state: "done", partial: { tests: "P1" } };
    Object.assign(state, { state: "closing", runs: [run], launch: null });
    journal.keepRaw("P1", {
      asked: [],
      beside: [{ name: "run.sh", file: "run.sh" }],
      passed: ["added", "run.sh"],
      failed: [],
    });
  }
  const begun = { top, journal, held: { wave: "w" } } as unknown as Begun;
  const work = { statements: {}, fields: { design: "x", subject: "x", did: "x", files_added: [], partial } };
  await doTests(begun, state, { work } as never, {
    do: "test",
    ...(closing
      ? { tests: "P2", scope: "complete", names: [] }
      : { tests: "P1", scope: "partial", names: ["check"] }),
  });
  const noted = journal.read().lines.flatMap((one) => (one.kind === "noted" ? [one.text] : []));
  const started = journal.read().lines.findLast((one) => one.kind === "tests-started");
  const line = journal.read().lines.findLast((one) => one.kind === "tests-ended");
  assert.ok(line);
  const asked = join(top, ".git/asked");
  return {
    scope: started?.scope,
    beside: line.samples ? [] : touchedIn(journal.raw(line.tests)).beside,
    ...{ line, noted, gone: noLonger(begun, { ...state, [started?.scope ?? ""]: line }) },
    asked: existsSync(asked) ? readFileSync(asked, "utf8").trimEnd().split("\n") : [],
  };
}

test("RN-51 CG-AD after a partial pass, a test removed, renamed or skipped is named; of one that was not looked for, nothing is said", async (t) => {
  const { line, asked, gone, beside } = await passed(t, {
    before: "sample\nremoved\nold-name\naside\nchanged\n",
    after: "sample\nnew-name\naside skipped\nchanged red\ncheck\n",
    partial: ["tests.txt › sample", "run.sh"],
  });
  assert.deepEqual(asked.toSorted(), ["aside", "changed", "check", "old-name", "removed", "sample"]);
  assert.deepEqual(gone.toSorted(), ["aside (skipped)", "changed", "old-name", "removed"]);
  // A file of the project, though it was looked for: a later pass does not take it for one that is gone.
  assert.deepEqual(beside, [{ name: "run.sh", file: "run.sh" }]);
  assert.deepEqual([line.seen, line.newly, line.samples], [["check"], ["changed"], undefined]);
  assert.match(line.problem ?? "", /tests are red: changed/);
});

test("RN-51 CG-AB all the tests at a closing say which are gone since the last such pass, and count all that the partial ones missed", async (t) => {
  const broken = Array.from({ length: 15 }, (_, index) => `t${index}`);
  const { line, noted } = await passed(t, {
    ...{ closing: true, before: `sample\nremoved\naside\n${broken.join("\n")}\n` },
    after: `sample\naside skipped\n${broken.map((one) => `${one} red`).join("\n")}\n`,
  });
  assert.deepEqual(noted, [
    "at the closing: Tests that passed before the change, and that no pass shows now (3): removed, aside (skipped), added",
  ]);
  assert.deepEqual(line.missed, { count: 15, names: [...broken.slice(0, 10), "and 5 more"] });
});

test("CG-A6 a pass longer than the work of the run leaves the others to the next complete one, and names them, but never its checks", async (t) => {
  const { line, asked } = await passed(t, {
    ...{ before: "sample\na>b\nother\n", after: "sample\nother\ncheck\n", partial: ["other"], worked_ms: 0 },
  });
  assert.deepEqual([asked, line.left, line.problem], [["check"], ["other", "sample"], null]);
  // Gone, and no command could look for it: it is not said too slow.
  assert.deepEqual(line.unnamed, ["a>b"]);
});

test("CG-A5 `related` receives the files changed, from its folder, and is run whole in the place of the list; without it, `fast` goes with the list", async (t) => {
  const given = {
    before: "sample\nplanned\nlate\n",
    after: "sample\nplanned\nlate\ncheck red\n",
    partial: ["planned"],
  };
  const related = await passed(t, {
    ...{ ...given, red: ["late"] },
    suite: { related: "echo {files} >> .git/asked; sh run.sh 'check sample'" },
  });
  // The one that failed is looked for by its name; the others of the file that changed, too.
  assert.deepEqual(related.asked, ["tests.txt", "check sample", "late", "planned"]);
  assert.deepEqual([related.line.failed, related.line.newly], [1, ["check"]]);
  const fast = await passed(t, { ...given, suite: { fast: "sh run.sh sample" } });
  assert.deepEqual(fast.asked.toSorted(), ["check", "late", "planned", "sample"]);
  const broken = await passed(t, { ...given, suite: { related: "exit 1 # {files}" } });
  assert.match(broken.line.problem ?? "", /ends with 1, and no red test says why/);
  const silent = await passed(t, { ...given, suite: { related: "true {files}" } });
  assert.match(silent.line.problem ?? "", /wrote no report/);
});

test("CG-A3 tests run one by one that would last as long as all of them are replaced by all of them, but `related` is not foretold", async (t) => {
  // One name and one that does not exist: 10 ms for each command.
  const sample = { names: ["sample"], ended: { duration_ms: 20 } };
  const given = { before: "sample\nplanned\n", after: "sample\nplanned\ncheck\n", sample };
  const scope = async (lasted_ms: number, suite = {}) =>
    (await passed(t, { ...given, suite, lasted_ms, partial: ["planned"] })).scope;
  // `check`, `planned`, and `sample`, that the file changed holds.
  assert.deepEqual([await scope(30), await scope(31)], ["complete", "partial"]);
  assert.equal(await scope(30, { related: "sh run.sh sample # {files}" }), "partial");
});

test("CG-A9 a red test of a second suite is seen, though the first one has a green test of the same name", async (t) => {
  const { line } = await passed(t, {
    ...{ before: "sample\nsame\n", after: "sample\nsame\ncheck\n", partial: ["same"] },
    suites: [
      {},
      { one: `echo "<testsuite><testcase name='same'><failure/></testcase></testsuite>" > r.xml; : {test}` },
    ],
  });
  assert.deepEqual(line.newly?.slice(0, 1), ["same"]);
});

test("CG-A5 when nothing is seen, a test that was green before says if the tests still run at all", async (t) => {
  // The name of a file, that the runner shows as a test, says nothing.
  const { line } = await passed(t, { before: "sample\n", after: "", partial: ["run.sh"] });
  assert.match(line.problem ?? "", /no test is seen any more, not even: sample/);
});

test("CG-A2 RN-50 the checks are answered by a partial pass, the page and the state say what it left, and new files make it old", () => {
  const all = played({}, ...ALL_WELL).lines;
  const last = all.findLastIndex((one) => one.kind === "tests-started" && one.scope === "complete");
  const lines = all.map((one, index): Line => {
    if (index === last && one.kind === "tests-started") return { ...one, scope: "partial" };
    if (index !== last + 1 || one.kind !== "tests-ended") return one;
    const { samples: _, ...rest } = one;
    return { ...rest, left: ["slow one"], unnamed: ["a > b"], fixed: ["was red"] };
  });
  const state = stateAfter(lines.slice(0, last + 2)) as Run;
  assert.equal(state.complete, null);
  const action = decide(state, resultsOf);
  assert.ok(action?.do === "write" && action.line.kind === "checked" && action.line.answer === "yes");
  const over = stateAfter(lines) as State;
  const page = everyPage(lines, over, resultsOf).get("result.md") ?? "";
  assert.match(
    page,
    /\*\*On the change, not all the tests were run,\*\*.*left to the next complete pass.*too slow for this pass: `slow one`; .*no command may be given: `a > b`/,
  );
  assert.match(page, /Red before, and green now: `was red`/);
});
