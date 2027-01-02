// What moved in the files during a launch or a pass of the tests: seen, put back or left, and said (CG-14, CG-8A).
import { basename, join, normalize, relative, resolve } from "node:path";
import { SET_UP } from "../agents/index.ts";
import {
  type Action,
  AGAINST,
  type Ask,
  beforeCode,
  endedWell,
  failedIn,
  filesSaid,
  type Given,
  type Held,
  isShown,
  KNOWLEDGE,
  type Line,
  LOCAL,
  lastFiles,
  lastSeen,
  listOfTexts,
  moving,
  type Pause,
  passedIn,
  plannedFiles,
  RESTORE,
  type Results,
  type Run,
  readSetUp,
  type State,
  skippedIn,
  stateAfter,
  TEST_ITEM,
  TRIES_IN,
  touchedIn,
  WAVES,
  type Wave,
} from "../domain/index.ts";
import {
  allIn,
  imprint,
  isFile,
  isFolder,
  isLink,
  read,
  removeFolder,
  removeWhole,
  write,
} from "../files/index.ts";
import { type Journal, keepLock } from "../journal/index.ts";
import { commandIn, testItem } from "../knowledge/index.ts";
import { launchMark } from "../process/index.ts";
import { markOf, messageOf } from "../report/index.ts";
import { tellCommand } from "../settings/index.ts";
import { removeResults, runTell } from "../shell/index.ts";
import {
  between,
  type Change,
  changedSince,
  ignoredBy,
  indexLock,
  lookInside,
  madeOn,
  markedCommit,
  namesFollowed,
  type Point,
  position,
  putBack,
  saveAsBefore,
  saveStaged,
  takePoint,
  unseenSince,
  unstage,
  withThose,
} from "../workspace/index.ts";

export interface Begun {
  /** The top of the project. */
  readonly top: string;
  readonly journal: Journal;
  readonly held: Held;
  /** The files that set up Runizer and the harnesses, as they were at the start. */
  set_up: Map<string, string>;
  /** The human closes the work: written when it goes on (CG-B4). */
  readonly close: Given["close"];
  /** Until a line holds it. */
  limit: Given["limit"];
}

/** The journals and pages of the works before are among them; those of this one change all the time. */
export const setUpOf = (top: string, { kept }: Journal): Begun["set_up"] =>
  imprint(top, [".runizer", TEST_ITEM, ...SET_UP.files], [LOCAL, relative(top, kept), ...SET_UP.but]);

/** What no task may name (RN-30), nor any operation correct: knowledge, and what sets up Runizer or a harness. */
export const isClosed = (path: string): boolean =>
  [KNOWLEDGE, ".runizer", ...SET_UP.files].some((one) => `${normalize(path)}/`.startsWith(`${one}/`));

export const setUpNames = ({ top, journal, set_up }: Begun): string[] => [
  ...set_up.keys(),
  ...setUpOf(top, journal).keys(),
];

/**
 * They would take effect at the next launch: whoever changed them, an agent, the tests or somebody else, nothing goes
 * on with them (CG-24).
 */
export function setUpChanged({ top, journal, set_up }: Begun): string[] {
  const now = setUpOf(top, journal);
  const differ = (path: string) => set_up.get(path) !== now.get(path);
  return [...new Set([...set_up.keys(), ...now.keys()])].filter(
    // Written by us, then cut before its commit, the item is as we would write it again (KN-27).
    (path) => differ(path) && !(path === TEST_ITEM && isItemWritten({ top, journal })),
  );
}

/** The item of the test command that this work found and tried, or nothing. */
export function itemOfWork({ top, journal }: Pick<Begun, "top" | "journal">) {
  const { lines } = journal.read();
  const state = stateAfter(lines);
  const found = state?.accepted["test-command"];
  if (!state || !found || !isShown(state)) return null;
  const { from } = Object(found.result["fields"]);
  const { at = "" } = lines.find((one) => one.kind === "accepted" && one.launch === found.launch) ?? {};
  return testItem(top, state.created.settings, journal.clean(String(from)), at);
}

function isItemWritten(begun: Pick<Begun, "top" | "journal">): boolean {
  const item = endedWell(begun.journal.read().lines) ? itemOfWork(begun) : null;
  return item !== null && item.old === item.text;
}

