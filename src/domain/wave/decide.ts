// What is to be done now (EN-01), for a wave or for a run alone.
import { commandsOfChecks, commandsOfFacts, judgedHarmless, seenByCommand, toTry } from "../commands.ts";
import { afterReading, READINGS } from "../document.ts";
import { shortly } from "../form.ts";
import { closes, DROPPED, dropped } from "../learn.ts";
import { type LineContent, type Place, STEPS } from "../line.ts";
import { afterLaunch, CLOSED, isOver, type LoopAction, launch, lookedAt, stopped, write } from "../loop.ts";
import { atLimit, chosen, paysTwo } from "../question.ts";
import { type Action, decide as decideRun, forbiddenIn, mayItBe } from "../run/decide.ts";
import {
  askedBy,
  type Direction,
  givenUpBy,
  orAsked,
  type Stuck,
  stillOpen,
  upTo,
  type WhereStuck,
} from "../run/direction.ts";
import { inAdvance, isSame, leavesFiles, type Run } from "../run/state.ts";
import { testsReady } from "../search.ts";
import { lookUp, seenByTest } from "../tests.ts";
import { faultsOfWaiting, repairs } from "./added.ts";
import { close } from "./closing.ts";
import { goneRuns } from "./criterion.ts";
import type { Results } from "./judge.ts";
import {
  awaited,
  isRefused,
  missing,
  moves,
  moving,
  reviewOf,
  type State,
  stepOf,
  type Wave,
  WHY_REFUSED,
} from "./state.ts";

/** The next action, or nothing: all is over. `resultsOf` gives those accepted so far, by a run or by the wave itself. */
export function decide(state: State, resultsOf: (one: State) => Results): Action | null {
  const now = moving(state);
  const action = now.what === "run" ? decideRun(now, resultsOf(now)) : decideWave(now, resultsOf(now));
  // Its knowledge only is not asked for without what pays its reader too (CG-75).
  if (action?.do === "launch" && action.activity === "knowledge" && !paysTwo(now))
    return write(dropped("what remains under the limit of cost cannot pay it and its reader"));
  // Nothing blocks a closing (CG-75).
  if (action?.do !== "launch" || now.state === "closing") return action;
  const at = now.stuck?.phase ?? (now.what === "run" ? now.phase : stepOf(now));
  if (!at || at === "closing" || at === "diagnosis") throw new Error("an agent is launched from nowhere");
  const asked = atLimit(now, at === "retrospective" ? "verification" : at);
  // Nothing is asked for what is only learnt, and its author is not paid without its reader.
  if (at === "retrospective") {
    if (asked) return write(closes(DROPPED, "the limit of cost is reached"));
    if (action.activity === "retrospective" && !paysTwo(now))
      return write(closes(DROPPED, "what remains under the limit of cost cannot pay it and its reader"));
  }
  return asked ?? action;
}

/** What stops it in its steps is looked at by a fresh agent, then asked to the human (CG-50, WV-12). */
function decideWave(wave: Wave, results: Results): Action | null {
  const { question } = wave;
  if (wave.closing && wave.state === "analysing" && question?.closed?.option !== "give-up")
    return lookedAt(wave) ?? write(stopped(wave, "closed", CLOSED));
  if (question && wave.state === "analysing") {
    const { goes_on_at } = chosen(question);
    return goes_on_at === null ? givenUpBy(wave, question) : goesTo(wave, goes_on_at, "answered");
  }
  const action = goesOn(wave, results);
  if (wave.state !== "analysing" || action?.do !== "write") return action;
  const { line } = action;
  if (line.kind !== "state" || line.to !== "closing") return action;
  const phase = wave.stuck?.phase ?? stepOf(wave);
  if (!phase) throw new Error("a wave stops before its first step");
  const places = (stuck: Stuck) => upTo(STEPS, stuck);
  return orAsked(wave, line, { to: "analysing", step: wave.step }, { phase, places });
}

