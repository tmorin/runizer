// One turn after the other (EN-01): the state from the lines, what is to be done, do it, write the line.
import { basename, join, relative } from "node:path";
import {
  actionsText,
  answerText,
  briefOf,
  changeText,
  criteriaText,
  cut,
  cutText,
  directionText,
  doubtsText,
  type Failure,
  faultsText,
  finishedText,
  type Job,
  launch,
  leftText,
  NOTHING_CHANGED,
  needsText,
  ONLY_ACTIONS,
  partsText,
  readAgainText,
  readingsText,
  reworkText,
  runText,
  some,
  stepText,
  stuckText,
  taskAgainText,
  taskText,
  wholeText,
} from "../agents/index.ts";
import {
  ABSENT,
  type Action,
  type Activity,
  actionsOfPlan,
  answeredBy,
  answersIn,
  beforeCode,
  COMMIT_REFUSED,
  checksOfTask,
  chosen,
  closingSeen,
  commandsOfTask,
  cutFrom,
  decide,
  directionOf,
  doubts,
  dropped,
  failedIn,
  failures,
  filesAtStop,
  finishedIn,
  GOES_AGAINST,
  halted,
  inTheirWords,
  isAsking,
  isDelicate,
  isDirection,
  isInVain,
  isOver,
  isPaused,
  isReadAlone,
  isSearch,
  judge,
  type Known,
  LEARNING,
  type Line,
  type LineContent,
  type LineOf,
  LOCAL,
  lastSeen,
  linesOf,
  listOfTexts,
  longest,
  longestTool,
  mayBeCut,
  mayChange,
  missedBy,
  missedSeen,
  modelFor,
  moving,
  namesTaken,
  newlyRed,
  newNames,
  notedIn,
  type Part,
  passOf,
  pausedBy,
  plannedFiles,
  type Question,
  RESTORE,
  type Results,
  type Run,
  readAll,
  readBefore,
  readingOf,
  reads,
  resultsOf,
  roundBefore,
  SILENT_MS,
  STEPS,
  type State,
  type Statements,
  saidBy,
  sampleOf,
  shortNames,
  someNames,
  stateAfter,
  stepOf,
  stopsIn,
  type TestsSeen,
  TRIES_IN,
  together,
  tooMany,
  toRepair,
  twice,
  underWay,
  WAVES,
  type WorkKind,
  whyNotAbsent,
  whyNotGreen,
  whyNotSeen,
  workOf,
} from "../domain/index.ts";
import { hashOf, isFolder, makeFolder, readInside, removeFolder } from "../files/index.ts";
import { type Journal, LONGEST_LINE } from "../journal/index.ts";
import {
  isPauseAsked,
  launchMark,
  leftOfAction,
  markOfAction,
  ofTools,
  PauseAsked,
  sleep,
  sleepUnlessPaused,
  stopwatch,
} from "../process/index.ts";
import { readingsIn, timeSaid, whereIs } from "../report/index.ts";
import { runAction, runCommand, runTests } from "../shell/index.ts";
import {
  between,
  changedSince,
  kept,
  lookInside,
  onNewBranch,
  position,
  takePoint,
  uncommitted,
  unstage,
} from "../workspace/index.ts";
import { keepMemory, redBefore } from "./before.ts";
import { wrongReports } from "./begin.ts";
import {
  ask,
  awayFromIt,
  type Begun,
  branchMade,
  branchOf,
  committedSince,
  cutName,
  doCompare,
  doOthers,
  goBack,
  isClosed,
  keepOurs,
  keepSetUp,
  LONGEST_WORDS,
  movedSince,
  namesIn,
  noLonger,
  pause,
  pausedAway,
  sayGoneAtClosing,
  setUpChanged,
  setUpOf,
  takenLimit,
  tell,
  type Undone,
  unreachable,
  unstageKept,
  untaken,
  wordsOfCommit,
  YOURS,
} from "./compare.ts";
import {
  commitAgain,
  doBegin,
  doCommit,
  doPutBack,
  doSetAside,
  doTakeAgain,
  everyPage,
  findCommit,
  finish,
  pushWork,
  sayLast,
} from "./end.ts";
import { givenTo, shelfOf } from "./knowledge.ts";
import { besideOld, doLearn, learnInputs, touchable, worldOf } from "./learn.ts";
import { changedMeanwhile, sortOut } from "./meanwhile.ts";
import { lastsAsLong, namesKnown, runTouched, touchedBy } from "./partial.ts";

/**
 * After a stop (spec-07, section 4): a commit is looked for in git; after a cut, the files go back to the last state
 * that the journal holds; after a line of stop, what the human changed is sorted out. Returns false if it stops there again.
 */