/** Whether an item, as a commit holds it, keeps the commands that this work tried: a hook may have written others. */
export function keepsTried(begun: Pick<Begun, "top" | "journal">): (item: string) => boolean {
  const tried = JSON.stringify(commandIn(itemOfWork(begun)?.text ?? ""));
  return (item) => JSON.stringify(commandIn(item)) === tried;
}

const setUpKept = (top: string) => join(top, LOCAL, "set-up.json");
/** On disk, as a stop must not make those that an agent changed pass for those of the human (CG-24). Written
 * again before each action, as an agent can write there. */
export const keepSetUp = ({ top, set_up }: Pick<Begun, "top" | "set_up">): void => {
  const text = JSON.stringify([...set_up]);
  if (read(setUpKept(top)) !== text) write(setUpKept(top), text);
};
export const keptSetUp = (top: string): Begun["set_up"] | undefined => readSetUp(read(setUpKept(top)) ?? "");

/** Whole or not at all: its absence says that the work is over. */
export const forgetRestore = (top: string): void => removeWhole(join(top, RESTORE));

/** What a launch may have written over in `local/`: the next program would believe it (CG-06, CG-24). */
export function keepOurs(begun: Begun): void {
  // First: a lock that is not ours any more stops all.
  keepSetUp(begun);
  keepLock(begun.top, begun.held);
}

/** What a stop cut and that is put back: where the copies are, and the names (CG-90). */
export interface Undone {
  readonly saved?: string;
  readonly undone?: string;
}

/**
 * The work stops at this line, and goes on at the next start (CG-91, CG-93). While the project is elsewhere, it holds
 * no state of the files.
 */
export async function pause(
  begun: Begun,
  reason: Pause["reason"],
  text: string,
  files?: Point,
  undone: Undone = {},
): Promise<void> {
  keepOurs(begun);
  const state = stateAfter(begun.journal.read().lines);
  const work = state && moving(state);
  const away = work && (await awayFromIt(begun.top, work)) !== null;
  // One that ended and is not compared keeps its work: what differs from this, once back, is named (CG-89).
  const { ended, changed, cut } = work?.launch ?? {};
  const held = files ?? (away && !(ended && !changed && !cut) ? undefined : await takePoint(begun.top));
  begun.journal.add({
    ...{ kind: "paused", reason, text: text.slice(0, LONGEST_WORDS), ...undone },
    ...(held ? { files: held } : {}),
    ...takenLimit(begun),
  });
  await tell(begun);
}

/** The new limit goes in one line, the first that this start writes of itself: whatever it is, it is not lost (CG-75). */
export function takenLimit(begun: Begun): { readonly limit?: NonNullable<Given["limit"]> } {
  const { limit } = begun;
  begun.limit = null;
  return limit ? { limit } : {};
}

/** The human is told of the last line, if they have set how (CG-6A). A failure changes nothing: it is noted (CG-6C). */
export async function tell({ top, journal }: Begun, how?: "ended" | "defect"): Promise<void> {
  try {
    const message = messageOf(journal.read().lines, top, how);
    const command = message && tellCommand();
    if (command) await runTell(command, JSON.stringify(message), launchMark(top, message.wave, "tell"));
  } catch (error) {
    write(join(journal.folder, "tell.txt"), `${error instanceof Error ? error.message : error}\n`);
  }
}
/** The human is asked; what they do meanwhile in the folder is compared with its state now (CG-89). */
export async function ask(begun: Begun, line: Ask): Promise<void> {
  keepOurs(begun);
  // Their answer holds for what they read, so it is whole (WV-26).
  const why = line.cause === AGAINST ? line.why : line.why.slice(0, LONGEST_WORDS);
  begun.journal.add({ ...line, why, files: await takePoint(begun.top) });
  await tell(begun);
}
/** The rest is in the raw output. */
export const LONGEST_WORDS = 1000;

/** A repository inside the project, a file that cannot be read: what would be done there could not be undone. */
const outOfReach = ({ out_of_reach }: Awaited<ReturnType<typeof lookInside>>): string | null =>
  out_of_reach.length > 0
    ? `nothing here can be seen nor put back, take it away: ${out_of_reach.join(", ")}`
    : null;
export const unreachable = async (top: string): Promise<string | null> => outOfReach(await lookInside(top));

