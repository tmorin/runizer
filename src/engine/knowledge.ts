// The knowledge of the project as the work finds it: what is given to a launch, and its index (spec-04).
import { basename, dirname, join, relative, resolve } from "node:path";
import { INSTRUCTIONS, knowledgeText, SET_UP } from "../agents/index.ts";
import {
  AGE_DAYS,
  INDEX,
  indexOf,
  isDocument,
  KNOWLEDGE,
  LOCAL,
  linesOfDocuments,
  type Shelved,
  selected,
  shelve,
  type ToGive,
  WAVES,
} from "../domain/index.ts";
import {
  allIn,
  exists,
  hashOf,
  imprint,
  isFile,
  isLink,
  isReadable,
  names,
  read,
  readInside,
  realFrom,
  remove,
  sizeOf,
  write,
} from "../files/index.ts";
import { Journal } from "../journal/index.ts";
import { CONFIRMED, placeOf, readKnowledge, ruleIn } from "../knowledge/index.ts";
import { minutesAgo, now } from "../process/index.ts";
import {
  asMarked,
  asWritten,
  atHead,
  follows,
  ignores,
  isUncommitted,
  namesFollowed,
  namesIn,
  textAt,
} from "../workspace/index.ts";
import { isClosed } from "./compare.ts";

/** The files of knowledge, beside what the commits say of them. */
export const knowledgeOf = async (top: string, ours: readonly string[] = []) =>
  readKnowledge(
    top,
    { written: await asWritten(top, KNOWLEDGE), marked: await asMarked(top, KNOWLEDGE, CONFIRMED) },
    [...(await namesFollowed(top)), ...ours],
  );

