// What moved in the files during a launch or a pass of the tests: seen, put back or left, and said (CG-14, CG-8A).
import { basename, join, relative, resolve } from "node:path";
import { SET_UP } from "../agents/index.ts";
import {
  type Action,
  type Ask,
  beforeCode,
  beforePause,
  filesSaid,
  type Given,
  type Held,
  LOCAL,
  listOfTexts,
  type Pause,
  passedIn,
  plannedFiles,
  RESTORE,
  type Results,
  type Run,
  readHalfDone,
  readSetUp,
  type State,
  TRIES_IN,
} from "../domain/index.ts";
import { imprint, read, removeFolder, removeWhole, write } from "../files/index.ts";
import { type Journal, keepLock, signOfLife } from "../journal/index.ts";
import { markOf } from "../report/index.ts";
import { removeResults } from "../shell/index.ts";
import {
  between,
  type Change,
  changedSince,
  endsWith,
  ignoredBy,
  isMerging,
  look,
  namesFollowed,
  type Point,
  position,
  putBack,
  saveAsBefore,
  takePoint,
  unseenSince,
  unstage,
  withThose,
} from "../workspace/index.ts";

export interface Begun {
  /** The top of the project. */
  readonly top: string;
  readonly journal: Journal;
  held: Held;
  /** The files that set up Runizer and the harnesses, as they were at the start. */
  set_up: Map<string, string>;
  /** When the program before gave its last sign of life, if that tells whose a file is. */
  readonly last_sign: string | null;
  /** The human closes the work: written when it goes on (CG-B4). */
  readonly close: Given["close"];
}

/** The journals and pages of the works before are among them; those of this one change all the time. */
export const setUpOf = (top: string, { kept }: Journal): Begun["set_up"] =>
  imprint(top, [".runizer", ...SET_UP.files], [LOCAL, relative(top, kept), ...SET_UP.but]);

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
  return [...new Set([...set_up.keys(), ...now.keys()])].filter((path) => set_up.get(path) !== now.get(path));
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

/** The work stops at this line, and goes on at the next start (CG-91, CG-93). */
export async function pause(
  begun: Begun,
  reason: Pause["reason"],
  text: string,
  files?: Point,
): Promise<void> {
  keepOurs(begun);
  begun.journal.add({
    ...{ kind: "paused", reason, text: text.slice(0, LONGEST_WORDS) },
    files: files ?? (await takePoint(begun.top)),
  });
}
/** The human is asked; what they do meanwhile in the folder is compared with its state now (CG-89). */
export async function ask(begun: Begun, line: Ask): Promise<void> {
  keepOurs(begun);
  const why = line.why.slice(0, LONGEST_WORDS);
  begun.journal.add({ ...line, why, files: await takePoint(begun.top) });
}
/** The rest is in the raw output. */
export const LONGEST_WORDS = 1000;

/** Somebody went to another branch or commit: the work waits until the project is back. Nothing blocks a closing (WV-91). */
export async function pausedAway(begun: Begun, state: State, note = ""): Promise<boolean> {
  const moved = state.state === "closing" ? null : await movedSince(begun.top, state);
  if (moved !== null) await pause(begun, "project-moved", `${moved}${note}`);
  return moved !== null;
}

/** Files are about to be moved: a stop in the middle, and they are as they were at `point` again (EN-37). */
export async function aboutToMove(begun: Begun, point: Point, paths: readonly string[]): Promise<void> {
  const { top, journal, held } = begun;
  const n = beforePause(journal.read().lines)?.n;
  write(halfDone(top), JSON.stringify({ wave: held.wave, n, ...(await position(top)), point, paths }));
}

/** A `close` that stops here is in no line: it says so (spec-07, section 4). */
export const untaken = ({ close }: Begun) =>
  close ? ". `close` was not done: type it again once this is put right" : "";

/** The files that the last program was moving when it was cut are as before again. Returns where the copies are, if one was made. */
export async function undoHalfDone(begun: Begun, state: State): Promise<string | null> {
  const { top, journal, held } = begun;
  const half = readHalfDone(read(halfDone(top)) ?? "");
  if (half?.wave !== held.wave || half.n !== beforePause(journal.read().lines)?.n) return null;
  const { point, paths, branch, commit } = half;
  // Somebody went elsewhere since: these files are not those of before (CG-14).
  const at = await position(top);
  if (at.branch !== branch || at.commit !== commit) {
    if (state.state !== "closing" && state.state !== "closed")
      await pause(begun, "project-moved", `${awayFrom(at, branch, commit)}${untaken(begun)}`);
    return null;
  }
  const moved = (await changedSince(top, point)).filter((one) => paths.includes(one.path));
  const copies = journal.copiesOf(`cut-${half.n}`);
  await putBack(top, point, moved, copies);
  return moved.some((one) => one.how !== "removed") ? relative(top, copies) : null;
}
/** These are not put back any more, whatever was being done with them. */
export function spare(top: string, theirs: readonly string[]): void {
  const half = readHalfDone(read(halfDone(top)) ?? "");
  if (half)
    write(
      halfDone(top),
      JSON.stringify({ ...half, paths: half.paths.filter((one) => !theirs.includes(one)) }),
    );
}
export const beingMoved = (top: string): readonly string[] =>
  readHalfDone(read(halfDone(top)) ?? "")?.paths ?? [];