/** The name of what this run leaves beside the journal: another one each time that it goes back. */
export const nameNow = ({ within, directions }: Run): string =>
  `${within?.run ?? "work"}${directions.length > 0 ? `-${directions.length + 1}` : ""}`;
/** What the project said when it refused the commit: the diagnosis reads it there. */
export const wordsOfCommit = (run: Run): string => `commit-${nameNow(run)}`;

/** Somebody went to another branch or commit: the work waits until the project is back. Nothing blocks a closing (WV-91). */
export async function pausedAway(begun: Begun, state: State, note?: string): Promise<boolean> {
  const moved = state.state === "closing" ? null : await movedSince(begun.top, state);
  if (moved === null) return false;
  // Not while files are still to be undone, as after a cut: `note` is there.
  const more = note === undefined ? await committedSince(begun.top, state) : null;
  const or = more
    ? `. Or start again if this commit is right: it is taken as it is, and what it changes of this work is tested and read again. Its files: ${namesIn(begun, more.files, "committed") || `none outside ${WAVES}`}. ${more.said}`
    : (note ?? "");
  await pause(begun, "project-moved", `${moved}${or}`, more ? await takePoint(begun.top) : undefined);
  return true;
}

/** Where the copies of what is undone go: the same for each try at one cut, another one after any line. */
export const cutName = (lines: readonly Line[]): string => `cut-${lines.at(-1)?.n}`;

/** The index is reset, what only it holds being copied first. A lock left behind keeps git out of it. */
export async function unstageKept({ top, journal }: Begun, name: string): Promise<void> {
  if (await indexLock(top)) return;
  await saveStaged(top, journal.copiesOf(name));
  await unstage(top);
}

/**
 * What has no line of its end never happened (CG-90): the files go back to the last state that a line of the journal
 * holds, what differed being copied first. The set-up files are left as they are, and seen as changed (CG-24): the
 * one that was cut may have written over what is kept of them in `local/`.
 */
export async function goBack(begun: Begun): Promise<Undone> {
  const { top, journal } = begun;
  const { lines } = journal.read();
  const point = lastFiles(lines);
  if (!point) return {};
  const name = cutName(lines);
  await unstageKept(begun, name);
  const all = await changedSince(top, point);
  const set_up = setUpNames(begun);
  const changes = all.filter((one) => !set_up.includes(one.path));
  for (const { path } of all.filter((one) => set_up.includes(one.path)))
    begun.set_up.set(path, "not as the journal holds it");
  keepSetUp(begun);
  if (changes.length > 0) await putBack(top, point, changes, journal.copiesOf(name));
  // Those of a first try at this, that a stop cut too.
  const folders = journal.copies(name);
  const copied = folders.flatMap((folder) =>
    allIn(folder).filter((one) => isLink(join(folder, one)) || !isFolder(join(folder, one))),
  );
  const paths = [...new Set([...changes.map((one) => one.path), ...copied])];
  return {
    ...(folders.length > 0 ? { saved: folders.map((one) => relative(top, one)).join(", ") } : {}),
    ...(paths.length > 0 ? { undone: namesIn(begun, paths, "undone") } : {}),
  };
}

/** A `close` that stops here is in no line: it says so (spec-07, section 4). */
export const untaken = ({ close }: Begun) =>
  close ? ". `close` was not done: type it again once this is put right" : "";

/** What a line of the journal can hold of a long list of files (FM-51); the first one is always there. */
export function firstOf<T>(all: readonly T[], path: (one: T) => string): T[] {
  let size = 0;
  return all.slice(0, 100).filter((one, index) => {
    size += path(one).length;
    return index === 0 || size <= 10_000;
  });
}

type Compare = Extract<Action, { do: "compare" }>;

/**
 * Whether no agent may change this path (`limits.off_limits`): what is listed, with all that is under it, and the folders
 * above, by their names, as a link or a file may have taken their place.
 */
export function barredBy({ created }: State): (path: string) => boolean {
  const listed = (created.settings.off_limits ?? []).map((one) => one.replace(/\/+$/, ""));
  return (path) =>
    listed.some((one) => path === one || path.startsWith(`${one}/`) || one.startsWith(`${path}/`));
}