export async function mend(begun: Begun): Promise<boolean> {
  const { top, journal } = begun;
  const { lines } = journal.read();
  const state = stateAfter(lines);
  if (!state) throw new Error("the journal is empty");
  // What cannot be undone may still move: nothing is looked at, nor begun, before it has ended (CG-65).
  while (leftOfAction(top, begun.held.wave, underWay(lines)?.n).length > 0) {
    // Without a line: the next start waits again.
    if (isPauseAsked()) return false;
    await sleep(200);
  }
  // It still waits: nothing is written.
  if (isAsking(moving(state))) return false;
  // Cut while it was freeing the folder: all was done, and the restore points are gone.
  if (isOver(state) && !isFolder(join(top, RESTORE))) return true;
  // Staged for a commit that was not made, a page would pass for one that is in a commit.
  // Elsewhere, what is staged is not of this work.
  const stop = filesAtStop(lines);
  if (!(await awayFromIt(top, moving(state))))
    await (stop ? unstage(top) : unstageKept(begun, cutName(lines)));
  const pages = everyPage(lines, state, resultsOf);
  const paths = [...pages.keys()].map((name) => relative(top, join(journal.kept, name)));
  const changed = await kept(top);
  // That of the wave tells all the journal: older than its last lines, it is made again.
  const told = !changed.includes(relative(top, join(journal.kept, "journal.jsonl")));
  journal.takePagesUp(
    pages,
    [...pages.keys()].filter(
      (name, index) => !changed.includes(paths[index] ?? "") && (told || name !== "wave.md"),
    ),
  );
  const paths_changed = isOver(state) ? [] : await changedMeanwhile(begun, state);
  const commit = await findCommit(begun, state, resultsOf);
  const to_make = commit && !commit.found ? commit.work : null;
  const since = journal.read().lines;
  const now = stateAfter(since);
  // Once it is over, its commit holds all of it: nothing is written any more (CG-03). One that was closed, then
  // stopped, has still to put back what it left.
  if (!to_make && now && isOver(now) && !decide(now, resultsOf) && !(moving(now).closing && isPaused(since)))
    return true;
  if (!now) return true;
  const work_now = to_make ?? moving(now);
  // Made while it was stopped at a line, and had nothing to commit: taken. Otherwise it is put right by hand.
  const committed = stop && !to_make ? await committedSince(top, work_now) : null;
  const away = committed ? null : await awayFromIt(top, work_now);
  // A closing blocks nothing: its commit says why it is not made (WV-91).
  if (away && to_make?.what !== "wave" && (to_make || !begun.close))
    if (await pausedAway(begun, work_now, to_make ? untaken(begun) : "")) return false;
  // A commit that is found holds the files: none is put back (EN-35).
  const cut: Undone = stop || away || commit?.found ? {} : await goBack(begun);
  const resumed = async (after: "cut" | "pause" | "answer", said: object) =>
    journal.add({
      ...{ kind: "resumed", after, saved: null, ...cut, ...said, ...takenLimit(begun) },
      ...(away ? {} : { files: await takePoint(top) }),
    });
  if (to_make) {
    // The commit holds the journal: the line comes before it.
    if (cut.undone || begun.limit) await resumed("cut", {});
    await commitAgain(begun, to_make, resultsOf);
    return true;
  }
  // After a cut, nothing of the human is left to sort out: it was undone.
  const others =
    stop && !away
      ? await sortOut(begun, work_now, paths_changed, resultsOf(work_now), stop, committed?.files)
      : undefined;
  if (others === null) return false;
  // To give a right is to change one: once a pause has asked for it, they are taken as they are, and named (CG-24). The
  // line first: cut before they are kept, the next start names them again.
  const asked = stopsIn(lines).some(
    (one) => one.kind === "paused" && ["set-up-changed", "right-missing"].includes(one.reason),
  );
  const taken = asked ? setUpChanged(begun) : [];
  const answered = lines.at(-1)?.kind === "question-closed";
  await resumed(answered ? "answer" : pausedBy(lines) ? "pause" : "cut", {
    ...(begun.close ? { close: begun.close } : {}),
    ...(committed ? { commits: { to: committed.to, said: committed.said } } : {}),
    ...(others ? { others } : {}),
    ...(taken.length > 0 ? { taken: namesIn(begun, taken, "set-up-changed") } : {}),
  });
  if (taken.length > 0) begun.set_up = setUpOf(top, journal);
  keepSetUp(begun);
  return true;
}

/** `pause` does to what it cuts what a cut does, before its line; what had ended is compared first (CG-93). */
export async function pauseAsked(begun: Begun): Promise<void> {
  const { top, journal } = begun;
  const state = stateAfter(journal.read().lines);
  if (!state) throw new Error("the journal is empty");
  const { launch, tests } = moving(state);
  let undone: Undone = {};
  if (!(await awayFromIt(top, moving(state)))) {
    if (launch && !launch.cut && launch.ended && !launch.changed) {
      const action = decide(state, resultsOf);
      if (action?.do === "compare") await act(begun, moving(state), action);
      if (isPaused(journal.read().lines)) return;
    } else if ((launch && !launch.cut && !launch.ended) || (tests && !tests.ended))
      undone = await goBack(begun);
  }
  await pause(begun, "asked", "asked", undefined, undone);
}

export async function work(begun: Begun): Promise<void> {
  const { journal } = begun;
  for (;;) {
    keepOurs(begun);
    const { lines } = journal.read();
    const state = stateAfter(lines);
    if (!state) throw new Error("the journal is empty");
    const stopped = isPaused(lines) || isAsking(moving(state));
    // Paused around its commit, then done: nothing is written after it. Given up, it may have still to put back.
    if (stopped && (!isOver(state) || decide(state, resultsOf))) return;
    if (pausedBy(lines)?.reason === "harness-unavailable") {
      await sleepUnlessPaused(TRY_AGAIN_MS);
      if (!(await mend(begun))) return;
      continue;
    }
    const action = decide(state, resultsOf);
    if (!action) {
      if (isOver(state)) break;
      // Never in silence (EN-05).
      throw new Error(`nothing is to be done, and the work is not over: ${whereIs(state)}`);
    }
    if (isPauseAsked()) throw new PauseAsked();
    const now = moving(state);
    const closing = now.state === "closing";
    // Not before what a launch wrote is put back; and once only at a closing, which nothing blocks (WV-91).
    const said = closing && now.what === "wave" && now.unseen !== null;
    const wrong = action.do === "compare" || said ? [] : setUpChanged(begun);
    if (wrong.length > 0) {
      const text = `set-up files changed since the start: ${namesIn(begun, wrong, "set-up-changed")}. If it was not you, put them back and remove those that are new: the next start takes them as they are`;
      // Both at once: a right missing may just have been given.
      const both = action.do === "pause" && action.reason === "right-missing" ? action : null;
      const why = both ? `${text}; ${both.text}` : text;
      await act(begun, now, halted(now, both?.reason ?? "set-up-changed", why));
      continue;
    }
    // The criteria are those of the project as the last run left it (WV-90); and nobody works elsewhere.
    const looks =
      ["test", "command", "launch", "plan-action"].includes(action.do) ||
      (closing && action.do === "look-up");
    // Before an agent is paid for work that could not be undone.
    const moved = looks
      ? ((await movedSince(begun.top, now)) ??
        (action.do === "launch" && !closing ? await unreachable(begun.top) : null))
      : null;
    if (moved && (await pausedAway(begun, now))) continue;
    if (moved) {
      // For its knowledge alone, the criteria are not said unseen.
      const learns = now.what === "wave" && now.knowledge === "begun";
      const first = action.do === "launch" && action.activity === "knowledge";
      await act(
        begun,
        now,
        learns || first ? { do: "write", line: dropped(moved) } : halted(now, "project-moved", moved),
      );
      continue;
    }
    await act(begun, now, action);
  }
  // Already over and freed once: its end was told then.
  const ending = isFolder(join(begun.top, RESTORE));
  // Before the folder is freed: cut meanwhile, the next start does it again.
  if (ending) await pushWork(begun);
  finish(begun, resultsOf);
  if (ending) await tell(begun, "ended");
}
/** While the harness is unavailable (CG-92). */
const TRY_AGAIN_MS = 30 * 60_000;

