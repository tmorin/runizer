// The conditions to start, then the journal (WV-02). Refused, nothing is written (CG-21).
import { join, relative } from "node:path";
import { HARNESSES_KNOWN, harnessesInstalled, wrongTools } from "../agents/index.ts";
import {
  type Asked,
  acceptStart,
  underWay as actionUnderWay,
  decide,
  filesAtStop,
  fromJsonOrNothing,
  type Given,
  type Held,
  INDEX,
  isAsking,
  isOver,
  type Line,
  LOCAL,
  lastFiles,
  leavesNothing,
  moving,
  NEEDS,
  notOurs,
  PASS_BEFORE,
  type Problem,
  proposedIn,
  RESTORE,
  Refusal,
  resultsOf,
  type Seen,
  type Suite,
  stateAfter,
  TEST_ITEM,
  WAVES,
  whyNotAnswered,
} from "../domain/index.ts";
import { hashOf, isFolder, isWithin, lastWritten, matching, read, removeFolder } from "../files/index.ts";
import { freeLock, HOW_TO_DROP, Journal, lockOf, takeLock, takeOver, works } from "../journal/index.ts";
import { placeOf, rememberedTest } from "../knowledge/index.ts";
import {
  gitLeftBy,
  killLeftBy,
  leftOfAction,
  myself,
  now,
  random,
  sleep,
  stopwatch,
  system,
} from "../process/index.ts";
import { whereIs } from "../report/index.ts";
import { SETTINGS, settle } from "../settings/index.ts";
import {
  atHead,
  branchTaken,
  follows,
  hideLocal,
  ignores,
  indexLock,
  isKept,
  look,
  pushTarget,
  takePoint,
} from "../workspace/index.ts";
import { remembered } from "./before.ts";
import { type Begun, forgetRestore, keepSetUp, keptSetUp, setUpOf } from "./compare.ts";
import { makeIndex, placeOfIndex, shelfOf, unreadable } from "./knowledge.ts";
import { refusedProposal } from "./learn.ts";

/** A new work, or the one that is there: `from`, the lines already shown. The one that works already goes on alone. */
export async function begin({ place, asked, ...given }: Given): Promise<{
  readonly begun: Begun | { readonly top: string; readonly held: Held };
  readonly from: number;
}> {
  return asked ? { begun: await beginNew(place, asked), from: 0 } : goOn(place, given);
}