/** From the need to the roadmap, one step after the other; then its runs; then its closing. */
function goesOn(wave: Wave, results: Results): Action | null {
  if (isOver(wave)) return null;
  if (wave.state === "supervising") return supervise(wave, results);
  if (wave.state === "closing") return close(wave, results);
  if (wave.launch) return afterLaunch(wave, wave.launch);
  const step = stepOf(wave);
  if (!step) return write(moves(wave, { to: "analysing", step: 1, why: "launch-accepted" }));
  const red = testsReady(wave, results);
  if (red) return red;
  const next = awaited(wave);
  if (next) return launch(wave, next, wave.stuck ? 1 : wave.readings + 1);
  if (results.diagnosis) return turn(wave, results.diagnosis.fields);
  return (
    lookUp(wave, seenByTest(results.objective?.statements.C ?? [])) ??
    refused(wave, results) ??
    tried(wave, results) ??
    (wave.step === STEPS.length
      ? (forbidden(wave, results) ??
        toAllow(wave, results) ??
        write(moves(wave, { to: "supervising", why: "result-accepted" })))
      : write(moves(wave, { to: "analysing", step: wave.step + 1, why: "result-accepted" })))
  );
}

/** What the human forbids in advance is not asked: the roadmap is made again (CG-6G). */
function forbidden(wave: Wave, results: Results): LoopAction | null {
  const said = forbiddenIn(wave, results.roadmap?.statements.I);
  return said === null ? null : sentBack(wave, STEPS.length, said);
}
/** Read, and refused by the script: one round, as for a reader (CG-47). */
const sentBack = (wave: Wave, step: number, subject: string): LoopAction =>
  write(
    wave.readings >= READINGS
      ? stopped(wave, "not-verified", subject)
      : ({ ...moves(wave, { to: "analysing", step, why: "rework" }), subject } as LineContent),
  );

/** What cannot be undone, and that the settings do not allow, is asked run after run, but for those that a no has
 * given up, with what needs them (WV-44). */
function toAllow(wave: Wave, results: Results): LoopAction | null {
  const { r = [], I = [] } = results.roadmap?.statements ?? {};
  const gone = goneRuns(wave, results);
  for (const { id: run } of r.filter((one) => !gone.has(one.id))) {
    const asked = wave.answers.filter((one) => one.opened.run === run);
    const one = I.filter(({ from }) => from.includes(run)).find(
      (action) =>
        inAdvance(wave, action) === null &&
        !asked.some(({ opened }) => opened.action && isSame(opened.action, action)),
    );
    const next = "if its plan gives this same command, folder and target; otherwise you are asked again";
    if (one) return mayItBe(wave, one, { run, phase: "roadmap", next });
  }
  return null;
}

/**
 * The first run of the roadmap that can start (WV-40, WV-41). One given up does not end the wave, but for those that
 * need it; unless its commit is not what was verified: all stops there, and nothing is put back.
 */
function supervise(wave: Wave, results: Results): Action {
  const roadmap = results.roadmap?.statements.r ?? [];
  const last = wave.runs.at(-1);
  if (last?.state === "given-up") {
    if (["commit-changed", "changed-since"].includes(last.why ?? ""))
      return write(stopped(wave, "run-given-up", givenUp(last)));
    if (leavesFiles(last)) return { do: "put-back" };
  }
  const left = roadmap.filter(({ id }) => !wave.runs.some(({ within }) => within?.run === id));
  if (wave.closing) {
    // Those given up for another reason: the others say what the whole says.
    const short = [
      CLOSED,
      ...wave.runs.filter((one) => one.state === "given-up" && one.why !== "closed").map(givenUp),
    ];
    return write(stopped(wave, "closed", short.join("; ").slice(0, 1000)));
  }
  if (wave.waiting) {
    // The run added goes first, then the one that waits for it, however it ended (WV-41, WV-66).
    const added = wave.added[wave.waiting.fix];
    if (!added) return write(repairs(wave, results, faultsOfWaiting(wave.waiting)));
    if (left.some(({ id }) => id === added.id)) return { do: "begin", run: added.id };
    return { do: "take-again" };
  }
  const next = left.find((one) => !isRefused(wave, one.id) && missing(wave, one).length === 0);
  if (next) return { do: "begin", run: next.id };
  const lost = [
    ...wave.runs.filter((one) => one.state === "given-up").map(givenUp),
    ...left.map((one) =>
      isRefused(wave, one.id)
        ? `${one.id} was given up: ${WHY_REFUSED}`
        : `${one.id} was not started: it needs ${missing(wave, one).join(", ")}`,
    ),
  ];
  return write(stopped(wave, "runs-over", lost.join("; ").slice(0, 1000)));
}
/** Its own page says the whole reason. */
const givenUp = ({ within, reason }: Run): string => `${within?.run} was given up: ${shortly(reason ?? "")}`;