/** One action is one call to a piece that acts, then its lines. `state`: what moves, the wave or its run. */
function act(begun: Begun, state: State, action: Action): Promise<void> | void {
  const results = resultsOf(state);
  switch (action.do) {
    case "write":
      return doWrite(begun, state, action.line);
    case "pause":
      return pause(begun, action.reason, action.text);
    case "ask":
      return besideOld(begun.top, state, action.line).then((line) => ask(begun, line));
    case "compare":
      return doCompare(begun, state, results, action);
    case "launch":
      return doLaunch(begun, state, results, action);
    case "judge":
      return doJudge(begun, state, results, action);
    case "test":
      return doTests(begun, state, results, action);
    case "command":
      return doCommand(begun, state, action);
    case "plan-action":
      return doAction(begun, asRun(state), action);
    case "learn":
      return doLearn(begun, state, results, action.undo);
    case "look-up": {
      const { check, tests } = action;
      const answer = saidBy(begun.journal.raw(tests), check.name, state.state === "closing");
      const vain = state.what === "wave" && isInVain(state, results, check.id);
      begun.journal.add(answeredBy(check, answer, vain));
      return;
    }
    case "branch":
      return doBranch(begun, asRun(state), action);
    case "commit":
      return doCommit(begun, state, action.line, resultsOf);
    case "begin":
      return doBegin(begun, state, action.run, resultsOf);
    case "put-back":
      return doPutBack(begun, state);
    case "set-aside":
      return doSetAside(begun, asRun(state));
    case "take-again":
      return doTakeAgain(begun, state);
  }
}

/** The closing of a wave looks at the project where its last run left it: this place is kept (WV-90). */
async function doWrite(begun: Begun, state: State, line: LineContent): Promise<void> {
  const { top, journal } = begun;
  // A work that ends without a commit: what it lacks of its origin is said before its last line.
  const ends =
    line.kind === "state" &&
    (state.what === "wave"
      ? line.to === "closed"
      : !state.within && line.of === "run" && (line.to === "done" || line.to === "given-up"));
  if (ends) await sayLast(begun, state);
  const closes = line.kind === "state" && state.state === "supervising" && line.to === "closing";
  if (!closes || (await movedSince(top, state))) {
    journal.add(line);
    return;
  }
  const { commit } = await position(top);
  const pass = state.what === "wave" ? passOf(state) : null;
  const untested = pass && (await changedSince(top, pass.files)).length > 0;
  journal.add({ ...line, ...(commit ? { commit } : {}), ...(untested ? { untested } : {}) });
}

function asRun(state: State): Run {
  if (state.what !== "run") throw new Error("a wave makes its branch by its runs");
  return state;
}

type Of<K extends Action["do"]> = Extract<Action, { do: K }>;

const NOT_TRIED: TestsSeen = { exit: 0, passed: [], failed: [], reported: true, words: "" };

