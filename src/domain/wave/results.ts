// The results of a work, as its state holds them: for who decides, and for who only shows.
import { ofPart } from "../line.ts";
import { whereStuck } from "../run/direction.ts";
import { readBefore } from "../run/state.ts";
import { everyOne } from "../statements.ts";
import { stepStuck } from "./decide.ts";
import { givenTo } from "./given.ts";
import { type Results, readAgain, readingOf } from "./judge.ts";
import type { State } from "./state.ts";

/** The results accepted so far, read again from their lines: the state is nowhere else (CG-01). */
export function resultsOf(state: State): Results {
  const within = state.what === "run" && state.within;
  if (!within) return ownOf(state);
  const wave = { ...readAll(within.accepted), used: usedIn(within.replaced) };
  const done = within.before.filter((one) => one.state === "done");
  const given_up = within.before
    .filter((one) => one.state === "given-up")
    .map((one) => ({ run: one.within?.run ?? "", why: one.reason ?? "" }));
  const before = done.map((one) => ({ run: one.within?.run ?? "", results: ownOf(one) }));
  return { ...ownOf(state), within: givenTo(within.run, wave, before, given_up) };
}
function ownOf(state: State): Results {
  const read = state.what === "run" ? readBefore(state) : null;
  const found = read ? { found: readingOf(read.result).statements } : {};
  const now = readAll(state.accepted, found);
  const before = { ...now, earlier: readAll(state.earlier) };
  const stuck = state.what === "run" ? whereStuck(state, before) : stepStuck(state, before);
  const gone = state.what === "run" ? state.gone : [];
  const done = Object.entries(state.what === "run" ? state.tasks : {}).flatMap(([id, one]) => {
    const { task } = readAll({ task: one });
    return task ? [[id, task] as const] : [];
  });
  return {
    ...now,
    ...{ earlier: before.earlier, used: [...usedIn(state.replaced), ...gone] },
    ...(state.what === "run" ? { added: state.added } : {}),
    ...(stuck ? { stuck } : {}),
    tasks: Object.fromEntries(done),
  };
}
/** The names of what a rework put aside. */
const usedIn = (replaced: State["replaced"]): string[] =>
  replaced.flatMap((one) => {
    const { activity } = one;
    const read = readAll({ [activity]: one });
    const part = ofPart(activity) ? read[activity] : read.work;
    return everyOne(part?.statements).map(({ id }) => id);
  });
export function readAll(accepted: State["accepted"], from: Results = {}): Results {
  let all = from;
  for (const { launch: name, activity, result } of Object.values(accepted)) {
    const read = readAgain(activity, result, all);
    if (!("returned" in read)) throw new Error(`the result of ${name} was accepted, and is not any more`);
    all = { ...all, ...read.returned };
  }
  return all;
}
