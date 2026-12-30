// The files of knowledge (spec-04; spec-06, section 5), and the item that keeps the commands of the tests (KN-27).
import { dirname, join } from "node:path";
import { parse, stringify } from "yaml";
import {
  FAMILIES,
  INDEX,
  type Item,
  itemHeaderForm,
  KNOWLEDGE,
  type Suite,
  suiteForm,
  TEST_ITEM,
  VERSION,
} from "../domain/index.ts";
import { allIn, exists, isFolder, isLink, isNoFolder, readInside } from "../files/index.ts";

const ITEM = /^---\n([\s\S]*?)\n---\n/;

/** Its header; nothing of a file that is not an item. */
function headerOf(text: string): Record<string, unknown> {
  try {
    const header: unknown = parse(ITEM.exec(text)?.[1] ?? "");
    return typeof header === "object" && header !== null ? { ...header } : {};
  } catch {
    return {};
  }
}

/** The place and the text of a file of knowledge; nothing if a link or a folder is there, or on the way. */
export function placeOf(top: string, name: string) {
  const path = join(top, name);
  const folders = [dirname(dirname(dirname(path))), dirname(dirname(path)), dirname(path)];
  if (folders.some(isNoFolder) || isLink(path) || isFolder(path)) return null;
  return { path, old: readInside(top, name, []) };
}

/** The suites that it keeps; none if it cannot be used, and they are then looked for. */
export const rememberedTest = (top: string): Suite[] => suitesOf(placeOf(top, TEST_ITEM)?.old ?? "");

/** Those that this text of an item keeps. */
export function suitesOf(text: string): Suite[] {
  const kept = headerOf(text)["x-runizer-test"];
  const suites = (Array.isArray(kept) ? kept : []).map((one) => suiteForm.strip().safeParse(one));
  return suites.every((one) => one.success) ? suites.flatMap((one) => one.data ?? []) : [];
}

/** The item as it is to be written over what is there. The fields that it does not know are kept (KN-03). */
export function testItem(top: string, suites: readonly Suite[], from: string, at: string) {
  const item = placeOf(top, TEST_ITEM);
  if (!item) return null;
  const { verified: _, ...old } = headerOf(item.old ?? "");
  const header = stringify(
    {
      ...old,
      type: "Fact",
      title: "How the tests are run",
      description: "Read before running the tests.",
      generated: { by: `runizer/${VERSION}`, at },
      sources: suites.map(({ run, in: folder }) => ({
        resource: `command:${run}`,
        "x-runizer-in": folder,
        "x-runizer-harmless": true,
      })),
      "x-runizer-test": suites,
    },
    { lineWidth: 0 },
  );
  return { ...item, text: `---\n${header}---\nFound in: ${from}\n` };
}

const textIn = (file: string) => file.replace(ITEM, "").trim().replace(/\r/g, "");
const NAMED = new RegExp(`^(${FAMILIES.join("|")})/(?!(index|log)\\.md$)[a-z0-9]+(-[a-z0-9]+)*\\.md$`);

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
  const folder = join(top, KNOWLEDGE);
  if ([dirname(folder), folder].some(isNoFolder)) return { items, problems };
  for (const name of allIn(folder).sort()) {
    const path = `${KNOWLEDGE}/${name}`;
    if (!name.endsWith(".md") || path === INDEX || isFolder(join(top, path))) continue;
    const file = readInside(top, path, []);
    if (!NAMED.test(name) || file === undefined) {
      problems.push(`${path} is not an item: <family>/<a-name>.md, in lower case with hyphens`);
      continue;
    }
    // An agent or a test may have written it (CG-1A).
    if (!followed.includes(path)) {
      problems.push(`${path} is not followed by git: it is not given to the agents until it is committed`);
      continue;
    }
    const header = itemHeaderForm.safeParse(headerOf(file.replace(/\r/g, "")));
    if (!header.success) {
      problems.push(`${path} has no valid header (type, title, description): it is not given to the agents`);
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
      edited,
    });
    problems.push(...deadLinks(top, path, text).map((to) => `${path}: the link to ${to} leads nowhere`));
  }
  for (const { id, sources } of items)
    for (const { resource } of sources)
      if (resource.startsWith("item:") && !items.some((one) => `item:${one.id}` === resource))
        problems.push(`${KNOWLEDGE}/${id}.md: the link to ${resource} leads nowhere`);
  return { items, problems };
}

/** Links of the text to a file: from its folder, or with a `/` from that of knowledge (KN-04). */
const deadLinks = (top: string, path: string, text: string): string[] =>
  [...text.matchAll(/\]\(([^)#\s]+)[^)]*\)/g)]
    .map(([, to = ""]) => to)
    .filter((to) => !/^[a-z][a-z0-9+.-]*:/i.test(to))
    .filter((to) => !exists(join(top, to.startsWith("/") ? KNOWLEDGE : dirname(path), to)));