export async function doTests(
  begun: Begun,
  state: State,
  results: Results,
  { tests, scope: asked_scope, names }: Of<"test">,
) {
  const { top, journal } = begun;
  const by_name = asked_scope === "partial" ? await touchedBy(begun, asRun(state), results, names) : null;
  const partial = by_name && !lastsAsLong(asRun(state), by_name) ? by_name : null;
  const scope = by_name && !partial ? "complete" : asked_scope;
  // As they are now: a cut goes back there, and what the tests write is seen from there.
  const before = await takePoint(top, state.what === "run" ? state.changed?.after : null);
  journal.add({ kind: "tests-started", tests, scope, names: [...names], restore: before });
  const elapsed = stopwatch();
  const ran: (TestsSeen & { readonly known?: Known })[] = [];
  const first = scope === "complete" && state.known === null;
  const most_ms = longest(state);
  let absent: string | null = null;
  const mark = launchMark(top, begun.held.wave, tests);
  const touched = partial && (await runTouched(begun, asRun(state), partial, mark));
  ran.push(...(touched?.ran ?? []));
  for (const [index, suite] of touched ? [] : state.created.settings.test.entries()) {
    const name = names[scope === "sample" ? index : 0] ?? "";
    const pass = () => runTests(top, suite, scope === "complete" ? null : name, mark, most_ms);
    // CG-AE: a suite with no test that can be named is not tried by one, only by the absent name.
    const one = scope === "sample" && !name ? NOT_TRIED : await pass();
    // Before the work, what is red is looked at once more: it says nothing of what will be changed (CG-A7).
    const again = first && one.failed.length > 0 && whyNotGreen(one) === null;
    ran.push(again ? twice(one, await pass()) : one);
    const gone = scope === "sample" ? await runTests(top, suite, ABSENT, mark, most_ms) : null;
    absent ??= gone && (whyNotSeen(gone) ?? whyNotAbsent(gone));
    if (scope === "check" && [...one.passed, ...one.failed].includes(name)) break;
  }
  const suites = ran.map((one) => journal.clean(one));
  const seen = together(suites);
  const list = {
    red: suites.flatMap((one) => one.known?.red ?? []),
    unstable: suites.flatMap((one) => one.known?.unstable ?? []),
  };
  const duration_ms = elapsed();
  // They may have read the files of another branch: they are run again once the project is back.
  if (await pausedAway(begun, state)) return;
  const put_back = await doOthers(begun, state, { tests, before });
  if (await pausedElsewhere(begun, suites)) return;
  // Before the look at a copy, that lasts: what the human changes meanwhile was not tested.
  const files = await takePoint(top, before);
  // The first that did not end well says it for all, one that did not end at all before the others.
  const bad = suites.find((one) => one.exit === null) ?? suites.find((one) => one.exit !== 0);
  const words = [bad?.stopped, bad?.words].filter(Boolean).join("\n");
  // Each suite has said its own: an item that quotes a green one is believed (KN-12).
  const each = suites.map((one) => ({ exit: one.exit, words: one.words }));
  const { asked, beside, left = [], unnamed = [] } = touched ?? {};
  journal.keepRaw(tests, { ...seen, words, suites: each, ...(touched && { asked, beside, left, unnamed }) });
  // Asked alone for a check, a test that never ends is not true: the work is refused, and not the command.
  const whys =
    touched?.ran.map((one) => one.why) ??
    suites.map((one) =>
      scope === "complete" ? whyNotGreen(one) : scope === "check" && one.stopped ? null : whyNotSeen(one),
    );
  const never = suites.findIndex((one, index) => one.stopped && whys[index]);
  const at = never >= 0 ? never : whys.findIndex((why) => why !== null);
  const of_change = scope === "complete" || touched !== null;
  // What a partial pass shows may be new: a copy is seen ready by a test that was green before.
  const shown = suites.map((one, index) => ({
    ...one,
    passed: [...one.passed, ...(touched?.samples.slice(index, index + 1) ?? [])],
  }));
  const before_too = of_change && at < 0 ? await redBefore(begun, state, shown, mark) : null;
  const known = state.known && {
    ...state.known,
    red: [...state.known.red, ...(before_too?.before.red ?? [])],
  };
  const newly = of_change && known ? newlyRed(seen.failed, known) : null;
  const said: LineOf<"tests-ended">["before"] = before_too?.before;
  const missed =
    scope === "complete"
      ? missedBy(state, known ? newNames(seen.failed, known) : [], said?.earlier ?? [])
      : [];
  const problem =
    (whys[at] ?? newly?.why ?? touched?.why)?.slice(0, LONGEST_WORDS) ??
    absent ??
    tooMany(list) ??
    rewrites(state, put_back);
  const last = (suites[at] ?? (newly ? bad : undefined))?.words;
  if (state.what === "wave" && scope === "complete") sayGoneAtClosing(begun, state, tests);
  journal.leaveWords([last, before_too?.words].filter(Boolean).join("\n"));
  journal.add({
    ...{
      kind: "tests-ended",
      tests,
      duration_ms,
      exit: bad ? bad.exit : 0,
      files,
    },
    ...{ passed: seen.passed.length, failed: seen.failed.length },
    seen: names.filter((name, index) => (scope === "sample" ? suites[index] : seen)?.passed.includes(name)),
    ...(newly ? { newly: newly.newly } : {}),
    ...missedSeen(missed),
    ...(before_too ? { before: before_too.before } : {}),
    ...(left.length > 0 ? { left: someNames(left) } : {}),
    ...(unnamed.length > 0 ? { unnamed: someNames(unnamed) } : {}),
    ...(of_change && !first
      ? { fixed: (state.known?.red ?? []).filter((name) => seen.passed.includes(name)) }
      : {}),
    ...(scope === "complete"
      ? {
          slowest: shortNames(seen.slowest),
          samples: suites.map((one, index) =>
            sampleOf(one.passed.filter((name) => ran[index]?.passed.includes(name))),
          ),
          ...(first && problem === null ? { known: list } : {}),
        }
      : {}),
    problem,
  });
  if (scope === "complete" && problem === null) keepMemory(top, journal);
}

/**
 * No report, and the tools are not those of the last tests that gave one: another terminal, rather than a fault of the
 * code. Nobody is sent to correct it. Said once: the next start runs them again, and believes what they say.
 */
async function pausedElsewhere(begun: Begun, suites: readonly TestsSeen[]): Promise<boolean> {
  const { journal } = begun;
  const now = ofTools().map(([name, value]) => `${name} ${hashOf(value)}`);
  const before = listOfTexts(journal.raw("tests", TOOLS) ?? []);
  journal.keepRaw("tests", now, TOOLS);
  if (before.length === 0 || suites.every((one) => one.reported || one.stopped)) return false;
  const differ = [
    ...before.filter((one) => !now.includes(one)),
    ...now.filter((one) => !before.includes(one)),
  ];
  const other = [...new Set(differ.map((one) => one.split(" ")[0]))];
  if (other.length === 0) return false;
  const text = `the tests gave no report, and ${other.sort().join(", ")} changed since the last ones: start again from the terminal where they ran, or from this one if it is right`;
  // Whatever terminal comes next, what the tests say there is believed.
  journal.keepRaw("tests", [], TOOLS);
  await pause(begun, "tests-elsewhere", text);
  return true;
}
const TOOLS = "tools.json";

/** The command of a check or of a fact, as a pass of tests: what it writes is seen and put back alike (EN-39). */
async function doCommand(begun: Begun, state: State, { tests, command, twice: again }: Of<"command">) {
  const { top, journal } = begun;
  const before = await takePoint(top, state.what === "run" ? state.changed?.after : null);
  journal.add({ kind: "tests-started", tests, scope: "command", names: [command.id], restore: before });
  const elapsed = stopwatch();
  const most_ms = longest(state);
  const pass = () => runCommand(top, command, launchMark(top, begun.held.wave, tests), most_ms);
  let ran = await pass();
  if (again && ran.showed !== "met") ran = await pass();
  const duration_ms = elapsed();
  if (await pausedAway(begun, state)) return;
  await doOthers(begun, state, { tests, before });
  const { words } = journal.clean({ words: ran.words });
  journal.keepRaw(tests, { passed: [], failed: [], words });
  journal.leaveWords(ran.showed === "met" ? "" : words);
  // What it said stays on the machine (FM-09).
  const cannot = `cannot run (not found, stopped after its time, or no answer): ${command.command}`;
  journal.add({
    ...{ kind: "tests-ended", tests, command: true, duration_ms, exit: ran.exit, passed: 0, failed: 0 },
    seen: ran.showed === "met" ? [command.id] : [],
    problem: ran.showed === "cannot" ? cannot.slice(0, LONGEST_WORDS) : null,
    files: await takePoint(top, before),
  });
}