/**
 * The code of the tests runs with our rights, and may write anywhere. What it changes in the files that git follows, or that the work made,
 * is put back (EN-39): it is no part of the work. The rest may be of the human: it is copied, said, and left. Returns what is put back.
 */
export async function doOthers(
  { top, journal }: Begun,
  state: State,
  { tests, before }: { tests: string; before: Point },
): Promise<string[]> {
  // Somebody went elsewhere: these files are not those of before. The next step sees it, and stops.
  if (await movedSince(top, state)) return [];
  // First: an ignored file that was staged by force would pass for a file of the project.
  await unstage(top);
  const since = await changedSince(top, before);
  if (since.length === 0) return [];
  const ours = (state.what === "run" && state.changed?.files) || [];
  const kept = new Set([...(await namesFollowed(top)), ...ours.map((one) => one.path)]);
  const say = async (changes: Change[], put_back: boolean) => {
    if (changes.length === 0) return;
    const copies = journal.copiesOf(put_back ? `${tests}-written` : tests);
    if (put_back) await putBack(top, before, changes, copies);
    else await saveAsBefore(top, before, changes, copies);
    const nothing = put_back ? "removed" : "added";
    journal.add({
      ...{ kind: "foreign-change", files: firstOf(changes, (one) => one.path).map((one) => one.path) },
      ...{ put_back, saved: changes.some((one) => one.how !== nothing) ? relative(top, copies) : null },
    });
  };
  // What no agent may touch, its code may not either (CG-14).
  const isOurs = (path: string) => kept.has(path) || barredBy(state)(path);
  const theirs = since.filter((one) => isOurs(one.path));
  await say(theirs, true);
  await say(
    since.filter((one) => !isOurs(one.path)),
    false,
  );
  return theirs.map((one) => one.path);
}

export function branchOf(state: State): string {
  const { origin, branch } = state.created.repositories.main;
  if (state.what === "run") return beforeCode(state) ? origin : branch;
  const last = state.runs.at(-1);
  return last ? branchOf(last) : origin;
}

/** A stop between the branch and its line: it is made, and the project is on it (EN-35). */
export async function branchMade(top: string, run: State): Promise<boolean> {
  if (run.what !== "run" || !beforeCode(run)) return false;
  const { branch, commit } = run.created.repositories.main;
  const at = await position(top);
  return at.branch === branch && at.commit === commit;
}
export const awayFromIt = async (top: string, work: State) =>
  (await branchMade(top, work)) ? null : movedSince(top, work);

/** Where this work, or the last run of this wave, left the project: at its own commit, or at one taken since (CG-91). */
async function leftAt(top: string, work: State) {
  const last = work.what === "wave" ? work.runs.at(-1) : undefined;
  const { created, stands_on } = last ?? work;
  const from = stands_on ?? created.repositories.main.commit;
  // The commit of a run is not in the journal, that it holds: git finds it by its mark (CG-84). Seen once, when the
  // closing began: the same mark may be on another commit since.
  const own = (work.what === "wave" && work.closes_at) || null;
  const marked = !own && last?.committed ? await markedCommit(top, markOf(created, "run"), from) : null;
  return { branch: branchOf(last ?? work), commit: own ?? marked ?? from };
}

/** Where the project went, if it is not where this work, or the last run of this wave, left it. */
export async function movedSince(top: string, work: State): Promise<string | null> {
  const now = await position(top);
  if (now.merging) return "a merge is under way in the project: commit it, or `git merge --abort`";
  const { branch, commit } = await leftAt(top, work);
  return now.branch === branch && now.commit === commit ? null : awayFrom(now, branch, commit);
}

/** What was committed on top of where this work left its branch, if nothing else moved. */
export async function committedSince(top: string, work: State) {
  const now = await position(top);
  const { branch, commit } = await leftAt(top, work);
  if (now.merging || now.branch !== branch || !now.commit || now.commit === commit) return null;
  const made = await madeOn(top, commit);
  return made && { ...made, to: now.commit };
}
type Position = Awaited<ReturnType<typeof position>>;
const awayFrom = (now: Position, branch: string | null, commit: string | null): string =>
  `the project is now on ${now.branch ?? "no branch"} at ${now.commit}, and this work on ${branch ?? "no branch"}${commit ? ` at ${commit}` : ""}: ${
    now.branch !== branch
      ? `git switch ${branch}`
      : `git branch mine-${now.commit?.slice(0, 7)} && git reset --soft ${commit}, which changes no file and keeps on that branch what was committed, to merge once this work is over`
  }`;

