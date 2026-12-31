// The items of knowledge: what they are, what the script computes of them, and who receives which (spec-04).
import { z } from "zod";
import type { Activity, Place } from "./line.ts";

export const KNOWLEDGE = "docs/knowledge";
/** Made from the headers, never edited (KN-02). */
export const INDEX = `${KNOWLEDGE}/index.md`;
export const FAMILIES = ["domain", "architecture", "operational"] as const;
export type Family = (typeof FAMILIES)[number];
export const ITEM_TYPES = ["Fact", "Decision", "Rule", "Reference"] as const;
/** Letters of any language, in lower case. */
const WORD = "[\\p{Ll}\\p{Lo}\\p{Lm}\\p{M}\\p{N}]+";
/** `<family>/<a-name>`, in lower case with hyphens; `index` and `log` are not allowed (KN-01). */
export const ITEM_ID = new RegExp(`^(${FAMILIES.join("|")})/(?!(index|log)$)${WORD}(-${WORD})*$`, "u");
/** Lines of text of the items given to one launch (KN-40). */
const MOST_LINES = 200;
/** Days after which evidence that is neither a file nor an item is doubted (spec-04, section 2). */
export const AGE_DAYS = 180;

/** A text to be read, by the end of its name. */
export const DOCUMENT = /\.(md|mdx|txt|rst|adoc)$/i;
/** The file of an item, or a document of the project, named by its path: the name of an item holds no dot (KN-01). */
export const pathOfItem = (item: string): string => (DOCUMENT.test(item) ? item : `${KNOWLEDGE}/${item}.md`);
/** The README, the guide of contribution, `docs/` and the ADR (KN-50). A `.txt` elsewhere may be read by a program. */
export const isDocument = (path: string): boolean =>
  /(^|\/)(README|CONTRIBUTING)[^/]*\.(md|mdx|txt|rst|adoc)$|^docs?\/.*\.(md|mdx|rst|adoc)$/i.test(path) ||
  (SAYS_DECISION.test(path) && /\.(md|mdx|rst|adoc)$/i.test(path));
/** `adr`, `madr` or `decision` in a name of the path, whatever is around. */
const SAYS_DECISION = /(^|[^a-z])m?adrs?([^a-z]|$)|decision/i;
/** One of the ADR: read, never written (S-66). In doubt it is one, as a numbered document is. */
export const isDecision = (path: string): boolean =>
  SAYS_DECISION.test(path) || /(^|\/)\d{3,}[-_ .][^/]*$/.test(path);

const word = z.string().regex(/\S/);
/** What a human must write for an item to be given: the rest may be left out. Unknown fields stay (KN-03). */
export const itemHeaderForm = z.looseObject({
  type: z.enum(ITEM_TYPES),
  title: word,
  description: word,
  generated: z.looseObject({ at: z.string().optional() }).optional(),
  "x-runizer-keep": z.boolean().optional(),
  verified: z
    .array(
      z.union([
        word.transform((by) => ({ by, at: undefined })),
        z.looseObject({ by: word, at: z.string().optional() }),
      ]),
    )
    .default([]),
  sources: z
    .array(
      z.looseObject({
        resource: word,
        "x-runizer-quote": z.string().optional(),
        "x-runizer-hash": z.string().optional(),
      }),
    )
    .default([]),
});

export interface Source {
  readonly resource: string;
  readonly "x-runizer-quote"?: string | undefined;
  readonly "x-runizer-hash"?: string | undefined;
}
export interface Item {
  /** Its path without `.md`, from the folder of knowledge (KN-01). */
  readonly id: string;
  readonly type: (typeof ITEM_TYPES)[number];
  readonly title: string;
  readonly description: string;
  readonly text: string;
  readonly sources: readonly Source[];
  readonly verified: readonly { readonly by: string; readonly at?: string | undefined }[];
  readonly generated_at?: string | undefined;
  /** Only the human may remove it. */
  readonly keep?: boolean | undefined;
  /** Its text was changed outside Runizer since Runizer wrote it, and the human has not confirmed it since (KN-53, KN-54). */
  readonly edited: boolean;
}
/** Never by an agent (KN-11). */
export const isConfirmed = ({ verified }: Pick<Item, "verified">): boolean =>
  verified.some(({ by }) => by === "human:operator");
export interface Shelved extends Item {
  readonly doubtful: boolean;
  readonly unconfirmed: boolean;
}