/** What cannot be undone: its line first, on the disk, then the command, once. Without the line of its end, nobody knows
 * if it is done, and only the human says so (CG-65, RN-45). */
async function doAction(begun: Begun, run: Run, { do: _, ...said }: Of<"plan-action">) {
  const { top, journal } = begun;
  const before = await takePoint(top, run.changed?.after);
  const { n } = journal.add({ kind: "action-started", ...said, restore: before });
  const elapsed = stopwatch();
  const exit = await runAction(top, said.action, markOfAction(top, begun.held.wave, n), journal.outputOf(n));
  const duration_ms = elapsed();
  await doOthers(begun, run, { tests: `action-${n}`, before });
  // It may have moved the project itself: its end is known all the same. Once back, the files are put back as before it.
  const files = (await movedSince(top, run)) ? before : await takePoint(top, before);
  journal.add({ kind: "action-ended", exit, duration_ms, files });
  // What it wrote is still to be undone, as after a cut.
  await pausedAway(begun, run, "");
}

/** A command that an agent found, now or before: its tests may be green on what no commit has (EN-39). Said once for these files: a report of coverage
 * that the project follows does no harm. */
function rewrites({ accepted, created, sample, tried }: State, put_back: readonly string[]): string | null {
  const written = accepted["test-command"] || created.test_remembered;
  if (!written || sample || put_back.length === 0) return null;
  const which = `${put_back.slice(0, 5).join(", ")} (${put_back.length} in all)`;
  const said = `the test command changes files that git follows: ${which}. Avoid it, or say in \`tried\` why the tests do not read them`;
  return tried?.includes(said) ? null : said;
}

/** Nobody may have moved since the start: the code would be made on something else than what was looked at. */
async function doBranch(begun: Begun, run: Run, { line }: Of<"branch">) {
  const { top, journal } = begun;
  const { origin, branch } = run.created.repositories.main;
  const made = await branchMade(top, run);
  if (!made && (await pausedAway(begun, run))) return;
  // The runs of a wave are on one branch, which the first of them has made; a run that goes back has its own already.
  if (!made && origin !== branch && beforeCode(run)) await onNewBranch(top, branch);
  journal.add(line);
}

async function doLaunch(
  begun: Begun,
  state: State,
  results: Results,
  { launch: name, activity, why, attempt }: Of<"launch">,
) {
  const { top, journal } = begun;
  const { harness, need, settings, repositories, models } = state.created;
  const { origin, commit } = repositories.main;
  // Done once more, it goes on from the files of the first one: what is seen afterwards is the work of both.
  const again = state.launch;
  const run = state.what === "run" ? state : null;
  const began = mayChange(activity) ? run?.began : null;
  // But what a reader wrote is put back already, and what the human gave since is not its own.
  const same = again && (mayChange(activity) || !again.changed) ? again.started.restore : null;
  const restore = same ?? (await takePoint(top));
  // One that was cut gave nothing to correct: what it was itself told is said again.
  const once = again?.cut ? state.refused : again;
  const begunBy = again?.cut && mayChange(activity) ? await changedSince(top, restore) : [];
  if (mayChange(activity)) {
    const yours = began ? journal.raw(began.launch, YOURS) : await uncommitted(top);
    journal.keepRaw(name, yours, YOURS);
  }
  const tried = [state.tried, ...(activity === "test-command" ? [journal.words] : [])].filter(Boolean);
  const task = run?.task ? taskNamed(run.task.id, run, results) : null;
  const asked = {
    activity,
    stuck: results.stuck?.phase ?? (state.what === "wave" ? stepOf(state) : undefined),
  };
  const learns = LEARNING.includes(activity);
  const soon_false = AFTER_DESIGN.includes(activity) ? (results.design?.fields.items_false ?? []) : [];
  // Those who learn receive by name all that the run may touch.
  const named = learns ? (await touchable(begun, state, results)).given : (task?.items ?? []);
  const knowledge = await givenTo(top, { ...asked, named, start: state.created.files }, soon_false);
  const brief = briefOf({
    activity,
    knowledge: knowledge.text,
    ...{ need, settings, known: state.known, within: Boolean(results.within) },
    from: `\`${origin}\`, at the commit ${commit}${branchOf(state) === origin ? "" : `, on the branch \`${branchOf(state)}\``}`,
    inputs: [
      ...(results.within ? [{ title: "This run", text: runText(results.within) }] : []),
      ...(run && SEES_RESULTS.includes(activity) && !mayBeCut(run)
        ? [{ title: "This run is not cut", text: wholeText(notedIn(run.uncut)) }]
        : []),
      ...(activity === "review-test-command" ? accepted("test-command", results) : []),
      ...(isSearch(activity) && state.tried
        ? [{ title: "What its try by the script said", text: tried.join("\n\n") }]
        : []),
      ...(learns
        ? await learnInputs(begun, state, activity, results)
        : run
          ? await inputsOf(begun, run, activity, results)
          : [...stuckOf(activity, results, journal, state), ...stepsOf(activity, results, state, journal)]),
      ...(activity === "verification" && run ? timeInput(journal.read().lines, run) : []),
      // At the closing of a wave, only the project says what is there.
      ...((run && !learns) || state.state === "analysing"
        ? turnedBy(state, activity, results, answersIn(journal.read().lines))
        : []),
      // What a cut wrote is undone: only what was compared is there.
      ...(begunBy.length > 0 ? [{ title: "Begun before you", text: cutText(begunBy) }] : []),
      ...(state.unmet ? [{ title: "What the script refused", text: state.unmet }] : []),
      ...(run?.task && activity === "task"
        ? taskAgain(journal, run, results)
        : // The knowledge of a closing is kept as a retrospective.
          roundOf(activity === "knowledge" ? "retrospective" : activity, results)),
    ],
    refused: once && {
      errors: once.judged?.errors ?? [`no result was returned: ${journal.words}`],
      result: journal.raw(once.started.launch),
    },
  });
  const work = task?.work ?? hardest(run, results) ?? marked(activity, results);
  // Its readers keep theirs.
  const enlarged = state.enlarged && !reads(activity) && activity !== "diagnosis";
  const sized = modelFor(activity, settings.profile, work, enlarged);
  const model = models[sized.size];
  journal.add({
    ...{
      kind: "launch-started",
      launch: name,
      activity,
      why,
      attempt,
      ...sized,
      model_asked: model,
      ...knowledge.line,
    },
    ...(task ? { task: task.id } : {}),
    ...(work ? { work } : {}),
    ...{ inputs_bytes: Buffer.byteLength(brief), may_change: mayChange(activity), restore },
  });
  // Empty, as the brief says: a launch that was cut has left its tries (AG-14).
  if (!(await lookInside(top)).local_not_ours) removeFolder(join(top, TRIES_IN));
  makeFolder(join(top, TRIES_IN));
  const elapsed = stopwatch();
  const order = {
    folder: top,
    brief,
    mark: launchMark(top, begun.held.wave, name),
    model,
    effort: sized.effort,
    tools: state.created.settings.tools ?? [],
    silent_ms: SILENT_MS,
    tool_ms: longestTool(state),
  };
  const launched = await launch(harness, order, journal.rawFolder(name));
  journal.keepRaw(name, journal.clean(launched.result));
  // Of a program that did well, nothing is a cause.
  journal.leaveWords(launched.ended === "answered" && launched.refused.length === 0 ? "" : launched.words);
  journal.add({
    ...{ kind: "launch-ended", launch: name, ended: launched.ended },
    figures: {
      ...{ duration_ms: elapsed(), tokens: { ...launched.tokens } },
      ...(launched.cost_usd === undefined ? {} : { cost_usd: launched.cost_usd }),
    },
    tools_refused: launched.refused
      .slice(0, 20)
      .map(({ to, what }) => ({ to, what: shortOf(to, journal.clean(what)) })),
  });
}

const timeInput = (lines: readonly Line[], run: Run): Input[] => {
  const text = timeSaid(lines, run);
  return text ? [{ title: "Time of the tests", text }] : [];
};

/** A command may hold a key, and a path outside the project says too much: `raw/` has them whole (FM-09). */
function shortOf(to: string, what: string): string {
  const bare = to === "run" ? what.replace(/"[^"]*"|'[^']*'|`[^`]*`|\$\([^)]*\)/g, "") : what;
  const [tool, ...words] = bare.split(/\s+/);
  const rest = to === "run" ? words.find((word) => !word.includes("=")) : words.join(" ").slice(0, 200);
  if (!rest) return `${tool}`;
  return `${tool} ${/^(\/|~|\.\.)/.test(rest) ? `${basename(rest)}, outside the project` : rest}`;
}