/** The first steps after a stop (spec-07, section 4): one program only, and nothing of the last one is left. */
async function goOn(
  place: string,
  { answer, close, limit }: Omit<Given, "place" | "asked">,
): ReturnType<typeof begin> {
  const { top, local_not_ours } = await look(place);
  // What it holds would be obeyed: the command of the tests, and the files to put back.
  if (local_not_ours) throw notOurs();
  const dead = top === null ? null : lockOf(top);
  if (top === null || !dead)
    throw new Refusal("CG-B2", [
      {
        found: `Nothing to go on with in this folder${top === null ? "" : lastPage(top)}`,
        type_this: 'runizer start "<what you need>"',
      },
    ]);
  const journal = new Journal(top, dead.wave, now);
  // With its question open, paused, or after a defect, the one that works only tells the human: it is waited for (CG-64).
  const elapsed = stopwatch();
  const telling = () => (answer ? asksIn(journal) : journal.defect !== undefined || pausedIn(journal));
  while (works(top, dead) && telling() && elapsed() < TELLING_AT_MOST_MS) await sleep(50);
  if (works(top, dead) && answer) throw notAnswered(`${dead.wave} works, and asks nothing`);
  if (works(top, dead) && close)
    throw new Refusal("CG-B4", [{ found: `${dead.wave} works`, type_this: "runizer close, again" }]);
  if (works(top, dead) && limit)
    throw new Refusal("CG-75", [
      {
        found: `${dead.wave} works, and its limit changes when it is stopped`,
        type_this: `runizer pause, which cuts the launch under way, then runizer start --cost ${limit.total}`,
      },
    ]);
  if (works(top, dead))
    return { begun: { top, held: dead }, from: Math.max(0, lastOf(journal.read().lines) - 1) };
  const git = await gitLeftBy(dead, GIT_AT_MOST_MS);
  if (git.length > 0)
    throw new Refusal("CG-06", [
      {
        found: `The last program is dead, but its git still works here, perhaps in a hook: ${git.join(", ")}`,
        type_this: `Let it end, or end it (kill ${git.join(" ")}), then start again`,
      },
    ]);
  const lock = await indexLock(top);
  if (lock)
    throw new Refusal("CG-06", [
      { found: `${lock} is there, left by a git that was ended`, type_this: `rm ${lock}, then start again` },
    ]);
  const held: Held = { wave: dead.wave, ...myself() };
  if (!takeOver(top, dead, held)) throw justTaken();
  killLeftBy(top, dead.wave);
  const lines = journal.takeUp();
  if (lines.length === 0) {
    freeLock(top);
    throw new Refusal("CG-B2", [
      { found: "The last start was cut before it began", type_this: 'runizer start "<what you need>"' },
    ]);
  }
  await mustHold(top, lines);
  // A start waits for it; whoever closes is told at once.
  const left = close ? leftOfAction(top, dead.wave, actionUnderWay(lines)?.n) : [];
  if (left.length > 0)
    throw new Refusal("CG-65", [
      {
        found: `What cannot be undone still moves, and nothing is put back before its end: ${left.join(", ")}`,
        type_this: `Let it end, or end it (kill ${left.join(" ")}), then runizer close, again`,
      },
    ]);
  if (limit && asksIn(journal))
    throw new Refusal("CG-75", [
      {
        found: "A question is open: it is answered first",
        type_this: "runizer status, to see what is awaited",
      },
    ]);
  // Before anything else is looked at: no stop loses it (CG-64).
  if (answer) {
    const state = stateAfter(lines);
    const at = state && moving(state);
    const refused = (by: typeof answer.by) =>
      whyNotAnswered(at?.question ?? null, { ...answer, by }, at?.spent ?? 0);
    const wrong = refused(answer.by);
    if (wrong && !refused("typed"))
      throw new Refusal("CG-67", [
        { found: wrong, type_this: `runizer answer ${answer.question} ${answer.option}` },
      ]);
    if (wrong) throw notAnswered(wrong);
    // By a journal of its own: the pages that are there are not ours yet for the one that goes on.
    new Journal(top, dead.wave, now).add({ kind: "question-closed", ...answer });
  }
  // Whoever closes does not answer: the question is closed with nothing more to try (WV-13).
  const before = close ? stateAfter(lines) : null;
  // Over, its restore points are gone: what it left is dropped by hand, as its page says.
  if (before && isOver(before) && !["done", "closed"].includes(before.state) && !decide(before, resultsOf)) {
    throw new Refusal("CG-B4", [
      { found: `${dead.wave} is over`, type_this: "The line on its page drops what it left" },
    ]);
  }
  const open = before && moving(before).question;
  if (close && open && !open.closed)
    new Journal(top, dead.wave, now).add({
      ...{
        kind: "question-closed",
        question: open.opened.question,
        option: "give-up",
        words: null,
        by: close,
      },
    });
  journal.forgetDefect();
  const set_up = keptSetUp(top);
  if (!set_up)
    throw new Refusal("CG-24", [
      {
        found: `${LOCAL}/set-up.json is not there any more: nobody knows if the set-up files changed`,
        type_this: HOW_TO_DROP,
      },
    ]);
  return { begun: { top, journal, held, set_up, close, limit }, from: lastOf(lines) };
}

/** After a cut, the files go back to a state: if it cannot be read, nothing is moved (CG-90). */
async function mustHold(top: string, lines: readonly Line[]): Promise<void> {
  const state = stateAfter(lines);
  const point = lastFiles(lines);
  // Over, and its restore points are gone: nothing is left to do.
  if (!state || !point || filesAtStop(lines) || (isOver(state) && !isFolder(join(top, RESTORE)))) return;
  if (!(await isKept(top, point)))
    throw new Refusal("CG-90", [
      { found: `The files as the journal holds them cannot be read in ${RESTORE}`, type_this: HOW_TO_DROP },
    ]);
}
const GIT_AT_MOST_MS = 10_000;
/** The 10 seconds of the message (CG-6C), and what it takes to end. */
const TELLING_AT_MOST_MS = 15_000;
function asksIn(journal: Journal): boolean {
  const state = stateAfter(journal.read().lines);
  return state !== null && isAsking(moving(state));
}
/** Not for a harness: the program then stays, asleep (CG-92). */
function pausedIn(journal: Journal): boolean {
  const last = journal.read().lines.at(-1);
  return last?.kind === "paused" && last.reason !== "harness-unavailable";
}
const notAnswered = (found: string) =>
  new Refusal("CG-64", [{ found, type_this: "runizer status, to see what is awaited" }]);
