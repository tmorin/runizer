import assert from "node:assert/strict";
import { test } from "node:test";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import {
  type Action,
  type Activity,
  decide,
  isOver,
  judge,
  type Line,
  type LineContent,
  type LineOf,
  moving,
  type Run,
  type State,
  stateAfter,
} from "../../src/domain/index.ts";
import { resultsOf } from "../../src/engine/work.ts";
import { exampleOf } from "../tools/lines.ts";
import { needs, PLAN_OF_RUN, READ, task, verdict, work } from "../tools/results.ts";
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
      const { places = [], open = [], may_replan = false } = stuck ?? {};
      const check = asked?.statements.K[0]?.id;
      const replan = may_replan && check !== undefined && chance() < 0.3;
      const goes_on_at = bad || replan ? null : on(places);
      const how = goes_on_at === "verification" || chance() < 0.5 ? "closed" : "upheld";
      const settled = open.map(({ id }) => ({ finding: id, how, why: "seen" }));
      const told = { shown_by: "a.js:1", learnt: "a", settled };
      const direction = goes_on_at ? "retry" : replan ? "replan" : "ask";
      const options = ["a", "b"].map((option) => ({ option, follows: "c", goes_on_at: on(places) }));
      const fields = {
        ...{ ...told, direction, goes_on_at, different: goes_on_at && "another way" },
        check_wrong: replan ? { check, what: "a", right: "b" } : null,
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
    case "review-observation":
      return bad ? refused(["observation"]) : PASS;
    default:
      return STEPS[activity] ?? {};
  }
}

interface Game {
  readonly full: boolean;
  /** How often each thing goes wrong, from never to always. */
  readonly wrong: Readonly<
    Record<"form" | "reader" | "red" | "check" | "back" | "harness" | "files", number>
  >;
}

/** What the engine and the agents would write for this action. */
function lineOf(action: Action, now: State, chance: () => number, { full, wrong }: Game): LineContent[] {
  const is = (what: keyof Game["wrong"]) => chance() < wrong[what];
  switch (action.do) {
    case "write":
      return [action.line];
    case "pause":
      return [
        { ...exampleOf("paused"), reason: action.reason, text: action.text },
        { ...exampleOf("resumed"), after: "pause" },
      ];
    case "ask": {
      const { question, options } = action.line;
      // Whoever answers "go on" for ever never ends: that is theirs.
      const taken = now.questions < 2 && chance() < 0.5 ? options[0] : options.at(-1);
      return [
        { ...action.line, files: "x" },
        { kind: "question-closed", question, option: taken?.id ?? "", words: null, by: "typed" },
        { ...exampleOf("resumed"), after: "answer" },
      ];
    }
    case "branch":
      return [action.line];
    case "commit":
      return [action.line];
    case "begin":
      return [{ ...exampleOf("state"), run: action.run, commit: "c1", why: "its-turn" } as LineOf<"state">];
    case "put-back":
      return [{ kind: "noted", what: "put-back", text: "put back" } as LineContent];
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
      const result = answerOf(activity, now, full, chance, is("reader")) as LineOf<"accepted">["result"];
      if (activity === "diagnosis") mustBeRight(result, now);
      // Cut between the two lines, it is judged again, and written once (EN-37).
      const once = now.launch?.judged ? [] : [judged];
      return passed ? [...once, { kind: "accepted", launch, activity, result }] : once;
    }
    case "test": {
      const { tests, scope, names } = action;
      const problem = now.known && scope === "complete" && is("red") ? "tests are red: a" : null;
      const first = now.known ? {} : { known: { red: ["old"], unstable: [] } };
      return [
        { kind: "tests-started", tests, scope, names: [...names], restore: "x" },
        {
          ...exampleOf("tests-ended"),
          ...{ tests, seen: names.filter(() => scope === "sample" || !is("check")), problem },
          ...(scope === "complete" ? first : {}),
        },
      ];
    }
    case "look-up": {
      const closing = now.state === "closing";
      const answer = closing ? (is("check") ? "no" : "yes") : is("check") ? "already-true" : "not-yet";
      return [{ kind: "checked", check: action.check.id, answer, proof: "test: x" }];
    }
  }
}

