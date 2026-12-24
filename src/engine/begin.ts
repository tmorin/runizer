// The conditions to start, then the journal (WV-02). Refused, nothing is written (CG-21).
import { basename, join } from "node:path";
import { HARNESSES_KNOWN, harnessesInstalled } from "../agents/index.ts";
import {
  acceptStart,
  type Given,
  isOver,
  type Problem,
  Refusal,
  type Run,
  type Seen,
  type SettingsRead,
  stateAfter,
} from "../domain/index.ts";
import { isFolder, read } from "../files/index.ts";
import { Journal, journalsIn } from "../journal/index.ts";
import { isAlive, now, random, system } from "../process/index.ts";
import { SETTINGS, settle } from "../settings/index.ts";
import { branchTaken, follows, hideLocal, LOCAL, look } from "../workspace/index.ts";
import type { Begun } from "./work.ts";

export async function begin(given: Given): Promise<Begun> {
  const [project, harnesses] = await Promise.all([look(given.place), harnessesInstalled(given.place)]);
  const { top } = project;
  const settled = settle(top === null ? undefined : read(join(top, SETTINGS)));
  const seen: Seen = {
    ...system,
    place: given.place,
    ...project,
    settings: "settings" in settled ? settled.settings : null,
    settings_problems: "problems" in settled ? settled.problems : await reportFollowed(top, settled.settings),
    harnesses,
    known_harnesses: HARNESSES_KNOWN,
    under_way: top === null ? null : underWay(top),
  };
  const created = acceptStart(given, seen, now(), random(4));
  if (top === null) throw new Error("a start was accepted without a project");
  const taken = await branchTaken(top, created.repositories.main.branch);
  if (taken !== null)
    throw new Refusal("FM-31", [
      { found: `The branch ${taken} exists`, type_this: `git branch -m ${taken} <another name>` },
    ]);
  await hideLocal(top);
  const journal = new Journal(join(top, LOCAL, "waves", created.id), now);
  journal.add(created);
  if (project.submodules)
    journal.add({
      kind: "noted",
      what: "submodules",
      text: "The inside of the submodules is not covered: what an agent changes there is not seen.",
    });
  const harness_version = harnesses.find((one) => one.name === created.harness)?.version ?? null;
  return { top, journal, harness_version };
}

/** The report is removed around each pass, so that an old one never speaks: it cannot be a file of the project. */
async function reportFollowed(top: string | null, { test }: SettingsRead): Promise<Problem[]> {
  if (top === null) return [];
  if (isFolder(join(top, test.in, test.report)))
    return [{ found: `${SETTINGS}: test.report: ${test.report} is a folder` }];
  if (!(await follows(top, join(test.in, test.report)))) return [];
  const type_this = `git rm --cached ${test.report}, and add it to .gitignore`;
  return [{ found: `${SETTINGS}: test.report: git follows ${test.report}`, type_this }];
}

/** A run that did not end well, or that moves now: one at a time in a folder (CG-06). */
function underWay(top: string): Seen["under_way"] {
  for (const journal of journalsIn(join(top, LOCAL, "waves"), now)) {
    const { lines, unreadable } = journal.read();
    const run = stateAfter(lines);
    // Given up before the code: nothing to go on with, nothing to lose.
    if (!run || run.state === "done" || (isOver(run) && run.phase === "needs")) continue;
    const cut = unreadable.length > 0 ? `, and ${unreadable.length} of its lines cannot be read` : "";
    return {
      id: basename(journal.folder),
      where: `its journal ends at ${lines.at(-1)?.at}, ${where(run)}${cut}`,
      moves: run.worker !== null && isAlive(run.worker),
    };
  }
  return null;
}
const where = (run: Run): string =>
  run.reason !== null ? `given up: ${run.reason}` : `${run.state}, ${run.phase ?? "no phase"}`;