/** That of the work written last. */
function lastPage(top: string): string {
  const pages = ["wave", "result"].flatMap((name) => matching(top, `${WAVES}/*/${name}.md`));
  const last = pages.sort((a, b) => (lastWritten(a) < lastWritten(b) ? -1 : 1)).at(-1);
  return last ? `. The page of the last work: ${relative(top, last)}` : "";
}
const lastOf = (lines: readonly Line[]): number => lines.at(-1)?.n ?? 0;
const justTaken = () =>
  new Refusal("CG-06", [
    { found: "Another start has just taken this folder", type_this: "runizer start, to follow it" },
  ]);

/** `needs/<need>.md` stands for the text of the need that was filed there (CG-09). */
function filedNeed(top: string | null, asked: Asked): Asked & { need_filed?: true; unsure?: true } {
  const name = /^(?:\.runizer\/)?needs\/([^/\\\s]+\.md)$/.exec(asked.need.trim())?.[1];
  if (name === undefined || top === null) return asked;
  const text = placeOf(top, `${NEEDS}/${name}`)?.old?.replace(/\r\n?/g, "\n");
  if (text === undefined)
    throw new Refusal("CG-09", [
      { found: `No need is filed as ${name}, in UTF-8`, type_this: `ls ${NEEDS}` },
    ]);
  const [, head = "", body = text] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text) ?? [];
  // As Runizer writes it, or as a human does.
  const said = /^title: (.*)$/m.exec(head)?.[1] ?? "";
  const title = String(fromJsonOrNothing(said) ?? said);
  const need = [title, body.trim()].filter(Boolean).join("\n\n");
  // `from` a work: the words of its agents, that prove nothing of what the human wants (KN-11). Wherever it is said, as
  // a header that cannot be read must not make them those of the human.
  const need_filed = /^\W*from\W*:/im.test(text) || undefined;
  const unsure = (need_filed && !/^from: /m.test(head)) || undefined;
  // What loosens a protection is one question, whatever the form asked for (WV-94).
  const what = proposedIn({ need, need_filed }) ? "run" : asked.what;
  return { ...asked, need, what, ...(need_filed ? { need_filed } : {}), ...(unsure ? { unsure } : {}) };
}

