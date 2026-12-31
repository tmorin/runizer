// The files of knowledge (spec-04; spec-06, section 5), and the item that keeps the commands of the tests (KN-27).
import { dirname, join, posix } from "node:path";
import { parse, stringify } from "yaml";
import {
  INDEX,
  ITEM_ID,
  ITEM_TYPES,
  type Item,
  itemHeaderForm,
  KNOWLEDGE,
  type Operation,
  prepareForm,
  type SettingsRead,
  type Suite,
  suiteForm,
  TEST_ITEM,
  VERSION,
} from "../domain/index.ts";
import { allIn, exists, isFolder, isLink, isNoFolder, readInside, remove, write } from "../files/index.ts";

const ITEM = /^---\n([\s\S]*?)\n---\n/;

const fields = (one: unknown): Record<string, unknown> =>
  typeof one === "object" && one !== null ? { ...one } : {};

/** Its header; nothing of a file that is not an item. */
function headerOf(text: string): Record<string, unknown> {
  try {
    return fields(parse(ITEM.exec(text)?.[1] ?? ""));
  } catch {
    return {};
  }
}

/** The place and the text of a file that Runizer may write; nothing if a link or a folder is there, or on the way. */
export function placeOf(top: string, name: string) {
  const path = join(top, name);
  const steps = name.split("/").slice(0, -1);
  const folders = steps.map((_, at) => join(top, ...steps.slice(0, at + 1)));
  if (folders.some(isNoFolder) || isLink(path) || isFolder(path)) return null;
  return { path, old: readInside(top, name, []) };
}

type TestCommand = { readonly test: Suite[] } & Pick<SettingsRead, "prepare">;
/** The suites that it keeps, and what makes a copy ready; no suite if it cannot be used, and they are then looked for. */
export const rememberedTest = (top: string): TestCommand => commandIn(placeOf(top, TEST_ITEM)?.old ?? "");

/** Those that this text of an item keeps. */
export function commandIn(text: string): TestCommand {
  const { "x-runizer-test": kept, "x-runizer-prepare": how } = headerOf(text);
  const suites = (Array.isArray(kept) ? kept : []).map((one) => suiteForm.strip().safeParse(one));
  const prepare = prepareForm.strip().safeParse(how).data;
  return {
    test: suites.every((one) => one.success) ? suites.flatMap((one) => one.data ?? []) : [],
    ...(prepare ? { prepare } : {}),
  };
}

/** The item as it is to be written over what is there. The fields that it does not know are kept (KN-03). */
export function testItem(
  top: string,
  { test: suites, prepare }: Pick<SettingsRead, "test" | "prepare">,
  from: string,
  at: string,
) {
  const item = placeOf(top, TEST_ITEM);
  if (!item) return null;
  const { verified: _, "x-runizer-prepare": __, ...old } = headerOf(item.old ?? "");
  const header = stringify(
    {
      ...old,
      type: "Fact",
      title: "How the tests are run",
      description: "Read before running the tests.",
      generated: { by: `runizer/${VERSION}`, at },
      sources: [
        ...suites.map(({ run, in: folder }) => ({
          resource: `command:${run}`,
          "x-runizer-in": folder,
          "x-runizer-harmless": true,
        })),
        // It writes: nobody says that it is harmless.
        ...(prepare ? [{ resource: `command:${prepare.run}`, "x-runizer-in": prepare.in }] : []),
      ],
      "x-runizer-test": suites,
      ...(prepare ? { "x-runizer-prepare": prepare } : {}),
    },
    { lineWidth: 0 },
  );
  return { ...item, text: `---\n${header}---\nFound in: ${from}\n` };
}

type Written = Extract<Operation, { do: "add" | "correct" | "check" }>;
/** `by`: `process:` and its name, or `human:operator`, which only a word of theirs gives (KN-11). */
type Stamp = { readonly at: string; readonly by: string; readonly wave: string };
const fileText = (header: object, text: string) =>
  `---\n${stringify(header, { lineWidth: 0 })}---\n${text}\n`;
const unix = (file: string | undefined) => (file ?? "").replace(/\r/g, "");

/** What a rule says in this file; nothing if it is none. */
export function ruleIn(file: string): Pick<Item, "title" | "text" | "sources"> | undefined {
  const { type, title, sources } = itemHeaderForm.safeParse(headerOf(unix(file))).data ?? {};
  return type === "Rule" && title && sources ? { title, text: textIn(unix(file)), sources } : undefined;
}

const listIn = (header: Record<string, unknown>, field: string): unknown[] => {
  const found = header[field];
  return Array.isArray(found) ? found : [];
};

/** A new check replaces the last one of a process, never one of the human. */
function checked(before: Record<string, unknown>, { at, by }: Pick<Stamp, "at" | "by">): unknown[] {
  const last = (entry: unknown) => by.startsWith("process:") && /process:/.test(JSON.stringify(entry));
  return [...listIn(before, "verified").filter((entry) => !last(entry)), { by, at }];
}

