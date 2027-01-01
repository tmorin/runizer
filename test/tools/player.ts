// Plays a work in memory, from its first line to its end: the script decides and judges, as in the engine; what the agents, the
// tests and the human do comes from the test. No process, no file.
import assert from "node:assert/strict";
import {
  type Action,
  type Activity,
  answersIn,
  closingSeen,
  decide,
  type Item,
  isAsking,
  isOver,
  itemOf,
  judge,
  type Line,
  type LineContent,
  type LineOf,
  lastSeen,
  missedBy,
  missedSeen,
  moving,
  nameOf,
  newlyRed,
  type Results,
  type Run,
  resultsOf,
  type State,
  saidBy,
  sampleOf,
  stateAfter,
  type TestsSeen,
  whyNotGreen,
  workOf,
} from "../../src/domain/index.ts";
import { everyPage } from "../../src/engine/end.ts";
import { awaited, ending, followed } from "../../src/report/index.ts";
import { type Answer, learns, NOTHING_LEARNT } from "./false-claude.ts";
import { exampleOf } from "./lines.ts";

const AT = "2026-12-27T10:00:00.000Z";
export const lineAt = (n: number, one: LineContent) => ({ n, at: AT, ...one }) as Line;

/** The actions whose lines depend on something else than the script. */
type Outside =
  | (
      | "commit"
      | "learn"
      | "launch"
      | "compare"
      | "judge"
      | "test"
      | "command"
      | "look-up"
      | "ask"
      | "put-back"
      | "plan-action"
    )
  | ("set-aside" | "take-again");
type Of<K extends Action["do"]> = Extract<Action, { do: K }>;
export type World = (action: Of<Outside>, now: State, lines: readonly Line[]) => readonly LineContent[];

/** What a hook of the project makes of a commit: refused, or its files in another form (RN-72). */
export const afterHook = (did: "refuses" | "reformats"): LineContent => ({
  ...{ kind: "state", of: "run", from: "done", to: "running", after: "x" },
  ...(did === "refuses"
    ? { phase: "diagnosis", why: "commit-refused", subject: "the project refuses the commit" }
    : { phase: "verification", why: "reformatted-by-hook", subject: "a hook changed at the commit: a.js" }),
});

export const PUT_BACK: LineContent = {
  kind: "noted",
  what: "put-back",
  text: "put back",
  kept: "refs/runizer/x",
};

/** Nothing of a run is committed unless its last reader, after its last change, had nothing against it. */
function mustBeAccepted(run: Run): void {
  const { checks } = run;
  assert.equal(run.accepted.verification?.result["outcome"], "pass");
  assert.equal(lastSeen(run)?.problem, null);
  for (const { id } of resultsOf(run).needs?.statements.K ?? [])
    assert.ok(["yes", "already-true"].includes(checks[id] ?? ""), `${id}: ${checks[id]}`);
}

/** Plays from these lines, that it adds to, to the end. `most`: how many launches it may take, a question asked giving more. */
export function play(lines: Line[], world: World, most: number): State {
  for (;;) {
    const state = stateAfter(lines);
    assert.ok(state);
    const action = decide(state, resultsOf);
    if (!action) return state;
    assert.ok(
      state.launches <= most + 40 * state.questions,
      `${state.launches} launches, ${state.questions} questions`,
    );
    assert.ok(lines.length < 2_000, `it turns round: ${action.do}`);
    const now = moving(state);
    if (action.do === "commit" && now.what === "run") mustBeAccepted(now);
    for (const one of linesOf(action, now, lines, world)) lines.push(lineAt(lines.length + 1, one));
  }
}

function linesOf(action: Action, now: State, lines: readonly Line[], world: World): readonly LineContent[] {
  switch (action.do) {
    case "write":
    case "branch":
      return [action.line];
    case "pause":
      return [
        { ...exampleOf("paused"), reason: action.reason, text: action.text },
        { ...exampleOf("resumed"), after: "pause" },
      ];
    case "begin":
      return [{ ...exampleOf("state"), run: action.run, commit: "c1", why: "its-turn" } as LineOf<"state">];
    default:
      return world(action, now, lines);
  }
}