async function beginNew(place: string, given: Asked): Promise<Begun> {
  const [found, harnesses] = await Promise.all([look(place), harnessesInstalled(place)]);
  // The index is made by the script, at each start: its change is nobody's work (KN-02, CG-83).
  const project = {
    ...found,
    changed: found.changed.filter((path) => path !== INDEX || !placeOfIndex(found.top ?? place)),
  };
  const { top } = project;
  const asked = filedNeed(top, given);
  const text = top === null ? undefined : read(join(top, SETTINGS));
  const settled = settle(text);
  let settings = "settings" in settled ? settled.settings : null;
  // Anybody may have written what the commit of departure does not hold: to allow, it does not count (CG-6G).
  const unsure_allow =
    top !== null &&
    settings?.actions?.allow.length &&
    (await atHead(top, SETTINGS, project.commit ?? undefined)) !== text;
  if (settings?.actions && unsure_allow)
    settings = { ...settings, actions: { ...settings.actions, allow: [] } };
  // What the settings do not give, knowledge may (CG-A0), if its result files can still be removed.
  // Untracked, it is nobody's word: an agent may have written it (CG-1A).
  const asked_here = top !== null && settings?.test.length === 0 && (await follows(top, TEST_ITEM));
  const kept = asked_here ? rememberedTest(top) : { test: [] };
  const test_remembered =
    top !== null && kept.test.length > 0 && (await wrongReports(top, kept.test)).length === 0;
  if (settings && test_remembered) settings = { ...settings, ...kept };
  const before = top !== null && settings ? remembered(top, settings.test) : null;
  const push =
    top !== null && settings?.exit === "push" && project.branch !== null
      ? await pushTarget(top, project.branch)
      : null;
  const seen: Seen = {
    ...(push ? { push_to: hashOf(push.target) } : {}),
    ...system,
    place,
    ...project,
    settings,
    test_remembered,
    ...(before ? { tests: before.pass } : {}),
    settings_problems:
      "problems" in settled
        ? settled.problems
        : top === null
          ? []
          : await wrongReports(top, settled.settings.test),
    harnesses,
    known_harnesses: HARNESSES_KNOWN,
    under_way: top === null ? null : underWay(top),
  };
  const created = acceptStart(asked, seen, now(), random(4));
  if (top === null) throw new Error("a start was accepted without a project");
  const wrong = wrongTools(created.harness, created.settings.tools ?? []);
  if (wrong.length > 0) throw new Refusal("CG-18", wrong);
  const refused = await refusedProposal(top, created);
  if (refused)
    throw new Refusal("WV-94", [
      { found: `Your yes would write nothing: ${refused}`, type_this: `Correct ${given.need}, or delete it` },
    ]);
  const taken = await branchTaken(top, created.repositories.main.branch);
  if (taken !== null)
    throw new Refusal("FM-31", [
      { found: `The branch ${taken} exists`, type_this: `git branch -m ${taken} <another name>` },
    ]);
  await hideLocal(top);
  const held = { wave: created.id, ...myself() };
  if (!takeLock(top, held)) throw justTaken();
  const journal = new Journal(top, created.id, now);
  const begun = { top, journal, held, set_up: setUpOf(top, journal), close: null, limit: null };
  // What a crash or a work that was dropped left there, and the raw outputs of the works before (CG-85).
  forgetRestore(top);
  for (const raw of matching(top, `${LOCAL}/waves/*/raw`)) removeFolder(raw);
  keepSetUp(begun);
  await makeIndex(top);
  if (before) journal.keepRaw(PASS_BEFORE, before.names);
  journal.add({ ...created, files: await takePoint(top) });
  const unpointed = (created.settings.index_line ? unreadable(top) : []).map(
    (name) =>
      `${name} is not in UTF-8, too large, or closed to Runizer, which leaves it untouched, and adds no line to the index there (KN-55)`,
  );
  for (const text of [...(await shelfOf(top)).problems, ...unpointed])
    journal.add({ kind: "noted", what: "knowledge", text });
  if (asked.unsure)
    journal.add({
      ...{ kind: "noted", what: "knowledge" },
      text: `${given.need} says \`from:\` outside a header: it is taken as the words of an agent, and proves nothing of what you want (KN-11). If it is yours, close this work, and write this line otherwise`,
    });
  if (unsure_allow)
    journal.add({
      ...{ kind: "noted", what: "settings" },
      text: `${SETTINGS}: the last commit does not hold it with these words, so \`actions.allow\` does not count, and you are asked. Commit it, if you wrote it`,
    });
  if (project.submodules)
    journal.add({
      kind: "noted",
      what: "submodules",
      text: "The inside of the submodules is not covered: what an agent changes there is not seen.",
    });
  return begun;
}

/** The report is removed around each pass, so that an old one never speaks: it cannot be a file of the project. */
export async function wrongReports(top: string, test: readonly Suite[]): Promise<Problem[]> {
  const problems: Problem[] = [];
  for (const { in: folder, report } of test) {
    const path = join(folder, report);
    const no = (found: string, type_this?: string) =>
      problems.push({ found: `test: report: ${found}`, ...(type_this ? { type_this } : {}) });
    if (isFolder(join(top, path))) no(`${report} is a folder`);
    else if (await follows(top, path))
      no(`git follows ${report}`, `git rm --cached ${path}, and add it to .gitignore`);
    else if (!isWithin(top, join(top, path))) no(`${report} leads out of the project`);
    // A file of the human that git does not know would be lost.
    else if (!(await ignores(top, path.replaceAll("*", "x"))))
      no(`git does not ignore ${report}, and it is removed at each pass`, `Add ${path} to .gitignore`);
  }
  return problems;
}

/** What did not end well, or that moves now: one at a time in a folder (CG-06). */
function underWay(top: string): Seen["under_way"] {
  const held = lockOf(top);
  if (!held) return null;
  const { lines, unreadable } = new Journal(top, held.wave, now).read();
  const state = stateAfter(lines);
  const cut = unreadable.length > 0 ? `, and ${unreadable.length} of its lines cannot be read` : "";
  const at = state
    ? `its journal ends at ${lines.at(-1)?.at}, ${whereIs(state)}${cut}`
    : "it has no journal yet";
  return {
    id: held.wave,
    where: at,
    moves: works(top, held),
    over: state !== null && isOver(state) && !leavesNothing(state, lines),
  };
}