/** All the steps made before this one (WV-20); at the closing, what is to be seen, and not what the runs said. */
function stepsOf(activity: Activity, results: Results, state: State, journal: Journal): Input[] {
  const { created, checks } = state;
  if (state.what === "wave" && state.state === "closing") {
    const criteria = { title: "What must be true", text: criteriaText(results, checks) };
    if (activity === "observation") return [criteria];
    const { statements } = results.roadmap ?? {};
    const asked = activity === "review-request" ? toRepair(state, results) : null;
    return [
      ...(asked ? [{ title: "The request: a run added", text: faultsText(asked) }] : []),
      ...[criteria, ...accepted("observation", results)],
      {
        title: "What is false now, and the finished runs",
        text: finishedText(
          failures(state, results),
          finishedIn(state).flatMap(({ run, from }) =>
            (statements?.r ?? [])
              .filter((one) => one.id === run)
              .map(({ id, text, from: makes }) => ({ id, text, makes, started_from: from })),
          ),
        ),
      },
    ];
  }
  const steps = STEPS.flatMap((step) => accepted(step, results));
  if (activity === "review-analysis")
    steps.push(doubtful(results, created.need, answersTo(state, journal), checks));
  const left = results["review-analysis"]?.statements.F.filter((one) => one.status === "open") ?? [];
  if (left.length > 0) steps.push({ title: "Left open by the reader of the analysis", text: leftText(left) });
  return steps;
}

/** The checks of a task that the script answers. */
const seenOf = (task: Parameters<typeof checksOfTask>[0], needs: Parameters<typeof checksOfTask>[1]) => [
  ...checksOfTask(task, needs),
  ...commandsOfTask(task, needs),
];

