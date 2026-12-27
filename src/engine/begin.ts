// The conditions to start, then the journal (WV-02). Refused, nothing is written (CG-21).
import { join } from "node:path";
import { HARNESSES_KNOWN, harnessesInstalled } from "../agents/index.ts";
import {
  acceptStart,
  type Given,
  type Problem,
  Refusal,
  type Seen,
  type State,
  type Suite,
  stateAfter,
} from "../domain/index.ts";
import { isFolder, isWithin, read } from "../files/index.ts";
import { Journal, lockOf, takeLock } from "../journal/index.ts";
import { isAlive, myself, now, random, system } from "../process/index.ts";
import { SETTINGS, settle } from "../settings/index.ts";
import { branchTaken, follows, hideLocal, ignores, look } from "../workspace/index.ts";
import { type Begun, setUpOf } from "./compare.ts";

export async function begin(given: Given): Promise<Begun> {
  const [project, harnesses] = await Promise.all([look(given.place), harnessesInstalled(given.place)]);
  const { top } = project;
  const settled = settle(top === null ? undefined : read(join(top, SETTINGS)));
  const seen: Seen = {
    ...system,
    place: given.place,
    ...project,
    settings: "settings" in settled ? settled.settings : null,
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
  const created = acceptStart(given, seen, now(), random(4));
  if (top === null) throw new Error("a start was accepted without a project");
  const taken = await branchTaken(top, created.repositories.main.branch);
  if (taken !== null)
    throw new Refusal("FM-31", [
      { found: `The branch ${taken} exists`, type_this: `git branch -m ${taken} <another name>` },
    ]);
  await hideLocal(top);
  const held = { wave: created.id, ...myself() };
  if (!takeLock(top, held))
    throw new Refusal("CG-06", [
      { found: "Another start has just taken this folder", type_this: "Wait for its end, then start again" },
    ]);
  const journal = new Journal(top, created.id, now);
  journal.add(created);
  if (project.submodules)
    journal.add({
      kind: "noted",
      what: "submodules",
      text: "The inside of the submodules is not covered: what an agent changes there is not seen.",
    });
  return { top, journal, held, set_up: setUpOf(top, journal) };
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
    ? `its journal ends at ${lines.at(-1)?.at}, ${where(state)}${cut}`
    : "it has no journal yet";
  return { id: held.wave, where: at, moves: isAlive(held) };
}
const where = (state: State): string => {
  if (state.what === "wave") {
    const last = state.runs.at(-1);
    if (last && state.state === "supervising") return `${last.within?.run}, ${where(last)}`;
    return `${state.state}, step ${state.step}${state.reason ? `: ${state.reason}` : ""}`;
  }
  if (state.committed)
    return `cut around its commit: see if ${state.created.repositories.main.branch} has it, with git log -1`;
  return state.reason !== null ? `given up: ${state.reason}` : `${state.state}, ${state.phase ?? "no phase"}`;
};