/** What the human types of an item (KN-54): done in its file, or why not. */
export function settleItem(top: string, id: string, does: "confirm" | "remove", at: string): string | null {
  const header = (old: string) => headerOf(unix(old));
  const place = ITEM_ID.test(id) ? placeOf(top, `${KNOWLEDGE}/${id}.md`) : null;
  if (!place || place.old === undefined) return `${id} is no item: its name is in ${INDEX}`;
  if (does === "remove") remove(place.path);
  else if (!itemHeaderForm.safeParse(header(place.old)).success)
    return `${id} has no valid header (type, title, description)`;
  else {
    const verified = checked(header(place.old), { by: "human:operator", at });
    write(place.path, fileText({ ...header(place.old), verified }, textIn(unix(place.old))));
  }
  return null;
}

/** Shorter, and as confirmed as before: neither who wrote it nor who checked it changes (spec-04, section 4). */
export const shortened = (old: string | undefined, text: string): string =>
  fileText(headerOf(unix(old)), text.trim());

/**
 * One item made of several, the sources of all joined (spec-04, section 4). The one that stays keeps its header: its
 * "keep". No evidence is seen again: the dates are the oldest of theirs, so that a doubt for age is not lost. The human
 * confirmed all of them or none, as the script refuses the rest.
 */
export function merged(into: string, others: readonly (string | undefined)[], text: string, stamp: Stamp) {
  const headers = [into, ...others].map((file) => headerOf(unix(file)));
  const oldest = (dateOf: (header: Record<string, unknown>) => unknown) =>
    headers
      .flatMap((header) => {
        const at = dateOf(header);
        return typeof at === "string" ? [{ header, at }] : [];
      })
      .sort((a, b) => (a.at < b.at ? -1 : 1))[0];
  const last = oldest((one) => fields(listIn(one, "verified").at(-1))["at"]);
  return fileText(
    {
      ...headers[0],
      generated: {
        by: `runizer/${VERSION}`,
        at: oldest((one) => fields(one["generated"])["at"])?.at ?? stamp.at,
      },
      verified: listIn(last?.header ?? headers[0] ?? {}, "verified"),
      sources: [
        ...new Map(
          headers.flatMap((one) => listIn(one, "sources")).map((one) => [JSON.stringify(one), one]),
        ).values(),
      ],
    },
    text.trim(),
  );
}

