import assert from "node:assert/strict";
import { test } from "node:test";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import {
  type Activity,
  closingSeen,
  isOver,
  judge,
  type Line,
  type LineOf,
  missedBy,
  missedSeen,
  resultsOf,
  type State,
  stateAfter,
} from "../../src/domain/index.ts";
import { everyPage } from "../../src/engine/end.ts";
import { NOTHING_LEARNT } from "../tools/false-claude.ts";
import { exampleOf } from "../tools/lines.ts";
import { afterHook, lineAt, PUT_BACK, play as playIn, type World } from "../tools/player.ts";
import {
  I1,
  NOWHERE,
  needs,
  PLAN_OF_RUN,
  planWithAction,
  READ,
  task,
  verdict,
  work,
} from "../tools/results.ts";
import { objective, PASS, ROADMAP, roadmap, run as runOf } from "../tools/wave.ts";

/** The same series of numbers for the same seed: a game that fails can be played again. */
function chances(seed: number) {
  let state = seed;
  return (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const [findings, cause, , solution] = ROADMAP.map((one) => one.result);
const STEPS: { readonly [A in Activity]?: object | undefined } = {
  findings,
  cause,
  objective,
  solution,
  roadmap,
};
const NEEDS = { r01: runOf("one")[0].result, r02: runOf("two")[0].result, r03: runOf("three")[0].result };
/** The needs of r02, when they hold two results (RN-80). */
const SEVERAL = (() => {
  const { fields, statements } = PLAN_OF_RUN.needs;
  const parts = ["K1", "K2"].map((check) => ({ text: check, checks: [check], why: "it is kept alone" }));
  return { ...PLAN_OF_RUN.needs, statements, fields: { ...fields, parts } };
})();
const FINDING = { type: "F", text: "It is wrong", severity: "serious", place: "a.js:1", status: "open" };

/** A right result for each activity, or one that a reader refuses. */
function answerOf(activity: Activity, now: State, full: boolean, chance: () => number, bad: boolean): object {
  const on = (parts: readonly string[]) => parts[Math.floor(chance() * parts.length)] ?? "";
  const number = `F${now.launches + 1}`;
  const refused = (parts: readonly string[]) => ({
    ...{ outcome: "rework", reason: "", question: null, fields: {} },
    statements: [{ ...FINDING, id: number, on: on(parts) }],
  });
  switch (activity) {
    case "needs": {
      const mine = now.what === "run" && NEEDS[now.within?.run as keyof typeof NEEDS];
      return mine || (full ? PLAN_OF_RUN.needs : needs({ statements: [...needs().statements, READ] }));
    }
    case "design":
    case "planning":
      return PLAN_OF_RUN[activity];
    case "review-plan":
      return bad ? refused(["needs", "design", "planning"]) : PLAN_OF_RUN["review-plan"];
    case "task":
      return task();
    case "read-task":
      return bad ? refused(["task"]) : PASS;
    case "light-work":
      return work();
    case "verification": {
      const { found = [], needs: asked } = resultsOf(now);
      const reads = (asked?.statements.K ?? []).filter(({ see }) => "read" in see);
      const answers = reads.map(({ id }) => ({ check: id, answer: "yes", place: "src/total.js:1" }));
      const old = found.map((one) => ({ ...one, status: bad ? one.status : "closed" }));
      const statements = bad ? [...old, { ...FINDING, id: number }] : old;
      return verdict({ outcome: bad ? "rework" : "pass", statements, fields: { answers } });
    }
    case "diagnosis": {
      const { stuck, needs: asked } = resultsOf(now);
      const { places = [], open = [], may_replan = false, broken = null, done = [] } = stuck ?? {};
      const check = asked?.statements.K[0]?.id;
      const blames = broken !== null && chance() > 0.3;
      const replan = !blames && may_replan && check !== undefined && chance() < 0.3;
      // The same work would be refused again: only the human leads there.
      const ways = places.filter((one) => stuck?.why !== "commit-refused" || one !== "verification");
      const goes_on_at = bad || replan || blames ? null : on(ways);
      const how = goes_on_at === "verification" || chance() < 0.5 ? "closed" : "upheld";
      const settled = open.map(({ id }) => ({ finding: id, how, why: "seen" }));
      const told = { shown_by: "a.js:1", learnt: "a", settled };
      const direction = goes_on_at ? "retry" : replan || blames ? "replan" : "ask";
      const options = ["a", "b"].map((option) => ({ option, follows: "c", goes_on_at: on(places) }));
      const fields = {
        ...{ ...told, direction, goes_on_at, different: goes_on_at && "another way" },
        check_wrong: replan ? { check, what: "a", right: "b" } : null,
        run_at_fault: blames
          ? [{ run: on(done), breaks: [...broken.shown, ...broken.unsure], defect: "a" }]
          : null,
        question: direction === "ask" ? { ask: "a", options, advice: "b" } : null,
      };
      return { ...{ outcome: "done", reason: "", question: null, statements: [] }, fields };
    }
    case "review-analysis":
      return bad ? refused(["findings", "cause", "objective", "solution"]) : PASS;
    case "review-roadmap":
      return bad ? refused(["roadmap"]) : PASS;
    case "observation":
      return { ...EXAMPLES.observation, fields: { answers: [], to_try: [] } };
    case "review-observation": {
      if (bad) return refused(["to_try"]);
      const { failures = [], done = [] } = closingSeen(now, resultsOf(now)) ?? {};
      const fault = { run: on([...done]) || null, breaks: failures, defect: "a" };
      return { ...PASS, fields: { run_at_fault: failures.length > 0 ? [fault] : [] } };
    }
    case "review-request":
      return bad ? refused(["roadmap"]) : PASS;
    case "retrospective":
    case "knowledge":
      return {
        ...NOTHING_LEARNT,
        fields: {
          operations: [
            {
              ...{
                id: "P1",
                do: "add",
                family: "architecture",
                type: "Fact",
                title: "One file holds the total",
              },
              ...{
                description: "Read first.",
                text: "One file.",
                sources: [{ resource: "repo:src/total.js", quote: "total" }],
              },
            },
          ],
        },
      };
    case "review-knowledge":
      // A finding on no operation refuses them all.
      return bad ? refused(["retrospective"]) : PASS;
    default:
      return STEPS[activity] ?? {};
  }
}

interface Game {
  readonly full: boolean;
  /** The first verification of r02 finds a test that r01 broke. */
  readonly late?: boolean;
  /** The needs of r02 hold two results. */
  readonly cut?: boolean;
  /** The plan of its full run holds what cannot be undone. */
  readonly acts?: boolean;
  /** How often each thing goes wrong, from never to always. */
  readonly wrong: Readonly<
    Record<
      "form" | "reader" | "red" | "earlier" | "check" | "back" | "harness" | "files" | "hook" | "unfit",
      number
    >
  >;
}

const ACTS: { readonly [A in Activity]?: object } = {
  ...planWithAction(),
  roadmap: {
    ...roadmap,
    statements: [
      ...roadmap.statements.map((one) => ({ ...one, run_form: "full", not_light: "it ends so" })),
      ...["r01", "r02"].map((run, at) => ({ ...I1, id: `I${at + 1}`, from: [run] })),
    ],
  },
};
type Accepted = LineOf<"accepted">["result"];

/** What the engine and the agents would write for this action. */
const worldOf =
  ({ full, late, acts, cut, wrong }: Game, chance: () => number): World =>
  (action, now) => {
    const is = (what: keyof Game["wrong"]) => chance() < wrong[what];
    switch (action.do) {
      case "ask": {
        const { question, options } = action.line;
        // Whoever answers "go on" for ever never ends: that is theirs.
        const first = now.questions < 2 && chance() < 0.5 ? options[0] : options.at(-1);
        const any = options[Math.floor(chance() ** 2 * options.length)];
        const taken = action.line.cause === "undo" ? any : first;
        return [
          { ...action.line, files: "x" },
          { kind: "question-closed", question, option: taken?.id ?? "", words: null, by: "typed" },
          { ...exampleOf("resumed"), after: "answer" },
        ];
      }
      case "commit": {
        if (now.what !== "run" || !is("hook")) return [action.line];
        return [action.line, afterHook(now.reformatted || chance() < 0.5 ? "refuses" : "reformats")];
      }
      case "put-back":
        return [PUT_BACK];
      case "set-aside":
        return [{ ...exampleOf("set-aside"), run: (now.what === "run" && now.within?.run) || "" }];
      case "take-again": {
        const run = (now.what === "wave" && now.waiting?.run.within?.run) || "";
        return [{ ...exampleOf("taken-again"), run, ...(is("unfit") ? { unfit: "both changed a.js" } : {}) }];
      }
      case "learn":
        return [{ kind: "knowledge-changed", applied: [], dropped: [], files: "x" }];
      case "command": {
        const { tests, command } = action;
        const seen = is("check") ? [] : [command.id];
        return [
          { kind: "tests-started", tests, scope: "command", names: [command.id], restore: "x" },
          { ...exampleOf("tests-ended"), tests, command: true, seen, problem: null },
        ];
      }
      case "plan-action": {
        const { do: _, ...said } = action;
        return [
          { kind: "action-started", ...said, restore: "x" },
          { ...exampleOf("action-ended"), exit: is("check") ? 1 : 0 },
        ];
      }
      case "launch": {
        const { launch, activity, attempt, why } = action;
        const may_change = ["task", "light-work"].includes(activity);
        const ended = is("harness") ? "unavailable" : is("form") ? "no-result" : "answered";
        return [
          { ...exampleOf("launch-started"), launch, activity, attempt, why, may_change },
          { ...exampleOf("launch-ended"), launch, ended, tools_refused: [] },
        ];
      }
      case "compare": {
        const code = now.launch?.started.may_change ?? false;
        const files = Array.from({ length: is("files") ? 6 : 1 }, (_, index) => `src/${index}.js`);
        const of = (all: readonly string[]) => all.map((path) => ({ path, how: "changed" as const }));
        const seen = { files: of(code ? files : []), count: code ? files.length : 0 };
        return [{ ...exampleOf("changed"), launch: action.launch, ...seen }];
      }
      case "judge": {
        const { launch, activity } = action;
        const passed = !is("form");
        const judged = { ...exampleOf("judged"), launches: [launch], passed, errors: passed ? [] : ["x"] };
        if (passed && is("back")) return [{ ...judged, passed: true, instead: "I cannot" }];
        const several = cut && activity === "needs" && now.what === "run" && now.within?.run === "r02";
        const mine = several ? SEVERAL : acts && !is("reader") ? ACTS[activity] : undefined;
        const result = (mine ?? answerOf(activity, now, full, chance, is("reader"))) as Accepted;
        if (activity === "diagnosis") mustBeRight(result, now);
        // Cut between the two lines, it is judged again, and written once (EN-37).
        const once = now.launch?.judged ? [] : [judged];
        return passed ? [...once, { kind: "accepted", launch, activity, result }] : once;
      }
      case "test": {
        const { tests, scope, names } = action;
        const within = now.what === "run" ? now.within : null;
        const found = late && within?.run === "r02" && now.what === "run" && now.directions.length === 0;
        const red = now.known && scope === "complete" && (is("red") || found);
        // Seen in a copy, once a run is done; if none may be added, it counts against nobody.
        const earlier = red && within?.before.some((one) => one.state === "done") && (is("earlier") || found);
        const may = within?.may_add ?? false;
        const problem = red && (may || !earlier) ? "tests are red: a" : null;
        const names_red = chance() > 0.2 ? { earlier: ["a"] } : { unsure: ["a"] };
        const before = earlier && { before: { red: may ? [] : ["a"], green: [], ...names_red } };
        const first = now.known ? {} : { known: { red: ["old"], unstable: [] } };
        return [
          { kind: "tests-started", tests, scope, names: [...names], restore: "x" },
          {
            ...exampleOf("tests-ended"),
            ...{ tests, seen: names.filter(() => scope === "sample" || !is("check")), problem },
            ...(scope === "complete" ? first : {}),
            ...(before || {}),
          },
        ];
      }
      case "look-up": {
        const closing = now.state === "closing";
        const answer = closing ? (is("check") ? "no" : "yes") : is("check") ? "already-true" : "not-yet";
        return [{ kind: "checked", check: action.check.id, answer, proof: "test: x" }];
      }
    }
  };

/** What chance says is what the script would accept. */
function mustBeRight(result: object, now: State): void {
  const said = judge("diagnosis", result, resultsOf(now), NOWHERE);
  assert.ok("returned" in said, JSON.stringify(said));
}

/** Plays the game from these lines, that it adds to, to its end. */
function play(what: "run" | "wave", game: Game, chance: () => number, lines: Line[] = []): State {
  if (lines.length === 0) lines.push(lineAt(1, { ...exampleOf("created"), what }));
  return playIn(lines, worldOf(game, chance), what === "run" ? 45 : 130);
}

/** What a game has accepted, and the states that it went through: the same, whatever the stops. */
const gist = (lines: readonly Line[]) => ({
  accepted: lines.flatMap((one) => (one.kind === "accepted" ? [one.activity] : [])),
  states: lines.flatMap((one) =>
    one.kind === "state" ? [[one.of, one.run, one.to, one.phase, one.why]] : [],
  ),
});

/** All goes well. */
const NEVER = {
  ...{ form: 0, reader: 0, red: 0, earlier: 0, unfit: 0, check: 0, back: 0, harness: 0, files: 0, hook: 0 },
};

test("DR-12 EN-32 cut after any line of the journal, a game goes on to the same end", () => {
  for (const [what, full, late = false, several = false] of [
    ["run", true],
    ["run", false],
    ["wave", false],
    ["wave", false, true],
    ["wave", false, false, true],
  ] as const) {
    const game = { full, late, cut: several, wrong: NEVER };
    const never = () => 0.99;
    const whole: Line[] = [];
    play(what, game, never, whole);
    assert.equal(late, JSON.stringify(gist(whole)).includes("fix1"));
    assert.equal(several, JSON.stringify(gist(whole)).includes("r02b"));
    // What comes before is the game before this one.
    const from = whole.findIndex(
      (one) => one.kind === "state" && (one.why === "broken-before" || (several && one.run === "r02")),
    );
    // What comes once its parts have begun is that of any run.
    const until = several
      ? whole.findIndex((one) => one.kind === "state" && one.run === "r02b") + 2
      : whole.length;
    for (let at = late || several ? from : 1; at < until; at += 1) {
      const before = stateAfter(whole.slice(0, at));
      if (!before || isOver(before)) continue;
      const after = lineAt(at + 1, exampleOf("resumed"));
      const cut = [...whole.slice(0, at), after];
      play(what, game, never, cut);
      assert.deepEqual(gist(cut), gist(whole), `${what}, cut after line ${at}: ${whole[at - 1]?.kind}`);
    }
  }
});

test("CG-65 DR-12 whatever fails, and whatever stops, no action is run more often than the human said yes", () => {
  let [most, cuts, waves] = [0, 0, 0];
  for (let seed = 1; seed <= 150; seed += 1) {
    // One in four is a wave, two runs of which end with the same action.
    const what = seed % 4 === 0 ? "wave" : "run";
    const chance = chances(seed);
    const world = worldOf({ full: true, acts: true, wrong: { ...NEVER, check: 0.15, hook: 0.3 } }, chance);
    const lines: Line[] = [lineAt(1, { ...exampleOf("created"), what })];
    // Cut after any line of any action, but for a question: it waits.
    const stops: World = (action, now, all) => {
      const whole = world(action, now, all);
      if (action.do === "ask" || chance() > (action.do === "plan-action" ? 0.6 : 0.05)) return whole;
      const kept = whole.slice(0, Math.floor(chance() * (whole.length + 1)));
      if (isOver(stateAfter([...all, ...kept.map((one, at) => lineAt(all.length + 1 + at, one))]) ?? now))
        return whole;
      if (kept.at(-1)?.kind === "action-started") cuts += 1;
      return [...kept, exampleOf("resumed")];
    };
    assert.ok(isOver(playIn(lines, stops, 200)), `seed ${seed}`);
    // A yes said for a run is for it alone.
    const left = new Map<string, number>();
    let [mine, of, times] = ["", "", 0];
    for (const one of lines) {
      if (one.kind === "state" && one.run) mine = one.run;
      if (one.kind === "question-opened") of = one.run ?? "";
      if (one.kind === "question-closed" && ["yes", "again"].includes(one.option))
        left.set(of, (left.get(of) ?? 0) + 1);
      if (one.kind !== "action-started") continue;
      times += 1;
      left.set(mine, (left.get(mine) ?? 0) - 1);
      assert.ok((left.get(mine) ?? 0) >= 0, `seed ${seed}: run once too often for ${mine || "the run"}`);
    }
    most = Math.max(most, times);
    if (what === "wave") waves += times;
  }
  assert.ok(most > 1 && cuts > 5 && waves > 2, `${most} executions, ${cuts} cuts, ${waves} in waves`);
});

const HOW_OFTEN = [0, 0, 0.1, 0.4, 1];
for (const [what, games] of [
  ["run", 300],
  ["wave", 60],
] as const)
  test(`CG-40 SC-05 a ${what} whose agents fail by chance, or always: it ends, and only accepted work is committed`, () => {
    const ends = new Map<string, number>();
    const saw = new Set<string>();
    for (let seed = 1; seed <= games; seed += 1) {
      const chance = chances(seed);
      const often = (most = 1) => (HOW_OFTEN[Math.floor(chance() * HOW_OFTEN.length)] ?? 0) * most;
      const wrong = {
        ...{ form: often(0.5), reader: often(), red: often(), check: often() },
        ...{ back: often(0.2), harness: often(0.05), files: often(), hook: often() },
        ...{ earlier: often(), unfit: often() },
      };
      const game = { full: chance() < 0.5, late: chance() < 0.5, cut: seed % 3 === 0, wrong };
      try {
        const lines: Line[] = [];
        const state = play(what, game, chance, lines);
        for (const one of lines) {
          if (one.kind === "state" && one.to === "split") saw.add("split");
          if (one.kind === "taken-again") saw.add(one.unfit ? "unfit" : "fits");
        }
        if (state.what === "wave" && state.runs.some((one) => one.left_red.length > 0)) saw.add("left red");
        assert.ok(isOver(state));
        const end = state.what === "run" ? state.state : `${state.result}`;
        ends.set(end, (ends.get(end) ?? 0) + 1);
      } catch (error) {
        throw new Error(`seed ${seed}, ${JSON.stringify(game)}`, { cause: error });
      }
    }
    // Chance has seen both.
    const both = what === "run" ? ["done", "given-up"] : ["reached", "partly", "not-reached"];
    assert.deepEqual([...ends.keys()].sort(), both.sort());
    // WV-66: runs that waited, and what may come of it.
    assert.deepEqual([...saw].sort(), what === "run" ? [] : ["fits", "left red", "split", "unfit"]);
  });

/**
 * Runs that break tests, in files that they say to know, and passes that see some of them. What is broken here is known
 * by the game alone; at the end, a person must be told of all of it.
 */
function errorsGame(chance: () => number) {
  const often = [0.1, 0.5, 1][Math.floor(chance() * 3)] ?? 1;
  /** Each test broken, by the run that did it; those of the run that waits are away with its work. */
  const broken = new Map<string, string>();
  /** Those that a pass has shown red: nobody repairs what nobody has seen. */
  const shown = new Set<string>();
  const longest_ms = chance() * 20_000;
  let away: [string, string][] = [];
  let count = 0;
  const base = worldOf({ full: false, wrong: NEVER }, chance);
  const world: World = (action, now, lines) => {
    const run = now.what === "run" ? (now.within?.run ?? "") : "";
    const drop = (which: (by: string, name: string) => boolean) => {
      const gone = [...broken].filter(([name, by]) => which(by, name));
      for (const [name] of gone) broken.delete(name);
      return gone;
    };
    if (action.do === "put-back") drop((by) => by === run);
    if (action.do === "set-aside") away = drop((by) => by === run);
    if (action.do === "take-again") for (const [name, by] of away) broken.set(name, by);
    const said = base(action, now, lines);
    if (action.do === "launch") {
      if (["task", "light-work"].includes(action.activity)) {
        // One that is added repairs what the others broke; a repair, what was seen of its own.
        drop((by, name) => shown.has(name) && run.startsWith("fix") === (by !== run));
        count += 1;
        if (chance() < often) broken.set(`t${count}`, run);
      }
      const duration_ms = Math.floor(chance() * longest_ms);
      return said.map((one) =>
        one.kind === "launch-ended" ? { ...one, figures: { ...one.figures, duration_ms } } : one,
      );
    }
    if (action.do !== "test" || !["complete", "partial"].includes(action.scope)) return said;
    const { scope } = action;
    const known = now.known ?? { red: [], unstable: [] };
    const red = [...broken].filter(
      ([name]) => !known.red.includes(name) && (scope === "complete" || chance() < 0.3),
    );
    for (const [name] of red) shown.add(name);
    const names = (which: typeof red) => which.map(([name]) => name);
    const earlier = now.what === "run" ? names(red.filter(([, by]) => by !== run)) : [];
    const joined = now.what === "run" && now.within?.may_add ? [] : earlier;
    const newly = names(red).filter((name) => !joined.includes(name));
    const missed = scope === "complete" ? missedBy(now, newly, earlier) : [];
    const more = {
      ...(newly.length > 0 ? { newly, problem: `tests are red: ${newly.join(", ")}` } : { problem: null }),
      ...(earlier.length > 0 ? { before: { red: joined, green: [], earlier } } : {}),
      ...missedSeen(missed),
    };
    return said.map((one) => (one.kind === "tests-ended" ? { ...one, ...more } : one));
  };
  return { world, broken };
}

test("CG-A3 CG-AB S-49 with partial passes, no error stays without a run, a need or a line of the page, whatever chance plays", () => {
  const saw = new Set<string>();
  const example = exampleOf("created");
  const test = example.settings.test.map(({ share: _, ...one }) => one);
  for (let seed = 1; seed <= 60; seed += 1) {
    const { world, broken } = errorsGame(chances(seed));
    const settings = { ...example.settings, test };
    const lines = [lineAt(1, { ...example, what: "wave", settings })];
    const state = playIn(lines, world, 130);
    const page = everyPage(lines, state, resultsOf).get("wave.md") ?? "";
    const owes = /A complete pass of the tests is owed/.test(page);
    for (const name of broken.keys())
      assert.ok(owes || new RegExp(`\\b${name}\\b`).test(page), `seed ${seed}: ${name} is told nowhere`);
    if (owes) saw.add("owed");
    if (broken.size === 0) saw.add("none left");
    for (const one of lines) {
      if (one.kind === "tests-started" && one.scope === "partial") saw.add("partial");
      if (one.kind === "tests-ended" && one.missed) saw.add("missed");
      if (one.kind === "statement-written" && one.statement.type === "r") saw.add("run added");
    }
  }
  assert.deepEqual([...saw].sort(), ["missed", "none left", "owed", "partial", "run added"]);
});