const NO_REPLAN = { may_replan: false, broken: null, done: [] };
/** What the diagnosis is told of a step, and what its direction is compared with. */
export function stepStuck({ stuck }: Wave, results: Results): WhereStuck | undefined {
  if (!stuck) return undefined;
  const name = stuck.phase === "roadmap" ? "review-roadmap" : "review-analysis";
  // Stopped in a rework: what asked for it is still open.
  const reader = results[name] ?? results.earlier?.[name];
  return { ...stuck, places: upTo(STEPS, stuck), ...NO_REPLAN, open: stillOpen(reader?.statements.F) };
}

/** The direction is followed, or the human is asked. */
function turn(wave: Wave, given: Direction): LoopAction {
  return given.goes_on_at === null ? askedBy(wave, given) : goesTo(wave, given.goes_on_at, "retry");
}
const ALL: readonly Place[] = STEPS;
const goesTo = (wave: Wave, place: Place, why: string): LoopAction =>
  write(moves(wave, { to: "analysing", step: ALL.indexOf(place) + 1, why }));

/**
 * Once the reader of the analysis has passed, the commands of the facts and of the criteria are run; what does not
 * give what was announced goes back to the earliest step that holds it (spec-02, section 2).
 */
function tried(wave: Wave, results: Results): Action | null {
  if (reviewOf(wave) !== "review-analysis") return null;
  const harmless = judgedHarmless(results["review-analysis"]);
  const commands = (["findings", "cause", "objective"] as const).flatMap((step) => {
    const { N = [], E = [], C = [] } = results[step]?.statements ?? {};
    const facts = commandsOfFacts([...N, ...E]);
    const criteria = toTry(wave, commandsOfChecks(C));
    return [
      ...facts.map((one) => ({ ...one, step, fact: true })),
      ...criteria.map((one) => ({ ...one, step, fact: false })),
    ];
  });
  // A fact whose command no reader named stays the word of its author (KN-12). That of a criterion is named, or its
  // reader was refused.
  const run = commands.filter((one) => harmless.has(one.id));
  const next = run.find((one) => !wave.checks[one.id]);
  if (next) {
    const answers = next.fact
      ? ({ met: "yes", unmet: "no", cannot: "no" } as const)
      : ({ met: "already-true", unmet: "not-yet", cannot: "cannot-tell" } as const);
    return seenByCommand(wave, next, harmless, answers, !next.fact);
  }
  const unmet = run.filter((one) => wave.checks[one.id] === (one.fact ? "no" : "cannot-tell"));
  const [first] = unmet;
  if (!first) return null;
  const said = unmet
    .map(
      (one) =>
        `${one.id}: this command does not give what was announced, or the settings forbid it: ${one.command}`,
    )
    .join("; ")
    .slice(0, 1000);
  return sentBack(wave, STEPS.indexOf(first.step) + 1, said);
}

/** Refused by its reader: the earliest step concerned is done again, and those after it (spec-02, section 2). */
function refused(wave: Wave, results: Results): LoopAction | null {
  const reader = reviewOf(wave);
  const said = reader && afterReading(wave, results, reader);
  if (!said) return null;
  if ("refused" in said) return write(stopped(wave, "not-verified", said.refused));
  const step = STEPS.indexOf(said.again as (typeof STEPS)[number]) + 1;
  return write(moves(wave, { to: "analysing", step, why: "rework" }));
}
