// What somebody changed in the folder while the work was stopped: left alone, or taken in the work (CG-89, CG-90).
import { relative } from "node:path";
import {
  filesAtStop,
  goesOnWith,
  type LineOf,
  mayChange,
  moving,
  plannedFiles,
  type Results,
  type State,
} from "../domain/index.ts";
import {
  between,
  changedSince,
  ignoredBy,
  type Point,
  saveAsNow,
  takePoint,
  withThose,
} from "../workspace/index.ts";
import {
  type Begun,
  committedSince,
  firstOf,
  isNamed,
  movedSince,
  namesIn,
  pause,
  setUpNames,
} from "./compare.ts";

/** What differs from the files at the stop. A cut left none: what differs then is undone (CG-89, CG-90). */
export async function changedMeanwhile({ top, journal }: Begun, state: State): Promise<string[]> {
  const stop = filesAtStop(journal.read().lines);
  // Elsewhere, the files are not those of this work.
  const work = moving(state);
  const committed = stop ? await committedSince(top, work) : null;
  if (!stop || (!committed && (await movedSince(top, work)))) return [];
  const changed = (await changedSince(top, stop)).map((one) => one.path);
  return [...new Set([...changed, ...(committed?.files ?? [])])];
}

/** What the files are compared with: the point of the launch or of the tests under way; between two, what the code left. */
const pointOf = (work: State): Point | null =>
  work.launch?.started.restore ??
  work.tests?.started.restore ??
  (work.what === "run" ? (work.changed?.after ?? null) : null);

type Others = NonNullable<LineOf<"resumed">["others"]>;
/**
 * Those that the work touches are its own from now on, once a pause has named them, or with an answer of the human.
 * `null`: the work stops, to name them.
 */
export async function sortOut(
  begun: Begun,
  work: State,
  paths: readonly string[],
  results: Results,
  stop: Point,
  /** Who commits a file wants it as it is: nothing is asked of it (CG-91). */
  committed: readonly string[] = [],
): Promise<Others | undefined | null> {
  const { top, journal } = begun;
  const { lines } = journal.read();
  const { launch } = work;
  const run = work.what === "run" && work.began && !work.put_back ? work : null;
  const writes = launch !== null && mayChange(launch.started.activity);
  // What a launch that writes did is not compared yet.
  const under_way = writes && !launch.changed;
  const made = under_way ? null : (run?.changed ?? null);
  const begunBy = under_way ? await between(top, launch.started.restore, stop) : [];
  const ours = [...(run?.changed?.files ?? []), ...begunBy].map((one) => one.path);
  const since = made ? (await changedSince(top, made.after)).map((one) => one.path) : [];
  // In no commit, whoever wrote them (CG-89).
  const hidden = await ignoredBy(top);
  const out = (made?.files ?? []).filter(({ how, path }) => how === "added" && hidden.has(path));
  const more = [...since.filter((path) => ours.includes(path)), ...out.map((one) => one.path)];
  const all = [...new Set([...paths, ...more])].filter((path) => !setUpNames(begun).includes(path));
  if (all.length === 0) return undefined;
  const from = pointOf(work);
  const now = await takePoint(top, from ?? made?.after);
  const planned = [...ours, ...plannedFiles(results)];
  const touched = run ? all.filter((path) => isNamed(top, path, planned) && !hidden.has(path)) : [];
  const left = all.filter((path) => !touched.includes(path));
  const asked = touched.filter((path) => !committed.includes(path));
  if (asked.length > 0 && !goesOnWith(lines) && !begun.close) {
    const text = `files of this work were changed during the stop: ${namesIn(begun, asked, "taken")}. Put back what is not for it: the next start takes them in as they are, and all is tested and read again`;
    // As before all that somebody else changed: the next start must see it too.
    await pause(begun, "files-changed", text, stop);
    return null;
  }
  // As they are taken: an agent may write over them (CG-8A).
  const copies = journal.copiesOf(`taken-${lines.at(-1)?.n}`);
  const copied = saveAsNow(top, touched, copies) > 0 ? `; a copy is in ${relative(top, copies)}` : "";
  const restore = from && (await withThose(top, from, now, writes ? left : all));
  return {
    restore,
    changed:
      run && made?.files.length === made?.count && made
        ? await changedWith(await withThose(top, made.after, now, all))
        : null,
    taken: touched.length > 0 ? `${namesIn(begun, touched, "taken")}${copied}` : null,
    left: left.length > 0 ? namesIn(begun, left, "left") : null,
  };

  async function changedWith(after: Point) {
    const mine = [...ours, ...touched];
    const start = run?.began?.restore ?? after;
    const files = (await between(top, start, after)).filter(
      ({ how, path }) => mine.includes(path) && !(how === "added" && hidden.has(path)),
    );
    return { files: firstOf(files, (one) => one.path), count: files.length, after };
  }
}