/** What moved during a launch: undone if it had to change nothing (CG-14), with a copy (CG-8A). */
export async function doCompare(
  begun: Begun,
  state: State,
  results: Results,
  { launch: name, undo: mayUndo, ...action }: Compare,
) {
  const { top, journal } = begun;
  // One that was stopped goes back to the last state before it: what a pause held since is its own work (CG-16).
  let restore = action.restore;
  if (state.launch?.ended?.ended === "stopped") {
    const { lines } = journal.read();
    const at = lines.findIndex((one) => one.kind === "launch-started" && one.launch === name);
    restore = lastFiles(lines.slice(0, at + 1)) ?? restore;
  }
  // What it wrote is looked at once the project is back.
  if (await pausedAway(begun, state)) return;
  // What the code changes is seen as a whole, from its first launch.
  const { began, changed: before } =
    state.what === "run" && !mayUndo ? state : { began: null, changed: null };
  const since = began?.at ?? action.since;
  // An agent that runs the tests leaves it: it is no part of the change.
  for (const suite of state.created.settings.test) removeResults(top, suite);
  // On another branch, these files are not those of before: writing the old ones there would spoil it.
  const moved = await movedSince(top, state);
  // First: an ignored file that was staged by force would pass for a file of the project.
  if (!moved) await unstage(top);
  let after = await takePoint(top, restore);
  const all = await between(top, began?.restore ?? restore, after);
  const undo = mayUndo && !moved;
  const seen = mayUndo ? null : await unseenSince(top, since, after);
  // By a rule that this launch, or somebody else since, has written.
  const hidden = mayUndo ? null : await ignoredBy(top);
  const during = began ? (await between(top, restore, after)).map((one) => one.path) : [];
  const ours = [...during, ...(before?.files.map((one) => one.path) ?? [])];
  // Not a part of the change, and not put back either: the human may have given a right. They are named next (CG-24).
  const set_up = setUpNames(begun);
  let changes = all.filter(
    ({ how, path }) =>
      !set_up.includes(path) &&
      // What moved between two launches is of the tests or of somebody else, and was said.
      (!began || ours.includes(path)) &&
      (how !== "added" || !hidden?.has(path)),
  );
  // For a launch that may change nothing, all is put back: nobody asks whose it was.
  const mine = mayUndo ? [] : listOfTexts(journal.raw(name, YOURS));
  // Put back whoever named them, and whatever the launch had the right to do (CG-14).
  const isBarred = barredBy(state);
  const forbidden = moved ? [] : (await between(top, restore, after)).filter((one) => isBarred(one.path));
  changes = changes.filter((one) => !isBarred(one.path));
  // Knowledge changes nowhere else than by the script (KN-20): what this launch wrote there goes, whoever named it.
  const written = mayUndo || moved ? [] : changes.filter((one) => one.path.startsWith(`${KNOWLEDGE}/`));
  changes = changes.filter((one) => !written.includes(one));
  const unnamed = mayUndo
    ? []
    : namedByNobody(top, changes, [
        ...plannedFiles(results),
        ...(before?.files.map((one) => one.path) ?? []),
        ...(filesSaid(journal.raw(name)) ?? changes.map((one) => one.path)),
      ]);
  const of_tests = writtenByTests(journal);
  // Written by somebody else since the code began, and left alone until this launch.
  const named = before?.files.map((one) => one.path) ?? [];
  const came = began
    ? (await between(top, began.restore, restore))
        .map((one) => one.path)
        .filter((path) => !named.includes(path) && !of_tests.includes(path))
    : [];
  const yours = changes.filter(
    (one) =>
      came.includes(one.path) ||
      (one.how !== "added" &&
        mine.includes(one.path) &&
        !(unnamed.includes(one) && of_tests.includes(one.path))),
  );
  const copies = journal.copiesOf(name);
  const out = moved || seen?.shown.length ? [] : unnamed.filter((one) => !yours.includes(one));
  // Apart from what the human had written, as a folder is filled once.
  const of_human = yours.length > 0 ? journal.copiesOf(`${name}-yours`) : copies;
  if (out.length > 0) await putBack(top, began?.restore ?? restore, out, copies);
  // As before this launch: what the human wrote there meanwhile stays. In copies of their own, as a folder is filled once.
  const of_knowledge = journal.copiesOf(`${name}-knowledge`);
  const refused = [...written, ...forbidden];
  if (refused.length > 0) await putBack(top, restore, refused, of_knowledge);
  if (out.length + written.length + forbidden.length > 0) {
    after = await takePoint(top, restore);
    changes = changes.filter((one) => !out.includes(one));
  }
  if (undo) await putBack(top, restore, changes, copies);
  else if (yours.length > 0) {
    const held = await withThose(top, began?.restore ?? restore, restore, came);
    const names = yours.map((one) => one.path);
    await saveAsBefore(
      top,
      held,
      (await between(top, held, after)).filter((one) => names.includes(one.path)),
      of_human,
    );
  }
  const copied = undo
    ? changes.some((one) => one.how !== "removed")
    : yours.length > 0 || out.some((one) => one.how !== "removed");
  const kept_back = written.some((one) => one.how !== "removed");
  const { ignored } = seen ?? (await unseenSince(top, since, restore));
  // New, or of the human and written over: nobody can tell, and a secret must not go in a commit.
  const shown = seen?.shown.slice(0, 20).join(", ");
  const now = await lookInside(top);
  if (!now.local_not_ours) removeFolder(join(top, TRIES_IN));
  // Those that git ignores have no copy to put back. Of this launch alone: another one has failed for its own.
  // Of this try alone: what the human wrote during a stop is not its own. Without a list, nothing to look for.
  const unseen = state.created.settings.off_limits
    ? (await unseenSince(top, state.launch?.started.at ?? action.since, restore)).ignored
    : [];
  const left = unseen.filter(isBarred);
  const copy = forbidden.some((one) => one.how !== "removed") ? relative(top, of_knowledge) : null;
  const off = [
    // Before the names: they may be cut.
    ...(copy ? [`as it was written, it is in ${copy}`] : []),
    ...(forbidden.length > 0 ? [`put back: ${forbidden.map((one) => one.path).join(", ")}`] : []),
    ...(left.length > 0 ? [`ignored by git, so left as written: ${left.join(", ")}`] : []),
  ].join("; ");
  // The line holds the first ones only.
  journal.keepRaw(name, changes, CHANGES);
  journal.add({
    ...{
      kind: "changed",
      launch: name,
      count: changes.length,
      files: firstOf(changes, (one) => one.path),
      yours: firstOf(yours, (one) => one.path).map((one) => one.path),
      ignored: firstOf(ignored, (path) => path).slice(0, 20),
      ignored_count: ignored.length,
      // Elsewhere, the folder holds the files of another branch.
      after: undo || moved ? restore : after,
      undone: undo && changes.length > 0,
      ...(out.length > 0 ? { taken_out: firstOf(out, (one) => one.path).map((one) => one.path) } : {}),
      ...(out.length > 0 && of_human !== copies ? { taken_out_saved: relative(top, copies) } : {}),
      ...(written.length > 0
        ? { knowledge: firstOf(written, (one) => one.path).map((one) => one.path) }
        : {}),
      ...(kept_back ? { knowledge_saved: relative(top, of_knowledge) } : {}),
      ...(off ? { off_limits: off.slice(0, LONGEST_WORDS) } : {}),
    },
    saved: copied ? relative(top, of_human) : null,
    // CG-87: what is written there is neither seen nor put back.
    moved:
      moved ??
      (now.local_not_ours
        ? ".runizer/waves or .runizer/local is not a folder of ours any more"
        : (outOfReach(now) ??
          (shown
            ? `git ignored these files before, does not any more, and they were written: ${shown}. Whose they are cannot be told: take them away, or have git ignore them again`
            : null))),
  });
}