async function inputsOf(begun: Begun, run: Run, activity: Activity, results: Results): Promise<Input[]> {
  const { top, journal } = begun;
  const { created, full, changed, task, began } = run;
  const { needs } = results;
  const where = stuckOf(activity, results, journal, run);
  if (!needs) return where;
  const asks_for = results.diagnosis?.fields.run_at_fault;
  if (activity === "review-request" && asks_for)
    return [
      { title: "The request: a run added", text: faultsText(asks_for) },
      {
        title: "What shows it",
        text: directionText(
          { given: results.diagnosis?.fields ?? null, asked: null },
          { reason: run.stuck?.reason ?? "", kept: null, changed: [] },
          activity,
        ),
      },
      {
        title: "The finished runs",
        text: finishedText(
          asks_for.flatMap((one) => one.breaks),
          finishedRuns(run, results),
        ),
      },
    ];
  if (activity === "review-request")
    return [
      { title: "The request: a run cut in parts", text: partsText(needs) },
      ...[{ title: "The needs", text: needsText(needs, run.checks, { full, frozen: false }) }],
    ];
  const T = results.planning?.statements.T ?? [];
  const seenTrue = T.filter((one) => run.tasks[one.id]).flatMap((one) => seenOf(one, needs));
  const passed = Object.fromEntries(seenTrue.map((one) => [one.id, "yes" as const]));
  const actions = actionsOfPlan(run, results);
  const checks = { ...run.before, ...passed, ...run.checks };
  const asked = [
    { title: "The needs", text: needsText(needs, checks, { full, frozen: !full || run.began !== null }) },
    ...accepted("design", results),
    ...(actions.length > 0 && ["code", "verification"].includes(run.phase ?? "")
      ? [{ title: "What cannot be undone", text: actionsText(actions) }]
      : []),
    ...(where.length > 0 ? [...accepted("planning", results), ...where] : []),
  ];
  const { commit: start } = created.repositories.main;
  const must_stay = results.planning?.fields.protected_tests ?? [];
  if (task && !results.stuck) {
    const mine = taskNamed(task.id, run, results);
    const isOpen = (one: Statements["F"][number]) => one.status === "open";
    const left = results["review-plan"]?.statements.F.filter(isOpen) ?? [];
    const noted =
      activity === "task"
        ? run.read
            .filter(
              (one) => one.activity !== "verification" || (run.added.length > 0 && one === readBefore(run)),
            )
            .flatMap((one) => readingOf(one.result).statements)
            .filter((one) => isOpen(one) && one.severity === "noted")
        : [];
    const text = taskText(mine, results, { left, noted }, namesTaken("task", results), run.added);
    const inputs = [...asked, { title: "The task", text }];
    if (activity === "task" || !results.task || !changed || !began) return inputs;
    // Of this task alone, whatever the number of times that it was done.
    const whole = changed.files.map((one) => one.path);
    const moved = await between(top, task.found ?? began.restore, changed.after);
    const files = moved.filter((one) => whole.includes(one.path));
    const seen = {
      ...changed,
      files,
      planned: mine.files,
      start,
      tests: seenOf(mine, needs).length,
      missing: [],
      must_stay,
    };
    return [...inputs, { title: "The change", text: changeText(results.task, seen) }];
  }
  if (run.phase === "verification" && !began)
    return [
      ...asked,
      { title: "The change", text: actions.length > 0 ? ONLY_ACTIONS : NOTHING_CHANGED },
      ...roundOfWhole(run, results),
    ];
  const work = workOf(results);
  if (results.stuck && !work) return asked;
  if (!work || !changed)
    return [
      ...[...asked, ...accepted("planning", results)],
      ...(results.planning ? [doubtful(results, created.need, answersTo(run, journal))] : []),
    ];
  const seen = {
    ...changed,
    planned: plannedFiles(results),
    start,
    tests: results.stuck ? undefined : null,
    must_stay,
    missing: noLonger(begun, run),
    partial: run.complete ? null : run.partial,
    // Of a full run, the plan holds them, and its reader has judged them.
    reach: results.work ? work.fields : null,
  };
  const unread = [...T.filter((one) => "read" in one.check && !isReadAlone(one.work)), ...run.added];
  return [
    ...asked,
    { title: "The change", text: changeText(work, seen) },
    ...roundOfWhole(run, results),
    ...(unread.length > 0
      ? [{ title: "Tasks seen by a reading, that is yours", text: readingsText(unread) }]
      : []),
  ];
}

const finishedRuns = ({ within }: Run, results: Results) =>
  finishedIn({ runs: within?.before ?? [] }).map(({ run, from }) => ({
    ...{ id: run, did: results.within?.before.find((one) => one.run === run)?.did, started_from: from },
  }));

/** What the reading of the whole before this one had found, for the next one to answer (CG-42). */
function roundOfWhole({ added, directions }: Run, { found = [] }: Results): Input[] {
  if (found.length === 0) return [];
  const last = directions.at(-1);
  // Sent back to its reader alone, nothing was made again.
  const same = last?.to === "verification";
  const again = added.length === 0 && !same && directions.some((one) => one.kept);
  const names = again ? ["the whole code, put back since"] : added.map(({ id }) => id);
  return [{ title: "The round before", text: readAgainText(found, names) }];
}

/** What the diagnosis is told first, of a run or of the steps of a wave. */
const stuckOf = (activity: Activity, results: Results, journal: Journal, state: State): Input[] =>
  activity === "diagnosis" && results.stuck
    ? [
        {
          title: "Where it is stuck",
          text: stuckText(results.stuck, {
            ...said(journal, state),
            finished: state.what === "run" ? finishedRuns(state, results) : [],
            subject: workOf(results)?.fields.subject,
          }),
        },
      ]
    : [];

/** What was said against the work until now, and by its tests if they stopped it. */
function said(journal: Journal, state: State) {
  const pass = lastSeen(state);
  const run = state.what === "run" ? state : null;
  const task = run?.task;
  const failed =
    run?.stuck?.why === COMMIT_REFUSED
      ? wordsOfCommit(run)
      : (task?.failed.at(-1)?.tests ?? (pass?.problem ? pass.tests : undefined));
  return {
    rounds: readingsIn(run ? linesOf(journal.read().lines, run) : journal.read().lines),
    words: failed ? failedIn(journal.raw(failed)).words.slice(-5_000) : "",
  };
}

/** The last direction, and all that the human answered, for what comes after. */
function turnedBy(
  { directions }: State,
  activity: Activity,
  { needs }: Results,
  answers: readonly Question[],
): Input[] {
  const last = directions.at(-1);
  const told = (one: Results["needs"]) =>
    one ? [...one.statements.K, ...one.statements.FR, ...one.statements.NFR] : [];
  const now = told(needs).map((one) => JSON.stringify(one));
  // What was accepted before any direction: the second one must not hide what the first one changed.
  const first = directions.find((one) => one.needs)?.needs;
  const before = first ? told(readAll({ needs: first }).needs) : [];
  const changed = before.filter((one) => !now.includes(JSON.stringify(one)));
  // Of another run or step. One given up is told with what it left.
  const elsewhere = answers.filter(
    (one) =>
      isDirection(one) &&
      // A no before the first run gave up that run alone, and the others read its words (WV-44).
      (chosen(one).goes_on_at || one.opened.phase === "roadmap") &&
      !directions.some(({ asked }) => asked?.opened.question === one.opened.question),
  );
  const here = directions
    // The diagnosis is told every direction already taken, not to take one again (AG-04).
    .filter((one) => activity === "diagnosis" || one === last || one.asked)
    .map(({ stuck, kept, given, asked }) => ({
      title: asked ? "The answer of the human" : "The direction of the diagnosis",
      text: directionText(
        { given: given && directionOf(given), asked },
        { reason: stuck.reason, kept, changed },
        activity,
      ),
    }));
  return [
    ...elsewhere.map((one) => ({ title: "An answer of the human, before", text: answerText(one) })),
    ...here,
  ];
}

