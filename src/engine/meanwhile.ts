// What somebody changed in the folder while the work was stopped: left alone, or taken in the work (CG-89, CG-90).
import { join } from "node:path";
import {
  goesOnWith,
  type LineOf,
  mayChange,
  moving,
  plannedFiles,
  type Results,
  type State,
  stopsIn,
} from "../domain/index.ts";
import { lastWritten } from "../files/index.ts";
import { minutesAfter } from "../process/index.ts";
import { between, changedSince, ignoredBy, type Point, takePoint, withThose } from "../workspace/index.ts";
import { type Begun, firstOf, isNamed, movedSince, namesIn, pause, setUpNames } from "./compare.ts";

/** Before anything is put back: compared with the files at the stop or, after a cut, told by their dates. */
export async function changedMeanwhile({ top, journal, last_sign }: Begun, state: State): Promise<string[]> {
  const work = moving(state);
  const stop = filesAtStop(journal.read().lines);
  const from = stop ?? pointOf(work);
  // Elsewhere, the files are not those of this work.
  if (!from || (await movedSince(top, work))) return [];
  const names = (await changedSince(top, from)).map((one) => one.path);
  return stop ? names : writtenDead(top, last_sign, names);
}

/** Those written when the program was dead: the human's (CG-90). */
export function writtenDead(top: string, last_sign: string | null, paths: readonly string[]): string[] {
  // It gives a sign each minute (CG-06): one minute more, and it was dead.
  const dead = last_sign && minutesAfter(last_sign, 2);
  return paths.filter((path) => dead && lastWritten(join(top, path)) > dead);
}

/** The first stop, if several follow each other. When the project was elsewhere, its files say nothing. */
export function filesAtStop(lines: Parameters<typeof stopsIn>[0]): Point | null {
  const [first] = stopsIn(lines);
  if (!first || first.kind === "question-closed") return null;
  return first.kind === "paused" && first.reason === "project-moved" ? null : first.files;
}
/** What the files are compared with: the point of the launch or of the tests under way; between two, what the code left. */
const pointOf = (work: State): Point | null =>
  work.launch?.started.restore ??
  work.tests?.started.restore ??
  work.before_cut ??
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
): Promise<Others | undefined | null> {
  const { top, journal } = begun;
  const { lines } = journal.read();
  const { launch } = work;
  const run = work.what === "run" && work.began && !work.put_back ? work : null;
  const writes = launch !== null && mayChange(launch.started.activity);
  // What a launch that writes did is not compared yet.
  const under_way = writes && !launch.changed;
  const made = under_way ? null : (run?.changed ?? null);
  const stop = filesAtStop(lines);
  const begunBy = under_way && stop ? await between(top, launch.started.restore, stop) : [];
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
  // After a cut in the code, nobody can tell: what the plan names is taken for the work of the agent.
  const unsure = under_way && !stop;
  if (touched.length > 0 && !unsure && !goesOnWith(lines) && !begun.close) {
    const text = `files of this work were changed during the stop: ${namesIn(begun, touched, "taken")}. Put back what is not for it: the next start takes them in as they are, and all is tested and read again`;
    // As before all that somebody else changed: the next start must see it too.
    await pause(begun, "files-changed", text, stop ?? (from ? await withThose(top, now, from, all) : now));
    return null;
  }
  const restore = from && (await withThose(top, from, now, writes ? left : all));
  return {
    restore,
    changed:
      run && made?.files.length === made?.count && made
        ? await changedWith(await withThose(top, made.after, now, all))
        : null,
    taken: touched.length > 0 ? namesIn(begun, touched, "taken") : null,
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