/**
 * What a build or a try left (RN-51): changed, and neither planned nor said. A rule of what git ignores would let out
 * what it hid.
 */
function namedByNobody(top: string, changes: readonly Change[], named: readonly string[]): Change[] {
  return changes.filter(({ path }) => basename(path) !== ".gitignore" && !isNamed(top, path, named));
}
/** By its name, or that of a folder above it. */
export const isNamed = (top: string, path: string, named: readonly string[]): boolean =>
  named
    .map((one) => relative(top, resolve(top, one)))
    .some((one) => path === one || path.startsWith(`${one}/`));

/** Some of them, and where all are: none is taken without a name (CG-24, CG-89). */
export function namesIn({ top, journal }: Begun, paths: readonly string[], file: string): string {
  const names = paths.slice(0, 10).join(", ").slice(0, 500);
  if (paths.length <= 10 && names === paths.join(", ")) return names;
  const all = join(journal.folder, `${file}.txt`);
  write(all, `${paths.join("\n")}\n`);
  return `${names} (${paths.length} in all, listed in ${relative(top, all)})`;
}

/** What the tests write, an agent that runs them writes again: a report, a cache. Nobody made it. */
function writtenByTests(journal: Journal): string[] {
  let running = false;
  return journal.read().lines.flatMap((one) => {
    if (one.kind === "tests-started" || one.kind === "tests-ended") running = one.kind === "tests-started";
    return running && one.kind === "foreign-change" && !one.put_back ? one.files : [];
  });
}