/** What chance says is what the script would accept. */
function mustBeRight(result: object, now: State): void {
  const said = judge("diagnosis", result, resultsOf(now), null as never);
  assert.ok("returned" in said, JSON.stringify(said));
}

/** Nothing of a run is committed unless its last reader, after its last change, had nothing against it. */
function mustBeAccepted(run: Run): void {
  const { complete, checks } = run;
  assert.equal(run.accepted.verification?.result["outcome"], "pass");
  assert.equal(complete?.problem, null);
  for (const { id } of resultsOf(run).needs?.statements.K ?? [])
    assert.ok(["yes", "already-true"].includes(checks[id] ?? ""), `${id}: ${checks[id]}`);
}

/** Plays the game from these lines, that it adds to, to its end. */
function play(what: "run" | "wave", game: Game, chance: () => number, lines: Line[] = []): State {
  const add = (one: LineContent) =>
    lines.push({ n: lines.length + 1, at: "2026-12-27T10:00:00.000Z", ...one } as Line);
  if (lines.length === 0) add({ ...exampleOf("created"), what });
  for (;;) {
    const state = stateAfter(lines);
    assert.ok(state);
    const action = decide(state, resultsOf);
    if (!action) return state;
    assert.ok(
      state.launches <= (what === "run" ? 45 : 70) + 40 * state.questions,
      `${state.launches} launches, ${state.questions} questions`,
    );
    const now = moving(state);
    if (action.do === "commit" && now.what === "run") mustBeAccepted(now);
    for (const one of lineOf(action, now, chance, game)) add(one);
  }
}

/** What a game has accepted, and the states that it went through: the same, whatever the stops. */
const gist = (lines: readonly Line[]) => ({
  accepted: lines.flatMap((one) => (one.kind === "accepted" ? [one.activity] : [])),
  states: lines.flatMap((one) => (one.kind === "state" ? [[one.of, one.to, one.phase, one.why]] : [])),
});

test("DR-12 EN-32 cut after any line of the journal, a game goes on to the same end", () => {
  const right = { form: 0, reader: 0, red: 0, check: 0, back: 0, harness: 0, files: 0 };
  for (const [what, full] of [
    ["run", true],
    ["run", false],
    ["wave", false],
  ] as const) {
    const game = { full, wrong: right };
    const never = () => 0.99;
    const whole: Line[] = [];
    play(what, game, never, whole);
    for (let at = 1; at < whole.length; at += 1) {
      const before = stateAfter(whole.slice(0, at));
      if (!before || isOver(before)) continue;
      const after = { n: at + 1, at: "2026-12-27T10:00:00.000Z", ...exampleOf("resumed") } as Line;
      const cut = [...whole.slice(0, at), after];
      play(what, game, never, cut);
      assert.deepEqual(gist(cut), gist(whole), `${what}, cut after line ${at}: ${whole[at - 1]?.kind}`);
    }
  }
});

const HOW_OFTEN = [0, 0, 0.1, 0.4, 1];
for (const [what, games] of [
  ["run", 300],
  ["wave", 60],
] as const)
  test(`CG-40 SC-05 a ${what} whose agents fail by chance, or always: it ends, and only accepted work is committed`, () => {
    const ends = new Map<string, number>();
    for (let seed = 1; seed <= games; seed += 1) {
      const chance = chances(seed);
      const often = (most = 1) => (HOW_OFTEN[Math.floor(chance() * HOW_OFTEN.length)] ?? 0) * most;
      const wrong = {
        ...{ form: often(0.5), reader: often(), red: often(), check: often() },
        ...{ back: often(0.2), harness: often(0.05), files: often() },
      };
      const game = { full: chance() < 0.5, wrong };
      try {
        const state = play(what, game, chance);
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
  });