const LINK = /\]\(([^)#\s]+)([^)]*)\)/g;
const EXTERNAL = /^[a-z][a-z0-9+.-]*:/i;
/** Where a link of the item `from` leads, from the folder of knowledge. */
const aimed = (from: string, to: string) =>
  to.startsWith("/") ? posix.normalize(to.slice(1)) : posix.join(posix.dirname(from), to);

/**
 * The file of an item as it is to be at `id`, when items change their names: its links, in its text and by `item:`,
 * lead where they led (KN-04). `from`: where it was, as its relative links are read from there.
 */
export function relinked(
  file: string,
  from: string,
  id: string,
  renamed: ReadonlyMap<string, string>,
): string {
  const head = ITEM.exec(unix(file))?.[0] ?? "";
  const body = unix(file).slice(head.length);
  const text = body.replace(LINK, (whole, to: string, rest: string) => {
    if (EXTERNAL.test(to)) return whole;
    const target = aimed(from, to);
    const now = renamed.get(target.replace(/\.md$/, ""));
    const absolute = to.startsWith("/");
    if (!now && (absolute || posix.dirname(from) === posix.dirname(id))) return whole;
    const goal = now ? `${now}.md` : target;
    // From the top of the project: a name that is not absolute would be read from the folder of this process.
    const place = (one: string) => posix.join("/", KNOWLEDGE, one);
    return `](${absolute ? `/${goal}` : posix.relative(posix.dirname(place(id)), place(goal))}${rest})`;
  });
  const header = headerOf(head);
  const sources = listIn(header, "sources");
  const named = (one: unknown) => /^item:(.+)$/.exec(String(fields(one)["resource"]))?.[1];
  if (!sources.some((one) => renamed.has(named(one) ?? ""))) return text === body ? file : head + text;
  const moved = sources.flatMap((one) => {
    const now = renamed.get(named(one) ?? "");
    if (!now) return [one];
    // Merged into the one it was the evidence of, it is not its own evidence.
    return now === id ? [] : [{ ...fields(one), resource: `item:${now}` }];
  });
  return `---\n${stringify({ ...header, sources: moved }, { lineWidth: 0 })}---\n${text}`;
}

/** Whether the file of the item named second holds a link to the third. */
export const linksTo = (file: string, from: string, id: string): boolean =>
  relinked(file, from, from, new Map([[id, "_"]])) !== file;

/**
 * A file of knowledge as an operation leaves it, over what was there. Only the script writes the header (KN-10); the
 * fields that it does not know are kept (KN-03), and the text of a `check` is not changed. `by`: who read it.
 */
export function itemFile(old: string | undefined, one: Written, stamp: Stamp): string {
  const before = headerOf(unix(old));
  const generated = { by: `runizer/${VERSION}`, at: stamp.at };
  const verified = checked(before, stamp);
  const written = (sources: Written["sources"]) =>
    sources.map(({ resource, quote, exit, output, in: folder, harmless }) => ({
      resource: resource === "human" || resource === "choice" ? `${resource}:${stamp.wave}` : resource,
      ...(quote === undefined ? {} : { "x-runizer-quote": quote }),
      ...(exit === undefined ? {} : { "x-runizer-exit": exit }),
      ...(output === undefined ? {} : { "x-runizer-output": output }),
      ...(folder === undefined ? {} : { "x-runizer-in": folder }),
      ...(harmless === undefined ? {} : { "x-runizer-harmless": harmless }),
    }));
  const header =
    one.do === "add"
      ? {
          ...{ type: one.type, title: one.title, description: one.description, generated, verified },
          sources: written(one.sources),
          ...(one.keep ? { "x-runizer-keep": true } : {}),
        }
      : one.do === "correct"
        ? // The text is another: what was checked of the old one says nothing of it (spec-04, section 2).
          { ...before, generated, verified: [{ by: stamp.by, at: stamp.at }], sources: written(one.sources) }
        : {
            ...before,
            // Of an item that had no valid header: what it lacked.
            ...(one.title
              ? {
                  type: one.type,
                  title: one.title,
                  description: one.description,
                }
              : {}),
            // Its evidence stays as it was: another one added here would clear a doubt (spec-04, section 2).
            sources: asArray(before["sources"]) ?? written(one.sources),
            verified,
          };
  return fileText(header, one.do === "check" ? textIn(unix(old)) : one.text.trim());
}

const asArray = (there: unknown) => (Array.isArray(there) && there.length > 0 ? there : undefined);

const textIn = (file: string) => file.replace(ITEM, "").trim().replace(/\r/g, "");

/**
 * The items of the project, and what is wrong in the folder: it is shown, and never given (KN-53).
 * `written`: each file as the last commit of Runizer that touched it holds it. `followed`: by git, or just written by us.
 */
export function readKnowledge(
  top: string,
  written: ReadonlyMap<string, string>,
  followed: readonly string[],
) {
  const items: Item[] = [];
  const problems: string[] = [];
  /** Followed, and without a valid header: a retrospective completes it (KN-53). */
  const headless: { readonly id: string; readonly text: string; readonly type?: Item["type"] | undefined }[] =
    [];
  const folder = join(top, KNOWLEDGE);
  if ([dirname(folder), folder].some(isNoFolder)) return { items, problems, headless };
  for (const name of allIn(folder).sort()) {
    const path = `${KNOWLEDGE}/${name}`;
    if (!name.endsWith(".md") || path === INDEX || isFolder(join(top, path))) continue;
    const file = readInside(top, path, []);
    if (!ITEM_ID.test(name.slice(0, -".md".length)) || file === undefined) {
      problems.push(`${path} is not an item: <family>/<a-name>.md, in lower case with hyphens`);
      continue;
    }
    // An agent or a test may have written it (CG-1A).
    if (!followed.includes(path)) {
      problems.push(`${path} is not followed by git: it is not given to the agents until it is committed`);
      continue;
    }
    const raw = headerOf(unix(file));
    const header = itemHeaderForm.safeParse(raw);
    if (!header.success) {
      problems.push(`${path} has no valid header (type, title, description): it is not given to the agents`);
      const type = ITEM_TYPES.find((one) => one === raw["type"]);
      headless.push({ id: name.slice(0, -".md".length), text: textIn(file), type });
      continue;
    }
    const { type, title, description, sources, verified, generated } = header.data;
    const text = textIn(file.replace(/\r/g, ""));
    const before = written.get(path)?.replace(/\r/g, "");
    const checks = JSON.stringify(itemHeaderForm.safeParse(headerOf(before ?? "")).data?.verified ?? []);
    const confirmed = verified.some(
      (one) => one.by === "human:operator" && !checks.includes(JSON.stringify(one)),
    );
    const edited = before !== undefined && textIn(before) !== text && !confirmed;
    const id = name.slice(0, -".md".length);
    items.push({
      id,
      type,
      title,
      description,
      text,
      sources,
      verified,
      generated_at: generated?.at,
      keep: header.data["x-runizer-keep"],
      edited,
    });
    problems.push(...deadLinks(top, path, text).map((to) => `${path}: the link to ${to} leads nowhere`));
  }
  for (const { id, sources } of items)
    for (const { resource } of sources)
      if (resource.startsWith("item:") && !items.some((one) => `item:${one.id}` === resource))
        problems.push(`${KNOWLEDGE}/${id}.md: the link to ${resource} leads nowhere`);
  return { items, problems, headless };
}

/** Links of the text to a file: from its folder, or with a `/` from that of knowledge (KN-04). */
const deadLinks = (top: string, path: string, text: string): string[] =>
  [...text.matchAll(LINK)]
    .map(([, to = ""]) => to)
    .filter((to) => !EXTERNAL.test(to))
    .filter((to) => !exists(join(top, to.startsWith("/") ? KNOWLEDGE : dirname(path), to)));