/** The project of the stories, as `Project` makes it. */
const AT_START: Readonly<Record<string, string>> = {
  "src/total.js": "export const total = (prices) => prices.reduce((sum, price) => sum + price, 0);\n",
  "test/total.test.js": 'test("total of nothing")\ntest("total of one price")\n',
};
/** `red`: the tests that fail once its files are written. Nothing else is run: a test is a name in a file of tests. */
export type Told = Answer & {
  readonly red?: readonly string[];
  readonly cost?: number;
  readonly silent?: boolean;
  readonly tools_refused?: LineOf<"launch-ended">["tools_refused"];
};

export interface Played {
  readonly lines: readonly Line[];
  /** All its pages, by their names. */
  readonly pages: ReadonlyMap<string, string>;
  /** What the human reads on the screen, down to the end. */
  readonly said: string;
  /** What each launch was given to start from. */
  readonly launches: readonly {
    readonly activity: Activity;
    readonly attempt: number;
    readonly now: State;
    readonly results: Results;
  }[];
  /** `activity attempt`, one for each launch. */
  readonly launched: readonly string[];
  /** Why the script refused what a launch gave. */
  readonly errors: readonly string[];
}

interface Late {
  readonly earlier?: readonly string[];
  readonly unsure?: readonly string[];
}
interface Game {
  readonly what?: "run" | "wave";
  readonly need?: string;
  readonly profile?: "LOW" | "HIGH";
  /** Nobody gave the test command: agents look for it. */
  readonly untold?: boolean;
  /** What is wrong in the first pass of a test command. */
  readonly broken?: Partial<TestsSeen>;
  /** What the settings say of what cannot be undone. */
  readonly actions?: LineOf<"created">["settings"]["actions"];
  /** A limit of cost, and the new totals given when it is reached; then it is given up. */
  readonly limit?: number;
  readonly raised?: readonly string[];
  /** The options taken at the other questions, one after the other; then it is given up. */
  readonly takes?: readonly string[];
  /** The file of `out/`, outside the project, that is there each time what cannot be undone was done, by the script or by hand;
   * after it, with `-`, one that is there no more. */
  readonly gives?: readonly string[];
  /** One that is there from the start. */
  readonly there?: string;
  /** How each execution of it ends; then, well. `cut`: nothing says it. */
  readonly exits?: readonly (number | null | "cut")[];
  /** What the hook does at each commit of the run, one after the other; then it lets it be. */
  readonly hooks?: readonly ("refuses" | "reformats")[];
  /** What each verification of r02 finds red, one after the other: tests that a copy shows broken by a run done before, or that
   * no copy could look at. They stay so until a run writes files. */
  readonly late?: readonly Late[];
  /** The items of its knowledge. */
  readonly items?: readonly Pick<Item, "id" | "verified">[];
  /** How long a launch works, in seconds, and all the tests: without them, all are run each time. */
  readonly clock?: { readonly launch: number; readonly tests: number; readonly share?: number };
  /** The last work of this folder has left a pass of them, on other files or on the same ones. */
  readonly remembers?: boolean | "same";
}
/**
 * The agents answer one launch after the other, as in a story: a launch without an answer gives no result.
 */
