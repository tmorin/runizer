// The knowledge of the project as the work finds it: what is given to a launch, and its index (spec-04).
import { join } from "node:path";
import { knowledgeText } from "../agents/index.ts";
import {
  AGE_DAYS,
  INDEX,
  indexOf,
  KNOWLEDGE,
  LOCAL,
  selected,
  shelve,
  type ToGive,
  WAVES,
} from "../domain/index.ts";
import { exists, hashOf, names, readInside, remove, write } from "../files/index.ts";
import { Journal } from "../journal/index.ts";
import { placeOf, readKnowledge } from "../knowledge/index.ts";
import { minutesAgo, now } from "../process/index.ts";
import { asWritten, ignores, isUncommitted, namesFollowed } from "../workspace/index.ts";

/** `ours`: what Runizer has just written, that git does not follow yet. */
export async function shelfOf(top: string, ours: readonly string[] = []) {
  if (!exists(join(top, KNOWLEDGE))) return { shelf: [], problems: [] };
  const { items, problems } = readKnowledge(top, await asWritten(top, KNOWLEDGE), [
    ...(await namesFollowed(top)),
    ...ours,
  ]);
  if (exists(join(top, INDEX)) && !placeOfIndex(top))
    problems.push(`${INDEX} was not made by Runizer: it is left as it is, and there is no index`);
  const textOf = (path: string) => readInside(top, path, [LOCAL, WAVES]);
  return { shelf: shelve(items, { textOf, hashOf, old_before: minutesAgo(AGE_DAYS * 24 * 60) }), problems };
}

/** How many times each item was given to a step or a phase, in all the works that the project keeps. */
export function timesGiven(top: string): Map<string, number> {
  const times = new Map<string, number>();
  for (const work of names(join(top, WAVES)))
    try {
      for (const line of new Journal(top, work, now).read().lines)
        if (line.kind === "launch-started" && !/retrospective|knowledge/.test(line.activity))
          for (const id of line.knowledge ?? []) times.set(id, (times.get(id) ?? 0) + 1);
    } catch {
      // Of another version, or spoilt: it only counts for the order.
    }
  return times;
}

/** The text for the brief, and what its line records (KN-44): nothing for a project without knowledge. */
export async function givenTo(top: string, asked: Omit<ToGive, "times">, soon_false: readonly string[]) {
  const { shelf } = await shelfOf(top);
  if (shelf.length === 0) return { text: undefined, line: {} };
  const chosen = selected(shelf, { ...asked, times: timesGiven(top) });
  const text = knowledgeText(shelf, chosen, soon_false);
  const knowledge = [...chosen.rules, ...chosen.items].map((one) => one.id);
  return { text, line: { knowledge, knowledge_bytes: Buffer.byteLength(text) } };
}

/** Where our index is, or goes; nothing if what is there is not ours. */
export function placeOfIndex(top: string) {
  const place = placeOf(top, INDEX);
  return place && /^(---\r?\nokf_version:|$)/.test(place.old ?? "") ? place : null;
}

/** Made again from the headers (KN-02); returns what goes in a commit, and how to put back what was there. */
export async function makeIndex(top: string, ours: readonly string[] = []) {
  const { shelf } = await shelfOf(top, ours);
  const place = placeOfIndex(top);
  // A project starts with none, and one that git ignores is in no commit.
  if (!place || (shelf.length === 0 && place.old === undefined) || (await ignores(top, INDEX)))
    return { paths: [], undo: () => undefined };
  const { path, old } = place;
  write(path, indexOf(shelf));
  return {
    paths: (await isUncommitted(top, INDEX)) ? [INDEX] : [],
    undo: () => (old === undefined ? remove(path) : write(path, old)),
  };
}