/** The files that hold work of the human when the code begins: they may have made some since the start. */
export const YOURS = "yours.json";
/** All that a launch changed, without what goes in no commit. */
export const CHANGES = "changes.json";

/** By their names: removed, renamed, ignored, or not reached any more. One that the runner says it left aside is said so. */
export function noLonger(begun: Read, run: Run): string[] {
  const { departure, complete, within } = run;
  const last = lastSeen(run);
  if (!departure || !last) return [];
  return goneFrom(begun, { departure, last: last.tests, complete: complete !== null }, within?.before ?? []);
}
/** The same of a complete pass of a closing, that no reader judges: said before the pass ends, and so before it becomes
 * the one that the next is compared with. What is red is said elsewhere. */
export function sayGoneAtClosing(
  { top, journal }: Pick<Begun, "top" | "journal">,
  { whole, runs }: Wave,
  last: string,
): void {
  if (!whole) return;
  const { failed } = failedIn(journal.raw(last));
  const gone = goneFrom({ top, journal }, { departure: whole.pass.tests, last, complete: true }, runs);
  sayGone(
    journal,
    gone.filter((name) => !failed.includes(name)),
    "at the closing: ",
  );
}
export function sayGone(journal: Journal, gone: readonly string[], who: string): void {
  if (gone.length === 0) return;
  const text = `${who}Tests that passed before the change, and that no pass shows now (${gone.length}): ${gone.slice(0, 10).join(", ")}${gone.length > 10 ? "…" : ""}`;
  // Said already, if a stop came between this line and the next one.
  if (!journal.read().lines.some((one) => one.kind === "noted" && one.text === text))
    journal.add({ kind: "noted", what: "tests-gone", text });
}

type Read = { readonly top: string; readonly journal: Pick<Journal, "raw"> };
function goneFrom(
  { top, journal }: Read,
  { departure, last, complete }: { departure: string; last: string; complete: boolean },
  runs: readonly Run[],
): string[] {
  const raw = journal.raw(last);
  const now = new Set(passedIn(raw));
  const skipped = new Set(skippedIn(raw));
  // Of a partial pass, those that it looked for: of the others, it says nothing.
  const asked = complete ? null : new Set(touchedIn(raw).asked);
  // A test that a run done since has added is only in its partial pass.
  const since = runs.flatMap(({ state, partial }) =>
    state === "done" && partial && numberOf(partial.tests) > numberOf(departure) ? [partial.tests] : [],
  );
  const shownSince = since.flatMap((pass) => {
    const its = journal.raw(pass);
    const { beside } = touchedIn(its);
    // The files that it showed as tests, each in the folder of its suite. One removed since is still told.
    return passedIn(its).filter((name) => {
      const files = beside.filter((one) => one.name === name);
      return skipped.has(name) || files.length === 0 || files.some(({ file }) => !isFile(join(top, file)));
    });
  });
  return [...new Set([...passedIn(journal.raw(departure)), ...shownSince])]
    .filter((name) => !now.has(name) && (!asked || asked.has(name)))
    .map((name) => (skipped.has(name) ? `${name} (skipped)` : name));
}
const numberOf = (pass: string): number => Number(pass.slice(1));
