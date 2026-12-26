// The conditions to start, then the journal (WV-02). Refused, nothing is written (CG-21).
import { join } from "node:path";
import { HARNESSES_KNOWN, harnessesInstalled } from "../agents/index.ts";
import {
  acceptStart,
  type Given,
  type Problem,
  Refusal,
  type Seen,
  type SettingsRead,
  type State,
  stateAfter,
} from "../domain/index.ts";
import { isFolder, read } from "../files/index.ts";
import { Journal, lockOf, takeLock } from "../journal/index.ts";
import { isAlive, myself, now, random, system } from "../process/index.ts";
import { SETTINGS, settle } from "../settings/index.ts";
import { branchTaken, follows, hideLocal, look } from "../workspace/index.ts";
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
async function reportFollowed(top: string | null, { test }: SettingsRead): Promise<Problem[]> {
  if (top === null) return [];
  if (isFolder(join(top, test.in, test.report)))
    return [{ found: `${SETTINGS}: test.report: ${test.report} is a folder` }];
  if (!(await follows(top, join(test.in, test.report)))) return [];
  const type_this = `git rm --cached ${test.report}, and add it to .gitignore`;
  return [{ found: `${SETTINGS}: test.report: git follows ${test.report}`, type_this }];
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