export interface Proofs {
  /** The text of a file of the project, or nothing. */
  readonly textOf: (path: string) => string | undefined;
  readonly hashOf: (text: string) => string;
  /** 180 days ago: what was last checked before is old. */
  readonly old_before: string;
}

const flat = (text: string) => text.replace(/\s+/g, " ").trim();
/** `repo:<repository>:<path>` is another repository: not looked at yet. */
const fileOf = (resource: string) => /^(?:repo|document):([^:]+)$/.exec(resource)?.[1];

/** On the words of the human, and on nothing else. */
const restsOnWords = ({ sources }: Pick<Item, "sources">): boolean =>
  sources.length > 0 && sources.every((one) => /^human(:|$)/.test(one.resource));
/** Their words that became doubtful: only they confirm them again, and nothing waits for it (KN-38). */
export const wordsInDoubt = (shelf: readonly Shelved[]): string | null => {
  const all = shelf.filter((one) => one.doubtful && restsOnWords(one));
  const typed = all.map(({ id }) => `\`runizer confirm ${id}\``).join(", ");
  return typed
    ? `Your own words, old by now or changed by hand. Type it for what still holds: ${typed}.`
    : null;
};

/** The two states that are computed, and never written. */
export function shelve(items: readonly Item[], proofs: Proofs): Shelved[] {
  const doubts = new Map<string, boolean>();
  const isDoubtful = (item: Item): boolean => {
    const known = doubts.get(item.id);
    if (known !== undefined) return known;
    // Two items that are the evidence of one another prove nothing more, and nothing less.
    doubts.set(item.id, false);
    const doubtful = item.edited || isDisproved(item) || isOld(item);
    doubts.set(item.id, doubtful);
    return doubtful;
  };
  const isDisproved = (item: Item) =>
    item.sources.some((source) => {
      const { resource } = source;
      if (resource.startsWith("item:")) {
        const other = items.find(({ id }) => `item:${id}` === resource);
        return !other || isDoubtful(other);
      }
      const path = fileOf(resource);
      if (path === undefined) return false;
      const text = proofs.textOf(path);
      if (text === undefined) return true;
      // A reference is doubtful only when its target is gone.
      if (item.type === "Reference") return false;
      const quote = flat(source["x-runizer-quote"] ?? "");
      const hash = source["x-runizer-hash"];
      return quote ? !flat(text).includes(quote) : hash !== undefined && hash !== proofs.hashOf(text);
    });
  const isOld = ({ type, sources, verified, generated_at }: Item) => {
    if (type === "Reference" || sources.some((one) => /^(repo|document|item):/.test(one.resource)))
      return false;
    // Only the human confirms their own words again (S-56); until then they date from their writing.
    const words = restsOnWords({ sources });
    const counts = verified.filter((one) => !words || one.by === "human:operator").at(-1);
    const at = counts ? counts.at : words ? generated_at : undefined;
    return at !== undefined && at < proofs.old_before;
  };
  return items.map((item) => ({
    ...item,
    doubtful: isDoubtful(item),
    unconfirmed:
      (item.type === "Decision" || item.id.startsWith("domain/")) &&
      !isConfirmed(item) &&
      !item.sources.some((one) => one.resource.startsWith("document:") && one["x-runizer-quote"]),
  }));
}

const marks = ({ type, doubtful, unconfirmed }: Shelved) =>
  [type, ...(doubtful ? ["doubtful"] : []), ...(unconfirmed ? ["not confirmed"] : [])].join(", ");
export const nameOfItem = (item: Shelved) => `${item.id} (${marks(item)})`;
export const lineOfIndex = (item: Shelved, link: string) =>
  `- [${inLine(item.title, 100)}](${link}): ${inLine(item.description, 200)} (${marks(item)})`;
/** A header is text of the repository, and goes in a list of every brief: one line, short, with no link of its own. */
const inLine = (text: string, most: number) =>
  flat(text.replace(/[\p{Cc}\p{Cf}]/gu, " "))
    .replaceAll("[", "(")
    .replaceAll("]", ")")
    .slice(0, most);

/** In the form of OKF, which gives its version here (spec-06, section 5). */
export const indexOf = (shelf: readonly Shelved[]): string =>
  `---\nokf_version: "0.3"\n---\n# Knowledge\n\n${shelf.map((one) => `${lineOfIndex(one, `${one.id}.md`)}\n`).join("")}`;