function taskNamed(id: string, { added }: Run, { planning }: Results) {
  const all = [...(planning?.statements.T ?? []), ...added];
  const task = all.find((one) => one.id === id);
  if (!task) throw new Error(`the task ${id} is not in the plan`);
  return task;
}

/** The reader of the whole change receives the model of its hardest task. */
const hardest = (run: Run | null, { planning }: Results): WorkKind | undefined =>
  run?.phase === "verification"
    ? planning?.statements.T.find((one) => isDelicate(one.work))?.work
    : undefined;

/** Before the plan names the kinds of work, what the roadmap says of the run is all that is known. */
const marked = (activity: Activity, { within }: Results): WorkKind | undefined =>
  within?.line.sensitive && ["needs", "design", "planning", "review-plan"].includes(activity)
    ? "sensitive"
    : undefined;

/** Refused by the script or by its reader: what it gave, and why that was not enough. */
function taskAgain(journal: Journal, run: Run, results: Results): Input[] {
  const round = roundBefore("task", results);
  const { needs } = results;
  if (!run.task || !round || !needs || round.changed) return [];
  const { id, failed } = run.task;
  const checks = checksOfTask(taskNamed(id, run, results), needs);
  const commands = commandsOfTask(taskNamed(id, run, results), needs);
  const failures = failed.map(({ check, tests }): Failure => {
    const command = commands.find((one) => one.id === check)?.command;
    const name = checks.find((one) => one.id === check)?.name ?? "";
    return { check, name, command, seen: failedIn(journal.raw(tests)) };
  });
  const text = taskAgainText(round.mine, round.findings, failures);
  return [{ title: "The round before", text }];
}

type Input = Job["inputs"][number];
/** What the human answered to this run, or to these steps, with words of their own (WV-25). */
function answersTo(state: State, journal: Pick<Journal, "read">): Question[] {
  const run = state.what === "run" ? state.within?.run : undefined;
  // What was said before the cut is said to each part.
  const runs = run ? [run, cutFrom(run)] : [undefined];
  return answersIn(journal.read().lines).filter((one) => inTheirWords(one) && runs.includes(one.opened.run));
}
const doubtful = (
  results: Results,
  need: string,
  answers: readonly Question[],
  today?: State["checks"],
): Input => ({
  title: "Seen by the script, for you to judge",
  text: doubtsText(doubts(results, results.within ? "" : need, today, answers)),
});
const accepted = (part: Part, { [part]: found }: Results): Input[] =>
  found ? [{ title: `Accepted: ${part}`, text: stepText(found) }] : [];

/** In a rework: what the round before left for this launch. */
function roundOf(activity: Activity, results: Results): Input[] {
  const round = roundBefore(activity, results);
  if (!round) return [];
  const { mine, findings } = round;
  const text = round.changed
    ? readAgainText(findings, round.changed)
    : reworkText(mine, findings, round.taken);
  return [{ title: "The round before", text }];
}

/** Of an author that hands back: it may name several results, and how their checks are divided (RN-80). */
const LONGEST_REASON = 4 * LONGEST_WORDS;
/** The phases that follow the design (KN-41). */
const AFTER_DESIGN: readonly Activity[] = [
  ...(["planning", "review-plan", "task", "read-task", "verification", "diagnosis"] as const),
];

/** Whose guide asks if the run holds several results (RN-80). */
const SEES_RESULTS: readonly Activity[] = ["needs", "design", "diagnosis"];

/** What says which tests the change can break (CG-A5). */
const MAY_NAME: readonly Activity[] = ["planning", "task", "light-work"];

export async function doJudge(
  {
    top,
    journal,
  }: { readonly top: string; readonly journal: Pick<Journal, "raw" | "read" | "clean" | "add"> },
  state: State,
  before: Results,
  { launch: name, activity }: Of<"judge">,
): Promise<void> {
  const learn =
    activity === "retrospective" || activity === "knowledge"
      ? {
          world: await worldOf({ top, journal }, state, before),
          strict: state.launch?.started.why !== "malformed",
        }
      : undefined;
  const judged = judge(activity, journal.raw(name), before, {
    learn,
    need: state.created.need,
    // What Runizer wrote there holds the need and every result: any words would be found.
    textOf: (path) => journal.clean(readInside(top, path, [LOCAL, WAVES])),
    answers: answersIn(journal.read().lines),
    known: state.known,
    tests: MAY_NAME.includes(activity) ? namesKnown(journal, state) : undefined,
    items: (await shelfOf(top)).shelf,
    closed: isClosed,
    closing: closingSeen(state, before),
  });
  // What is not listed is counted: it is asked twice only (AG-05).
  const found = "errors" in judged ? judged.errors.map((one) => cut(one, 500, "cut here")) : [];
  const errors = some(found, 20, "of the same checks: look at all that they concern");
  const suites = "returned" in judged ? judged.returned["test-command"]?.fields.suites : undefined;
  errors.push(...(await wrongReports(top, suites ?? [])).map(({ found }) => found));
  // Room is left for the rest of its line (FM-51).
  const bytes = Buffer.byteLength(JSON.stringify(journal.raw(name)));
  if (bytes > LONGEST_LINE - 1024) errors.push(`too long: ${bytes} bytes, ${LONGEST_LINE - 1024} at most`);
  const said = "instead" in judged ? judged.instead : undefined;
  const whole = said?.startsWith(GOES_AGAINST);
  const instead = said === undefined ? {} : { instead: whole ? said : said.slice(0, LONGEST_REASON) };
  // Said already, if a stop came between the two lines: but what was passed, and does not pass any more, is said.
  if (!state.launch?.judged || errors.length > 0)
    journal.add({
      kind: "judged",
      launches: [name],
      by: "script",
      passed: errors.length === 0,
      errors,
      ...instead,
    });
  if (!("returned" in judged) || errors.length > 0) return;
  journal.add({ kind: "accepted", launch: name, activity, result: judged.result });
}