/** The dates count from now on: what was written before has been looked at. */
export function forgetSign(begun: Begun): void {
  const { last_sign: _, ...held } = begun.held;
  begun.held = held;
  signOfLife(begun.top, held);
}
const halfDone = (top: string) => join(top, RESTORE, "half-done.json");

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
  const theirs = since.filter((one) => kept.has(one.path));
  await say(theirs, true);
  await say(
    since.filter((one) => !kept.has(one.path)),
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

/** Where the project went, if it is not where this work, or the last run of this wave, left it. */
export async function movedSince(top: string, work: State): Promise<string | null> {
  const last = work.what === "wave" ? work.runs.at(-1) : undefined;
  // The commit of a run is not in the journal, that it holds: git finds it by its mark (CG-84).
  if (!last?.committed) return movedTo(top, last ?? work);
  // Seen once, when the closing began: the same mark may be on another commit since.
  if (work.what === "wave" && work.closes_at) return movedTo(top, last, work.closes_at);
  const { commit } = await position(top);
  const there = await endsWith(top, markOf(last.created, "run"));
  return movedTo(top, last, there ? commit : null);
}

/** Where the project went, if it is not any more where this work is. `commit`: another one than that of its start. */
async function movedTo(
  top: string,
  state: State,
  commit: string | null = state.created.repositories.main.commit,
): Promise<string | null> {
  if (await isMerging(top)) return "a merge is under way in the project: commit it, or `git merge --abort`";
  const now = await position(top);
  const branch = branchOf(state);
  return now.branch === branch && now.commit !== null && now.commit === commit
    ? null
    : awayFrom(now, branch, commit);
}
type Position = Awaited<ReturnType<typeof position>>;
const awayFrom = (now: Position, branch: string | null, commit: string | null): string =>
  `the project is now on ${now.branch ?? "no branch"} at ${now.commit}, and this work on ${branch ?? "no branch"}${commit ? ` at ${commit}` : ""}: ${
    now.branch !== branch
      ? `git switch ${branch}`
      : `keep what was committed since if you need it (git branch <a name>), then git reset --soft ${commit}, which changes no file`
  }`;

/** What moved during a launch: undone if it had to change nothing (CG-14), with a copy (CG-8A). */
export async function doCompare(
  begun: Begun,
  state: State,
  results: Results,
  { launch: name, restore, undo: mayUndo, ...action }: Compare,
) {
  const { top, journal } = begun;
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
  const out = moved || yours.length > 0 || seen?.shown.length ? [] : unnamed;
  // Seen once more after a stop, it is seen whole.
  const toMove = undo ? changes : out;
  if (toMove.length > 0)
    await aboutToMove(
      begun,
      after,
      toMove.map((one) => one.path),
    );
  if (out.length > 0) {
    await putBack(top, began?.restore ?? restore, out, copies);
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
      copies,
    );
  }
  const copied = undo
    ? changes.some((one) => one.how !== "removed")
    : yours.length > 0 || out.some((one) => one.how !== "removed");
  const { ignored } = seen ?? (await unseenSince(top, since, restore));
  // New, or of the human and written over: nobody can tell, and a secret must not go in a commit.
  const shown = seen?.shown.slice(0, 20).join(", ");
  const now = await look(top);
  if (!now.local_not_ours) removeFolder(join(top, TRIES_IN));
  const inside = now.out_of_reach.join(", ");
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
      after: undo ? restore : after,
      undone: undo && changes.length > 0,
      ...(out.length > 0 ? { taken_out: firstOf(out, (one) => one.path).map((one) => one.path) } : {}),
    },
    saved: copied ? relative(top, copies) : null,
    // CG-87: what is written there is neither seen nor put back.
    moved:
      moved ??
      (now.local_not_ours
        ? ".runizer/waves or .runizer/local is not a folder of ours any more"
        : inside
          ? `nothing here can be seen nor put back, take it away: ${inside}`
          : shown
            ? `git ignored these files before, does not any more, and they were written: ${shown}. Whose they are cannot be told: take them away, or have git ignore them again`
            : null),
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

/** By their names: removed, renamed, ignored, or not reached any more. */
export function noLonger(journal: Journal, { departure, complete }: Run): string[] {
  if (!departure || !complete) return [];
  const now = new Set(passedIn(journal.raw(complete.tests)));
  return [...new Set(passedIn(journal.raw(departure)))].filter((name) => !now.has(name));
}