/** Lines of the list of the documents (KN-50). */
const MOST_DOCUMENTS = 50;
/** One line for each document that no `Reference` names, or for each of their folders if they are too many (KN-50). */
export function linesOfDocuments(
  paths: readonly string[],
  shelf: readonly Shelved[],
  titleOf: (path: string) => string,
): string[] {
  const references = shelf.filter((one) => one.type === "Reference");
  const indexed = references.flatMap((one) => one.sources.map(({ resource }) => fileOf(resource)));
  const left = paths.filter((path) => !indexed.includes(path));
  if (left.length <= MOST_DOCUMENTS)
    return left.map((path) =>
      [path, titleOf(path)]
        .map((one) => inLine(one, 200))
        .filter(Boolean)
        .join(": "),
    );
  const folders = new Map<string, number>();
  for (const path of left) {
    const folder = path.slice(0, path.lastIndexOf("/") + 1) || "./";
    folders.set(folder, (folders.get(folder) ?? 0) + 1);
  }
  const lines = [...folders].map(([folder, count]) => `${inLine(folder, 200)}: ${count} documents`);
  const more = lines.length - MOST_DOCUMENTS;
  return more > 0 ? [...lines.slice(0, MOST_DOCUMENTS - 1), `and ${more + 1} more folders`] : lines;
}

const [D, A, O] = FAMILIES;
/** The table of KN-40, by the step of a wave or the phase of a run. */
const OF_PLACE: Record<Place, readonly Family[]> = {
  findings: [D],
  cause: [A],
  objective: [D],
  solution: [A],
  roadmap: [A, O],
  needs: [D],
  design: [A],
  planning: [O],
  code: [O],
  verification: [D, O],
};
/** The phases of each call that is not one phase: a light run, then those that judge (KN-40). */
const PLACES_OF: Partial<Record<Activity, readonly Place[]>> = {
  "test-command": ["code"],
  "review-test-command": ["code"],
  task: ["code"],
  "read-task": ["code"],
  "light-work": ["design", "planning", "code"],
  // No phase: they receive by name what the run may touch (KN-31).
  retrospective: [],
  knowledge: [],
  "review-knowledge": [],
  "review-analysis": ["findings", "cause", "objective", "solution"],
  "review-roadmap": ["roadmap"],
  "review-plan": ["needs", "design", "planning"],
  observation: ["verification"],
  "review-observation": ["verification"],
  "review-request": ["roadmap"],
};

export interface ToGive {
  readonly activity: Activity;
  /** For a diagnosis: where the work stopped. */
  readonly stuck?: Place | undefined;
  /** By the planning, for this task (KN-41). */
  readonly named: readonly string[];
  /** The rules as they were when the work started: one written or corrected since is for the next work (KN-24). */
  readonly rules_then: ReadonlyMap<string, Pick<Item, "title" | "text" | "sources">>;
  /** How many times each was given before. */
  readonly times: ReadonlyMap<string, number>;
}

/** The rules in force, then the items whose text is given: those named, then those of the families (KN-40). */
export function selected(shelf: readonly Shelved[], { activity, stuck, named, rules_then, times }: ToGive) {
  const places = activity === "diagnosis" ? [stuck ?? "code"] : (PLACES_OF[activity] ?? [activity as Place]);
  const families: readonly string[] = places.flatMap((one) => OF_PLACE[one]);
  const rules = shelf.flatMap((one) => {
    const then = one.type === "Rule" && rules_then.get(one.id);
    return then ? [{ ...one, ...then }] : [];
  });
  const others = shelf.filter((one) => one.type !== "Rule");
  const count = (one: Shelved) => times.get(one.id) ?? 0;
  const items = others.filter((one) => named.includes(one.id));
  let lines = items.reduce((sum, one) => sum + linesIn(one), 0);
  for (const one of others
    .filter((one) => !named.includes(one.id) && families.includes(one.id.split("/")[0] ?? ""))
    .sort(
      (a, b) => Number(a.doubtful) - Number(b.doubtful) || count(b) - count(a) || (a.id < b.id ? -1 : 1),
    )) {
    if (lines + linesIn(one) > MOST_LINES) continue;
    lines += linesIn(one);
    items.push(one);
  }
  return { rules, items };
}
const linesIn = ({ text }: Shelved) => text.split("\n").length;