export function played(
  {
    what = "run",
    need = "The total is wrong",
    profile = "LOW",
    untold,
    broken,
    actions,
    limit,
    raised = [],
    takes = [],
    items = [],
    hooks = [],
    gives = [],
    there,
    exits = [],
    late = [],
    clock,
    remembers,
  }: Game,
  ...told: readonly Told[]
): Played {
  const example = exampleOf("created");
  const { settings } = example;
  const { share: always, ...suite } = settings.test[0] ?? assert.fail();
  const share = clock ? clock.share : always;
  const test = untold ? [] : [{ ...suite, ...(share ? { share } : {}) }];
  const lasts_ms = clock ? clock.tests * 1000 : 0;
  const files = remembers === "same" ? example.files : "other";
  const left = { files, duration_ms: lasts_ms, passed: 2, failed: 0, worked_ms: 0 };
  const created: LineContent = {
    ...example,
    what,
    need,
    settings: { ...settings, profile, test, cost: limit ?? null, ...(actions ? { actions } : {}) },
    ...(remembers
      ? { tests: { ...left, samples: ["total of nothing"], known: { red: [], unstable: [] } } }
      : {}),
  };
  const lines: Line[] = [lineAt(1, created)];
  const launches: Played["launches"][number][] = [];
  const passes = new Map<string, ReturnType<typeof pass>>();
  const asked: string[] = [];
  const totals = [...raised];
  const options = [...takes];
  const does = [...hooks];
  const made = [...gives];
  const ends = [...exits];
  const isMade = () => {
    const [more = "", less] = (made.shift() ?? "").split(" -");
    const files = [...now_there.files].filter(([path]) => path !== less);
    now_there = { ...now_there, files: new Map([...files, [more, ""]]) };
  };
  const finds = [...late];
  let found: Late = {};
  let now_there = {
    files: new Map(Object.entries({ ...AT_START, ...(there ? { [there]: "" } : {}) })),
    red: [] as readonly string[],
  };
  /** As the code of the run found it. */
  let before = now_there;
  let last: Told = {};
  /** The work of the run that waits, and what it was made on. */
  let waits = { mine: before, base: before };

  const names = () =>
    [...now_there.files].flatMap(([path, text]) =>
      path.startsWith("test/") ? [...text.matchAll(/^test\("([^"]+)"/gm)].map((one) => one[1] ?? "") : [],
    );
  const pass = () => ({
    passed: names().filter((one) => !now_there.red.includes(one)),
    failed: names().filter((one) => now_there.red.includes(one)),
    words: "",
  });

  passes.set("P0", pass());

  const world: World = (action, now, all) => {
    switch (action.do) {
      case "commit": {
        const did = now.what === "run" ? does.shift() : undefined;
        return [action.line, ...(did ? [afterHook(did)] : [])];
      }
      case "launch": {
        const { launch, activity, attempt, why } = action;
        // A retrospective, or the knowledge of a closing, that nobody tells learns nothing, and is not counted.
        const next = told[launches.length] ?? {};
        if (["retrospective", "knowledge"].includes(activity) && !learns(next.result))
          last = { result: NOTHING_LEARNT, cost: 0 };
        else {
          launches.push({ activity, attempt, now, results: resultsOf(now) });
          last = next;
        }
        const may_change = activity === "task" || activity === "light-work";
        if (may_change && now.what === "run" && !now.began) before = now_there;
        if (may_change && last.files && !last.silent) {
          const files = new Map(now_there.files);
          for (const [path, text] of Object.entries(last.files))
            if (text === null) files.delete(path);
            else files.set(path, text);
          now_there = { files, red: last.red ?? [] };
        }
        const said = last.status ? "unavailable" : last.result === undefined ? "no-result" : "answered";
        const ended = last.silent ? "stopped" : said;
        return [
          { ...exampleOf("launch-started"), launch, activity, attempt, why, may_change },
          {
            ...{ ...exampleOf("launch-ended"), launch, ended, tools_refused: last.tools_refused ?? [] },
            figures: {
              duration_ms: (clock?.launch ?? 0) * 1000,
              tokens: {},
              ...(last.cost === undefined ? {} : { cost_usd: last.cost }),
            },
          },
        ];
      }
      case "compare": {
        const code = now.launch?.started.may_change ?? false;
        const old = before.files;
        // What a silent one wrote is put back, and is in no file afterwards.
        const files = last.silent ? new Map([...old, ...Object.entries(last.files ?? {})]) : now_there.files;
        const how = (path: string) => (!old.has(path) ? "added" : files.has(path) ? "changed" : "removed");
        const changed = (code ? [...new Set([...files.keys(), ...old.keys()])] : [])
          .filter((path) => files.get(path) !== old.get(path))
          .map((path) => ({ path, how: how(path) }) as const);
        return [
          {
            ...exampleOf("changed"),
            launch: action.launch,
            files: changed,
            count: changed.length,
            after: [...now_there.files]
              .filter(([path]) => !path.startsWith("out/"))
              .toSorted()
              .join(),
            undone: Boolean(last.silent),
            saved: null,
          },
        ];
      }
      case "judge": {
        const { launch, activity } = action;
        const said = judge(activity, last.result, resultsOf(now), {
          need,
          textOf: (path) => now_there.files.get(path),
          answers: answersIn(all),
          known: now.known,
          closed: () => false,
          items,
          closing: closingSeen(now, resultsOf(now)),
        });
        const errors = "errors" in said ? said.errors : [];
        const instead = "instead" in said ? { instead: said.instead } : {};
        const judged = {
          ...exampleOf("judged"),
          launches: [launch],
          passed: errors.length === 0,
          errors,
          ...instead,
        };
        return "returned" in said
          ? [judged, { kind: "accepted", launch, activity, result: said.result }]
          : [judged];
      }
      case "test": {
        const { tests, scope, names: which } = action;
        const run = now.what === "run" ? now.within : null;
        const next = scope === "complete" && run?.run === "r02" ? finds.shift() : undefined;
        if (next) {
          found = next;
          now_there = { ...now_there, red: [...(next.earlier ?? []), ...(next.unsure ?? [])] };
        }
        const all = pass();
        // Those that it looks for: no other one is touched here.
        const touched = [...which, ...(workOf(resultsOf(now))?.fields.partial ?? []).map(nameOf)];
        const mine_only = (names: readonly string[]) => names.filter((one) => touched.includes(one));
        const seen =
          scope === "partial"
            ? { ...all, passed: mine_only(all.passed), failed: mine_only(all.failed) }
            : all;
        passes.set(tests, seen);
        const first = scope === "complete" && !now.known;
        const mine = (names: readonly string[] = []) =>
          scope !== "complete"
            ? []
            : names.filter((one) => seen.failed.includes(one) && !now.known?.red.includes(one));
        const [earlier, unsure] = [mine(found.earlier), mine(found.unsure)];
        // As the engine: one that nobody may repair joins the list.
        const joined = run?.may_add ? [] : earlier;
        const known = now.known && { ...now.known, red: [...now.known.red, ...joined] };
        const newly = ["complete", "partial"].includes(scope) && known ? newlyRed(seen.failed, known) : null;
        const missed = scope === "complete" ? missedBy(now, newly?.newly ?? [], earlier) : [];
        const looked = earlier.length + unsure.length > 0;
        const wrong = whyNotGreen({ ...{ exit: 0, reported: true }, ...seen, ...broken });
        return [
          { kind: "tests-started", tests, scope, names: [...which], restore: "x" },
          {
            ...{ ...exampleOf("tests-ended"), tests, passed: seen.passed.length, failed: seen.failed.length },
            seen: which.filter((name) => seen.passed.includes(name)),
            samples: scope === "complete" ? [sampleOf(seen.passed)] : [],
            ...(first && !wrong ? { known: { red: [], unstable: [] } } : {}),
            ...(newly ? { newly: newly.newly } : {}),
            ...missedSeen(missed),
            ...(clock ? { duration_ms: lasts_ms } : {}),
            ...(looked ? { before: { red: joined, green: [], earlier, unsure } } : {}),
            problem: !["complete", "partial"].includes(scope)
              ? null
              : now.known
                ? (newly?.why ?? null)
                : wrong,
          },
        ];
      }
      case "command": {
        const { tests, command } = action;
        // Here, a command gives what it announced once the file that it names last is there.
        const met = now_there.files.has(command.command.split(" ").at(-1) ?? "");
        const cannot = command.command.startsWith("nothing ");
        return [
          { kind: "tests-started", tests, scope: "command", names: [command.id], restore: "x" },
          {
            ...{
              ...exampleOf("tests-ended"),
              tests,
              command: true,
              passed: 0,
              failed: 0,
              seen: met ? [command.id] : [],
            },
            problem: cannot ? "cannot run" : null,
          },
        ];
      }
      case "plan-action": {
        isMade();
        const { do: _, ...said } = action;
        const exit = ends.length > 0 ? (ends.shift() ?? null) : 0;
        return [
          { kind: "action-started", ...said, restore: "x" },
          exit === "cut" ? exampleOf("resumed") : { ...exampleOf("action-ended"), exit },
        ];
      }
      case "look-up": {
        const { check, tests } = action;
        const answer = saidBy(passes.get(tests), check.name, now.state === "closing");
        return [{ kind: "checked", check: check.id, answer, proof: `test: ${check.test}` }];
      }
      case "learn": {
        const { retrospective } = resultsOf(now);
        const applied = action.undo
          ? []
          : (retrospective?.fields.operations ?? []).map((one) => ({
              op: one.id,
              do: one.do,
              item: itemOf(one),
            }));
        return [{ kind: "knowledge-changed", applied, dropped: [], files: "x" }];
      }
      case "put-back":
        // What is out of the project stays as it became.
        now_there = {
          ...before,
          files: new Map([
            ...before.files,
            ...[...now_there.files].filter(([path]) => path.startsWith("out/")),
          ]),
        };
        return [PUT_BACK];
      case "set-aside":
        waits = { mine: now_there, base: before };
        // What is red was so before it.
        now_there = { ...before, red: now_there.red };
        return [{ ...exampleOf("set-aside"), run: (now.what === "run" && now.within?.run) || "" }];
      case "take-again": {
        const { mine, base } = waits;
        const mine_only = [...new Set([...mine.files.keys(), ...base.files.keys()])].filter(
          (path) => mine.files.get(path) !== base.files.get(path),
        );
        const clash = mine_only.filter(
          (path) => ![base, mine].some(({ files }) => files.get(path) === now_there.files.get(path)),
        );
        const run = (now.what === "wave" && now.waiting?.run.within?.run) || "";
        before = now_there;
        if (clash.length > 0)
          return [{ ...exampleOf("taken-again"), run, unfit: `both changed ${clash.join(", ")}` }];
        const files = new Map(now_there.files);
        for (const path of mine_only) {
          const text = mine.files.get(path);
          if (text === undefined) files.delete(path);
          else files.set(path, text);
        }
        now_there = { files, red: now_there.red };
        return [{ ...exampleOf("taken-again"), run }];
      }
      case "ask": {
        const { question } = action.line;
        const line = { ...action.line, files: "x" };
        const waits = [...all, lineAt(all.length + 1, line)];
        const state = stateAfter(waits);
        assert.ok(state && isAsking(moving(state)));
        asked.push(awaited(state, waits));
        const limit = action.line.cause === "limit";
        const words = limit ? (totals.shift() ?? null) : null;
        const option = (limit ? words && "go-on" : options.shift()) ?? "give-up";
        if (option === "done") isMade();
        return [
          line,
          { kind: "question-closed", question, option, words, by: "typed" },
          { ...exampleOf("resumed"), after: "answer" },
        ];
      }
    }
  };
  const state = play(lines, world, 70);
  assert.ok(isOver(state));
  const shown = lines.flatMap((one) => followed(one) ?? []);
  return {
    ...{ lines, launches, pages: everyPage(lines, state, resultsOf) },
    launched: launches.map((one) => `${one.activity} ${one.attempt}`),
    said: [...shown, ...asked, ending(state, lines, null, "")].join("\n"),
    errors: lines.flatMap((one) => (one.kind === "judged" ? one.errors : [])),
  };
}
