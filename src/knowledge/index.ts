// The item of knowledge that keeps the commands of the tests (KN-27, spec-06 section 5).
import { dirname, join } from "node:path";
import { parse, stringify } from "yaml";
import { type Suite, suiteForm, TEST_ITEM, VERSION } from "../domain/index.ts";
import { isFolder, isLink, isNoFolder, readInside } from "../files/index.ts";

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

/** Its place and its text; nothing if a link or a folder is there, or on the way. */
function itemOf(top: string) {
  const path = join(top, TEST_ITEM);
  const folders = [dirname(dirname(dirname(path))), dirname(dirname(path)), dirname(path)];
  if (folders.some(isNoFolder) || isLink(path) || isFolder(path)) return null;
  return { path, old: readInside(top, TEST_ITEM, []) };
}

/** The suites that it keeps; none if it cannot be used, and they are then looked for. */
export const rememberedTest = (top: string): Suite[] => suitesOf(itemOf(top)?.old ?? "");

/** Those that this text of an item keeps. */
export function suitesOf(text: string): Suite[] {
  const kept = headerOf(text)["x-runizer-test"];
  const suites = (Array.isArray(kept) ? kept : []).map((one) => suiteForm.strip().safeParse(one));
  return suites.every((one) => one.success) ? suites.flatMap((one) => one.data ?? []) : [];
}

/** The item as it is to be written over what is there. The fields that it does not know are kept (KN-03). */
export function testItem(top: string, suites: readonly Suite[], from: string, at: string) {
  const item = itemOf(top);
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