/** `ours`: what Runizer has just written, that git does not follow yet. */
export async function shelfOf(top: string, ours: readonly string[] = []) {
  if (!exists(join(top, KNOWLEDGE))) return { shelf: [], problems: [] };
  const { items, problems } = await knowledgeOf(top, ours);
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

/** The text for the brief, and what its line records (KN-44): nothing for a project without knowledge nor document. */
export async function givenTo(
  top: string,
  { start, ...asked }: Omit<ToGive, "times" | "rules_then"> & { readonly start: string },
  soon_false: readonly string[],
) {
  const { shelf } = await shelfOf(top);
  const documents = linesOfDocuments(documentsIn(await namesFollowed(top)), shelf, (path) =>
    titleIn(top, path),
  );
  if (shelf.length + documents.length === 0) return { text: undefined, line: {} };
  const rules_then: ToGive["rules_then"] = await rulesAt(top, start, shelf);
  const chosen = selected(shelf, { ...asked, rules_then, times: timesGiven(top) });
  // A rule written since is not in the index either: it would be read there, and followed.
  const in_force = shelf.filter((one) => one.type !== "Rule" || rules_then.has(one.id));
  const text = knowledgeText(in_force, chosen, soon_false, documents);
  const knowledge = [...chosen.rules, ...chosen.items].map((one) => one.id);
  return { text, line: { knowledge, knowledge_bytes: Buffer.byteLength(text) } };
}

/** By its name, with or without another word before its end: `AGENTS.override.md` too. */
const isInstruction = (path: string) =>
  INSTRUCTIONS.some((one) => basename(path).toLowerCase().startsWith(one.toLowerCase().replace(/md$/, "")));
/** The set-up of a harness, in any folder: some read those that are nested. */
const setsUp = (path: string) => SET_UP.files.some((one) => `/${path}/`.includes(`/${one}/`));
/** Larger, a file is not searched for names. */
const LONGEST = 20_000_000;
const isOutside = (path: string) => /^(\.\.(\/|$)|$)/.test(path);
/**
 * The files that instruct agents: by their names, those of the set-up of a harness, then all that these import with `@` or
 * lead to by a link, from one to the next. What is written there is an instruction, whatever the file is called (KN-34).
 * `there`: those that git does not follow are read by a harness all the same. A file outside the project is searched too:
 * it may name one of ours, and nothing of it is kept. Nothing if one cannot be searched, or if a link leads to a folder
 * outside, or to the whole project: any file may be named there.
 */
function instructionsIn(
  top: string,
  followed: readonly string[],
  there: readonly string[],
): ReadonlySet<string> | undefined {
  const isApart = (path: string) => SET_UP.but.some((one) => `${path}/`.startsWith(`${one}/`));
  // A repository in the project, a submodule or one not followed, is one name for git: its files are read on the disk.
  const nested: string[] = [];
  for (const path of there) {
    const folder = join(top, path.replace(/\/$/, ""));
    if (isApart(path) || isLink(folder) || !exists(join(folder, ".git"))) continue;
    try {
      // What it installed is not its own, as at the top where it is ignored whole.
      nested.push(...allIn(folder, [".git", "node_modules"]).map((name) => join(path, name)));
    } catch {
      return undefined;
    }
  }
  const all = new Set(
    [...there, ...nested].filter((path) => (isInstruction(path) || setsUp(path)) && !isApart(path)),
  );
  for (const path of all) {
    const real = realFrom(top, path);
    if (real === undefined) continue;
    const whole = join(top, path);
    if (!isFile(whole)) {
      // A folder that git ignores whole, or that a link leads to: what is on the disk.
      if (!path.endsWith("/") && !isLink(whole)) continue;
      if (isOutside(real) && !isOutside(path)) return undefined;
      for (const one of imprint(top, [path.replace(/\/$/, "")], SET_UP.but).keys()) all.add(one);
      continue;
    }
    if (!isReadable(whole) || sizeOf(whole) > LONGEST) return undefined;
    // No path is longer: an image holds anything.
    const named = [...(read(whole) ?? "").matchAll(/@((?:\\ |[^\s\\]){1,4096})/g)].map(([, to = ""]) =>
      relative(top, resolve(top, dirname(path), to.replaceAll("\\ ", " "))),
    );
    for (const to of [...named, real]) {
      all.add(to);
      // A sign may follow the name, and it may be that of a folder.
      for (const one of followed) if (to.startsWith(one) || one.startsWith(`${to}/`)) all.add(one);
    }
  }
  return all;
}
/** The documents of the project, among these files (KN-50). */
const documentsIn = (paths: readonly string[]): string[] =>
  paths.filter((path) => (isDocument(path) || isInstruction(path)) && !isClosed(path) && !setsUp(path));
const titleIn = (top: string, path: string): string =>
  /^[#=] +(.+)$/m.exec(readInside(top, path, [LOCAL, WAVES]) ?? "")?.[1] ?? "";

/** What `correct-document` may touch (KN-34): never through a link, nor what the settings close to agents (CG-14). */
export function correctable(
  top: string,
  followed: readonly string[],
  there: readonly string[],
  isBarred: (path: string) => boolean,
) {
  const documents = documentsIn(followed).filter((path) => !isBarred(path));
  const instructions = instructionsIn(top, followed, there);
  return {
    documentOf: (path: string) => (documents.includes(path) ? placeOf(top, path)?.old : undefined),
    instructs: (path: string) => instructions?.has(path) ?? true,
  };
}

const POINTER = `What the works on this project have learnt is listed in [${INDEX}](${INDEX}).`;
/** The line that points to the index, after all the rest (KN-55). */
function pointed(text: string): string {
  const end = text.includes("\r\n") ? "\r\n" : "\n";
  return `${text}${text.endsWith("\n") ? "" : end}${end}${POINTER}${end}`;
}
/** The instruction files that Runizer may not write, as it cannot read them as texts: what they say of the index is not known. */
export const unreadable = (top: string): string[] =>
  INSTRUCTIONS.filter((name) => {
    const path = join(top, name);
    return isFile(path) && !isLink(path) && !placeOf(top, name);
  });
/** Written once, in the first instruction file, with a commit that holds the index; what the human changes there is left. `ours`: just corrected. */
export async function pointToIndex(
  top: string,
  ours: readonly string[],
  isBarred: (path: string) => boolean,
) {
  const files = INSTRUCTIONS.flatMap((name) => {
    const { path = "", old } = placeOf(top, name) ?? {};
    return old === undefined ? [] : [{ name, path, old }];
  });
  const [first] = files;
  if (
    !first ||
    unreadable(top).length > 0 ||
    files.some(({ old }) => old.includes(INDEX)) ||
    isBarred(first.name)
  )
    return { paths: [], undo: () => undefined };
  const { name, path, old } = first;
  if (!(await follows(top, name)) || (!ours.includes(name) && (await isUncommitted(top, name))))
    return { paths: [], undo: () => undefined };
  write(path, pointed(old));
  return { paths: [name], undo: () => write(path, old) };
}
/** The files where the last commit added this line, and nothing else. */
export async function pointedAtHead(top: string): Promise<string[]> {
  const found: string[] = [];
  for (const name of INSTRUCTIONS) {
    const before = await atHead(top, name, "HEAD^");
    if (before !== undefined && (await atHead(top, name)) === pointed(before)) found.push(name);
  }
  return found;
}

/** What the rules said in the files of the start (KN-24). */
async function rulesAt(top: string, start: string, shelf: readonly Shelved[]) {
  const rules = new Map<string, NonNullable<ReturnType<typeof ruleIn>>>();
  const now = shelf.filter((one) => one.type === "Rule");
  const then = now.length > 0 ? await namesIn(top, start) : [];
  for (const { id } of now) {
    const path = `${KNOWLEDGE}/${id}.md`;
    const rule = then.includes(path) ? ruleIn(await textAt(top, start, path)) : undefined;
    if (rule) rules.set(id, rule);
  }
  return rules;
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
