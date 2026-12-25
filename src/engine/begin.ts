// The conditions to start, then the journal (WV-02). Refused, nothing is written (CG-21).
import { basename, join } from "node:path";
import { HARNESSES_KNOWN, harnessesInstalled } from "../agents/index.ts";
import {
  acceptStart,
  type Given,
  isOver,
  type Problem,
  Refusal,
  type Seen,
  type SettingsRead,
  type State,
  stateAfter,
} from "../domain/index.ts";
import { isFolder, read } from "../files/index.ts";
import { Journal, journalsIn } from "../journal/index.ts";
import { isAlive, now, random, system } from "../process/index.ts";
import { SETTINGS, settle } from "../settings/index.ts";
import { branchTaken, follows, hideLocal, LOCAL, look } from "../workspace/index.ts";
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
  const journal = new Journal(join(top, LOCAL, "waves", created.id), now);
  journal.add(created);
  if (project.submodules)
    journal.add({
      kind: "noted",
      what: "submodules",
      text: "The inside of the submodules is not covered: what an agent changes there is not seen.",
    });
  const harness_version = harnesses.find((one) => one.name === created.harness)?.version ?? null;
  return { top, journal, harness_version, set_up: setUpOf(top) };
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
  for (const journal of journalsIn(join(top, LOCAL, "waves"), now)) {
    const { lines, unreadable } = journal.read();
    const state = stateAfter(lines);
    // Until the human has looked at them, set-up files changed are not those of a new start (CG-24).
    const set_up = lines.some((one) => one.kind === "state" && one.why === "set-up-changed");
    if (!state || (leavesNothing(state) && !set_up)) continue;
    const cut = unreadable.length > 0 ? `, and ${unreadable.length} of its lines cannot be read` : "";
    return {
      id: basename(journal.folder),
      where: `its journal ends at ${lines.at(-1)?.at}, ${where(state)}${cut}`,
      moves: state.worker !== null && isAlive(state.worker),
    };
  }
  return null;
}
/** Nothing to go on with, nothing to lose: only a run given up once its code began leaves files. */
const leavesNothing = (state: State): boolean =>
  isOver(state) && (state.what === "wave" || state.state === "done" || state.phase === "needs");
const where = (state: State): string => {
  if (state.what === "wave")
    return `${state.state}, step ${state.step}${state.reason ? `: ${state.reason}` : ""}`;
  return state.reason !== null ? `given up: ${state.reason}` : `${state.state}, ${state.phase ?? "no phase"}`;
};
