// The retrospective of a run (spec-03, section 7) and the knowledge of a closing (spec-02, section 6): the operations
// that an agent asks for, what the script refuses of them, and what comes next. An agent writes no file (KN-10, RN-61).

import { z } from "zod";
import { type Command, commandsOfFacts, judgedHarmless, seenByCommand } from "./commands.ts";
import { AUTHOR, anyHarmless, type Form, isAgainst, REVIEW } from "./form.ts";
import { fromJsonOrNothing } from "./json.ts";
import {
  DOCUMENT,
  FAMILIES,
  ITEM_ID,
  ITEM_TYPES,
  isConfirmed,
  isDecision,
  KNOWLEDGE,
  pathOfItem,
  type Shelved,
} from "./knowledge.ts";
import { type LineContent, type LineOf, TEST_ITEM } from "./line.ts";
import { afterLaunch, launch, write } from "./loop.ts";
import { paysTwo } from "./question.ts";
import type { Action } from "./run/decide.ts";
import type { Returned } from "./run/judge.ts";
import type { Run } from "./run/state.ts";
import { path as inProject, type Statements, source, text, texts } from "./statements.ts";
import { HIDDEN } from "./suite.ts";
import type { Results } from "./wave/judge.ts";
import type { Wave } from "./wave/state.ts";

/** Lines of the text of an item, of all the rules together, and entries of the index (KN-13); lines of a passage of a document. */
export const MOST = { lines: 60, rules: 100, entries: 150, operations: 20, passage: 10 };
/** A line of a header. */
const line = text.max(200).regex(/^[^\n\r]*$/, "one line");
const body = text.max(8000);
const sources = z.array(source).min(1).max(10);
const op = z.string().regex(/^P[1-9]\d*$/, "P and a number");
const on = { id: op, item: line };
const operation = z.discriminatedUnion("do", [
  z.strictObject({
    ...{ id: op, do: z.literal("add"), family: z.enum(FAMILIES), type: z.enum(ITEM_TYPES) },
    ...{ title: line, description: line, text: body, sources, keep: z.boolean().optional() },
  }),
  z.strictObject({ ...on, do: z.literal("correct"), text: body, sources, why: line }),
  z.strictObject({
    ...{ ...on, do: z.literal("check"), sources },
    // For an item without a valid header only, that they complete (KN-53).
    ...{ type: z.enum(ITEM_TYPES).optional(), title: line.optional(), description: line.optional() },
  }),
  z.strictObject({ ...on, do: z.literal("remove"), why: line }),
  z.strictObject({ ...on, do: z.literal("shorten"), text: body, why: line }),
  z.strictObject({
    ...{ id: op, do: z.literal("merge"), items: z.array(line).min(2).max(10), into: line },
    ...{ text: body, why: line },
  }),
  z.strictObject({ ...on, do: z.literal("move"), to: line, why: line }),
  z.strictObject({
    ...{ id: op, do: z.literal("correct-document"), document: inProject },
    ...{ passage: body, text: body, sources, why: line },
  }),
]);
export type Operation = z.infer<typeof operation>;

/** What the human says to write what loosens a protection. */
export const YES = { id: "yes", option: "yes, write it" };
const AS = "\n\n---\nProposed as: ";
/** The text of a need for it (WV-94), which gives the operation back as it is then: the human may have changed it. */
export function proposal(one: Extract<Operation, { do: "add" | "correct" }>): string {
  const said =
    one.do === "add"
      ? { do: one.do, family: one.family, type: one.type, description: one.description }
      : { do: one.do, item: one.item, why: one.why };
  return `${one.text.trim()}${AS}${JSON.stringify(said)}`;
}
export function proposedIn({
  need,
  need_filed,
}: Pick<LineOf<"created">, "need" | "need_filed">): Operation | undefined {
  const at = need_filed ? need.lastIndexOf(AS) : -1;
  if (at < 0) return undefined;
  const said = fromJsonOrNothing(need.slice(at + AS.length).split("\n")[0] ?? "");
  const { do: does, family, type, description, item, why } = Object(said);
  const [title, ...text] = need.slice(0, at).split("\n\n");
  return operation.safeParse({
    ...{ id: "P1", do: does, text: text.join("\n\n") },
    ...(does === "add" ? { title, family, type, description } : { item, why }),
    sources: [{ resource: "human:q-1", quote: YES.option }],
  }).data;
}

export const LEARN_FORMS = {
  retrospective: {
    outcomes: AUTHOR,
    kinds: [],
    fields: z.strictObject({
      operations: z.array(operation).max(MOST.operations),
      reported: z.array(z.strictObject({ item: line.optional(), text: body })).optional(),
      still_true: texts.optional(),
      advice: texts.optional(),
      other_needs: z.array(z.strictObject({ title: line, text: body })).optional(),
      rules: texts.optional(),
      decisions: texts.optional(),
    }),
  },
  "review-knowledge": {
    ...REVIEW,
    /** The operations that loosen a protection: said by a reader, never by the script (KN-23, CG-68). */
    fields: z.strictObject({ ...anyHarmless, loosens: z.array(op).optional() }),
  },
} as const satisfies Record<string, Form>;

/** What the script knows of the project, to believe an operation. */
export interface World {
  readonly shelf: readonly Shelved[];
  /** A run of a wave: a rule or a decision is only proposed, for the closing (RN-65). */
  readonly proposes: boolean;
  /** The items followed by git that have no valid header: their text, and the type that they already say. */
  readonly headless: ReadonlyMap<string, { readonly text: string; readonly type?: Type | undefined }>;
  /** What is written is what the human types yes to: no agent changes what they confirmed (KN-33), they may. */
  readonly typed: boolean;
  /** Those that this run may touch (KN-31). */
  readonly allowed: ReadonlySet<string>;
  /** Named by the design as made false: each one is answered (RN-60). */
  readonly named: readonly string[];
  /** Why the file of this item may not be written: it is the human's, or not a file of ours. */
  readonly held: (id: string) => string | undefined;
  /** The text of a document of the project that may be corrected, as it is: nothing of another file (KN-34). */
  readonly documentOf: (path: string) => string | undefined;
  /** A file that instructs agents, by its name or because one of these imports it or leads to it. */
  readonly instructs: (path: string) => boolean;
  /** The items, with or without a valid header, whose links lead to this one (KN-04). */
  readonly linked: (id: string) => readonly string[];
  /** Files of knowledge that a check reads. */
  readonly read: readonly string[];
  readonly textOf: (path: string) => string | undefined;
  /** The words of the human: nothing of a need that a work had filed. */
  readonly need: string;
  readonly answerOf: (question: string) => string | undefined;
  /** What this work chose, in its own words, never what it set aside: the reason of a decision. */
  readonly chosen: string;
  /** The files that the starting commit holds as they are now: another document may be the word of an agent (KN-12). */
  readonly since_start: { has(path: string): boolean };
  /** The commands of the tests, and what the last pass said (KN-12). */
  readonly tested: ReadonlyMap<string, { readonly exit: number | null; readonly words: string }>;
}

/** The name of a new item says its title (KN-01). */
export const slugOf = (title: string): string =>
  [
    ...title
      .normalize("NFKD")
      // The accents of Latin letters only: elsewhere a mark is a part of the letter.
      .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
      .normalize("NFC")
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-"),
  ]
    .slice(0, 60)
    .join("")
    .replace(/^-+|-+$/g, "");
/** Its item, or its document. */
export const itemOf = (one: Operation): string => {
  if (one.do === "add") return `${one.family}/${slugOf(one.title)}`;
  if (one.do === "correct-document") return one.document;
  return one.do === "merge" ? one.into : one.item;
};
/** All the items that it names: those that it changes, takes away or makes. */
export const itemsOf = (one: Operation): string[] => {
  if (one.do === "merge") return [...new Set([...one.items, one.into])];
  return one.do === "move" ? [one.item, one.to] : [itemOf(one)];
};
/** The items whose file goes away, or changes its name: the links to them are corrected (KN-04). */
export const gone = (one: Operation): string[] => {
  if (one.do === "move") return [one.item];
  return one.do === "merge" ? one.items.filter((id) => id !== one.into) : [];
};

const flat = (words: string) => words.replace(/\s+/g, " ").trim();
const fileOf = (resource: string) => /^(?:repo|document):(.+)$/.exec(resource)?.[1];
/** Written in one way only; nothing if it is out of the project. */
const inside = (one: string) => inProject.safeParse(one).data;

/** The words of the human, or those in which this work chose; nothing for another kind of source. */
function toldBy(resource: string, world: World): { who: string; said: string } | null {
  if (resource === "choice") return { who: "this work did not choose in", said: world.chosen };
  if (resource !== "human" && !resource.startsWith("human:")) return null;
  const said = resource === "human" ? world.need : world.answerOf(resource.slice("human:".length));
  return { who: "the human did not say", said: said ?? "" };
}

/** What is wrong in the evidence of one operation, whatever it proves (KN-12). */
function unseen(all: z.infer<typeof sources>, world: World): string | null {
  for (const { resource, quote = "", exit, output = quote } of all) {
    const words = flat(quote);
    const file = fileOf(resource);
    const told = toldBy(resource, world);
    if (file !== undefined) {
      const path = inside(file);
      if (!path || path.startsWith(`${KNOWLEDGE}/`) || path.startsWith(".runizer"))
        return `${file} cannot be evidence`;
      const held = world.textOf(path);
      if (held === undefined) return `${path} is not a text of the project`;
      if (!words || !flat(held).includes(words)) return `these words are not in ${path}: ${quote}`;
    } else if (told) {
      if (!words || !flat(told.said).includes(words)) return `${told.who} these words: ${quote}`;
    } else if (resource.startsWith("item:")) {
      if (!world.shelf.some((one) => one.type === "Fact" && resource === `item:${one.id}`))
        return `${resource} is no fact of the project`;
    } else if (resource.startsWith("command:")) {
      if (exit === undefined) return `${resource}: exit is missing`;
      const command = resource.slice("command:".length);
      const last = world.tested.get(command);
      if (last && last.exit !== exit) return `${command} ended with ${last.exit} the last time, not ${exit}`;
      if (last && !flat(last.words).includes(flat(output)))
        return `${command} did not say these words the last time: ${output}`;
    } else
      return `${resource}: resource: human, human:<question>, choice, item:, repo:, document: or command:`;
  }
  return null;
}

/** The same, for the type and the family of its item (spec-04, section 3). */
function evidence(type: Type, family: string, all: z.infer<typeof sources>, world: World): string | null {
  const wrong = unseen(all, world);
  if (wrong || all.some(({ resource }) => proves(type, family, resource, world))) return wrong;
  if (type === "Reference")
    return "a reference is proved by its document, a passage quoted; in the domain, one that the starting commit holds as it is now";
  if (type === "Decision")
    return "a decision is proved by the words of the human, or `choice` and its reason";
  if (type === "Rule")
    return "a rule is proved by a fact seen in this project: `item:` and its name, the words of the human, a file or a command; in the domain, neither the code, nor a fact that rests on it, nor a document that this work wrote";
  return {
    domain:
      "the domain is proved by the words of the human or a document that the starting commit holds as it is now, never by the code alone (say what the code does, its intention unknown, in the architecture)",
    architecture: "the architecture is proved by a file, its passage quoted",
    operational: "the operation is proved by a command, its exit code and its words",
  }[family as (typeof FAMILIES)[number]];
}

/** Whether a source of this name is evidence of the kind that the type and the family ask (spec-04, section 3). */
function proves(type: Type, family: string, resource: string, world: World): boolean {
  if (type === "Reference" && family !== "domain") return DOCUMENT.test(fileOf(resource) ?? "");
  if (type === "Decision") return /^(human|choice)(:|$)/.test(resource);
  if (type === "Rule") {
    if (family !== "domain") return !resource.startsWith("choice");
    // In the domain, code says nothing of what is wanted: neither itself, nor through a fact that rests on it.
    const fact = world.shelf.find(({ id }) => resource === `item:${id}`);
    if (fact) return isConfirmed(fact) || !unfit(family, [fact], world);
  }
  if (family === "operational") return resource.startsWith("command:");
  const path = fileOf(resource);
  if (family === "architecture") return path !== undefined;
  if (resource.startsWith("human")) return type !== "Reference";
  // A document only as the starting commit holds it: another may be the word of an agent (KN-12).
  const document = inside(path ?? "") ?? "";
  return DOCUMENT.test(document) && !document.startsWith(`${KNOWLEDGE}/`) && world.since_start.has(document);
}

type Type = Shelved["type"];
const familyOf = (id: string) => id.split("/")[0] ?? "";
const linesOfText = (words: string) => words.split("\n").length;
const TEST_KEPT = "the item of the test command is written by the script alone (KN-27)";

/** What the human approves, and what the agents receive, is what is seen: a terminal hides these, or obeys them. */
function hidden(one: unknown): boolean {
  if (typeof one === "string") return HIDDEN.test(one.replace(/[\n\t]/g, ""));
  return typeof one === "object" && one !== null && Object.values(one).some(hidden);
}

function refusal(one: Operation, world: World): string | null {
  if (hidden(one)) return "its words hold a hidden character: write them without it";
  if (itemsOf(one).some((id) => pathOfItem(id) === TEST_ITEM)) return TEST_KEPT;
  const read = itemsOf(one).find((id) => world.read.includes(pathOfItem(id)));
  if (read) return `a check of this run reads ${DOCUMENT.test(read) ? "this document" : "this item"}`;
  if (one.do === "correct-document") return refusedDocument(one, world);
  if (world.proposes && typesOf(one, world).some((type) => type === "Rule" || type === "Decision"))
    return "in a run of a wave, a rule or a decision is only proposed, in `rules` or `decisions` (RN-65)";
  if (one.do === "add") return refusedAdd(one, world) ?? written(one, world);
  if (one.do === "shorten" || one.do === "merge" || one.do === "move") return refusedOrder(one, world);
  return refusedChange(one, world) ?? written(one, world);
}

type Correction = Extract<Operation, { do: "correct-document" }>;
/** The document once corrected; nothing if the passage is not there, word for word and once only. */
export function corrected(held: string, { passage, text }: Pick<Correction, "passage" | "text">) {
  // Its ends of line stay as they are.
  const as = (words: string) => (held.includes("\r\n") ? words.replace(/\r?\n/g, "\r\n") : words);
  const parts = held.split(as(passage));
  return parts.length === 2 ? parts.join(as(text)) : undefined;
}

/** Whether it is a fact, proven false, is for the reader (KN-34); what the script sees is here. */
function refusedDocument(one: Correction, world: World): string | null {
  const { document, passage, text, sources } = one;
  if (isDecision(document)) return "an ADR is read, never written: report what is false there";
  const held = world.documentOf(document);
  if (held === undefined) return `${document} is no document that may be corrected: report it`;
  const why = world.held(document);
  if (why) return why;
  if ([passage, text].some((words) => linesOfText(words) > MOST.passage))
    return `more than ${MOST.passage} lines: correct the fact alone, and report the rest`;
  const now = corrected(held, one);
  if (now === undefined) return `the passage is not in ${document}, word for word and once only`;
  if (!sources.some(({ resource }) => resource !== "choice" && inside(fileOf(resource) ?? "") !== document))
    return "neither the document itself nor a choice of this work proves that it is false";
  return (
    unseen(sources, world) ?? (world.instructs(document) ? refusedInstruction(held, now, one, world) : null)
  );
}

/** Words that a shell reads as they are: no comment, no second command, nothing between quotes that is a sentence. */
const PLAIN = /^[\w./:=@,+*-]+( [\w./:=@,+*-]+)*$/;
/**
 * In a file that instructs agents, an instruction is an intention (KN-34): no word of the author enters there, and none goes.
 * Only the test command of this work, which passed, takes the place of a command between backquotes that was run again and
 * failed. The rest, a path or a block of code too, is for the human.
 */
function refusedInstruction(held: string, now: string, { sources }: Correction, world: World): string | null {
  // One part out of two is between backquotes.
  const [old, made] = [held, now].map((text) => text.split(/`([^`\n]+)`/)) as [string[], string[]];
  const changed = made.flatMap((part, at) => (part === old[at] ? [] : [at]));
  if (old.length !== made.length || changed.some((at) => at % 2 === 0))
    return "in an instruction file for agents, or one that it imports, only a command between backquotes takes the place of another: report the rest (KN-34)";
  for (const at of changed) {
    const [before = "", after = ""] = [old[at], made[at]];
    if (!PLAIN.test(after) || world.tested.get(after)?.exit !== 0)
      return `\`${after}\` is not the test command of this work, in plain words, that passed: report it (KN-34)`;
    const fails = sources.some(
      (one) =>
        one.resource === `command:${before}` && one.harmless && one.exit !== 0 && (one.in ?? ".") === ".",
    );
    if (!fails || world.tested.has(before))
      return `no source shows that \`${before}\` fails, harmless and run at the top of the project: report it (KN-34)`;
  }
  return null;
}

/** Of what it writes, and of the items that it names. */
const typesOf = (one: Operation, { shelf }: World): Type[] => [
  ...("type" in one && one.type ? [one.type] : []),
  ...shelf.filter(({ id }) => itemsOf(one).includes(id)).map(({ type }) => type),
];

/** A new text or a new header, once its item may be written: its size, then its evidence. */
function written(one: Extract<Operation, { do: "add" | "correct" | "check" | "remove" }>, world: World) {
  const held = world.held(itemOf(one));
  if (held) return held;
  if (one.do === "remove") return null;
  // A check writes no text, but one without a valid header becomes an item by it.
  const words = one.do === "check" ? world.headless.get(one.item)?.text : one.text;
  if (linesOfText(words ?? "") > MOST.lines) return TOO_LONG;
  return evidence(typesOf(one, world)[0] ?? "Fact", familyOf(itemOf(one)), one.sources, world);
}
const TOO_LONG = `more than ${MOST.lines} lines: shorten it (KN-13)`;

function refusedAdd(one: Extract<Operation, { do: "add" }>, world: World): string | null {
  const id = itemOf(one);
  if (!ITEM_ID.test(id)) return "its title gives no name";
  if (world.shelf.some((item) => item.id === id) || world.headless.has(id)) return `${id} is there already`;
  return world.shelf.some((item) => flat(item.title) === flat(one.title))
    ? "an item has this title already"
    : null;
}

function refusedChange(one: Extract<Operation, { do: "correct" | "check" | "remove" }>, world: World) {
  const id = one.item;
  const there = world.shelf.find((item) => item.id === id);
  const headless = world.headless.get(id);
  if (!there && !headless) return `${id} is no item`;
  if (!world.allowed.has(id)) return `${id} was not given to this run, nor named by its design`;
  if (headless && !(one.do === "check" && one.type && one.title && one.description))
    return `${id} has no valid header: a check completes it, with type, title and description`;
  if (headless?.type && one.do === "check" && one.type !== headless.type)
    return `its file says that it is a ${headless.type}: a check does not change it`;
  const confirmed = there && isConfirmed(there) && !world.typed;
  // Committed by Runizer, a text that the human never saw would pass for the one that they confirmed.
  if (there && one.do === "check" && !(confirmed && there.edited))
    return (one.type ?? one.title ?? one.description)
      ? "its header is valid: a check changes nothing of it"
      : null;
  if (!there) return null;
  if (confirmed)
    return one.do === "check"
      ? "its text was changed after the human confirmed it: only they confirm the new one, report it (KN-33)"
      : "the human confirmed it: no agent changes it, report the gap (KN-33)";
  if (one.do === "remove" && there.type === "Rule")
    return `only the human removes a rule: propose it to them in \`reported\` (${one.why})`;
  return one.do === "remove" && there.keep ? "marked keep: only the human removes it" : null;
}

/** `shorten`, `merge`, `move`: the meaning stays, which the reader judges (KN-32); the rest is seen here. */
function refusedOrder(
  one: Extract<Operation, { do: "shorten" | "merge" | "move" }>,
  world: World,
): string | null {
  const named = one.do === "merge" ? one.items : [one.item];
  const found = named.map((id) => world.shelf.find((item) => item.id === id));
  const items = found.filter((item) => item !== undefined);
  const missing = named.find((_, at) => !found[at]);
  if (missing) return `${missing} is no item with a valid header`;
  const unseen = named.find((id) => !world.allowed.has(id));
  if (unseen) return `${unseen} was not given to this run, nor named by its design`;
  if (items.some((item) => item.edited))
    return "its text was changed outside Runizer: check or correct it first (KN-53)";
  const held = itemsOf(one).map(world.held).find(Boolean) ?? refusedLinks(one, world);
  if (held) return held;
  if (one.do === "shorten")
    return one.text.trim().length < (items[0]?.text.length ?? 0) ? null : "the new text is not shorter";
  if (one.do === "move") return refusedMove(one.to, items[0] as Shelved, world);
  return refusedMerge(one, items, world);
}

/** An item that links to what goes away is written too, to correct the link (KN-04): it must be one that may be. */
function refusedLinks(one: Operation, world: World): string | null {
  for (const id of gone(one).flatMap(world.linked)) {
    if (pathOfItem(id) === TEST_ITEM) return TEST_KEPT;
    if (world.headless.has(id))
      return "an item without a valid header links to it, and its text is not changed (KN-04, KN-53)";
    if (world.read.includes(pathOfItem(id))) return "a check of this run reads an item that links to it";
    if (world.shelf.some((item) => item.id === id && item.edited))
      return `${id} links to it, and was changed outside Runizer: check it first (KN-53)`;
    const held = world.held(id);
    if (held) return held;
  }
  return null;
}

function refusedMove(to: string, item: Shelved, world: World): string | null {
  if (!ITEM_ID.test(to)) return `${to}: <family>/<a-name>, in lower case with hyphens`;
  if (world.shelf.some((other) => other.id === to) || world.headless.has(to)) return `${to} is there already`;
  return familyOf(to) === familyOf(item.id) ? null : unfit(familyOf(to), [item], world);
}

/** What is taken into another family rests there as if it were written there: its words seen again (KN-12). */
function unfit(family: string, items: readonly Shelved[], world: World): string | null {
  const rests = items.some(({ type, sources }) =>
    sources.some(({ resource, "x-runizer-quote": quote = "" }) => {
      const file = fileOf(resource);
      if (!proves(type, family, resource, world)) return false;
      return !file || (!!flat(quote) && flat(world.textOf(file) ?? "").includes(flat(quote)));
    }),
  );
  return rests ? null : `its evidence is not of the kind that the ${family} asks`;
}

/** What only the human removes is never taken into another one; a confirmation is never lost by it (KN-33). */
function refusedMerge(
  one: Extract<Operation, { do: "merge" }>,
  items: readonly Shelved[],
  world: World,
): string | null {
  if (new Set(one.items).size < one.items.length || !one.items.includes(one.into))
    return "items: each once, and `into` is one of them";
  if (new Set(items.map((item) => item.type)).size > 1) return "they are not of the same type";
  if (items.some((item) => item.keep && item.id !== one.into))
    return "one is marked keep: only the human removes it; it is the one that stays";
  if (items.some(isConfirmed) && !items.every(isConfirmed))
    return "the human confirmed one and not all: its confirmation would be lost (KN-33)";
  // Each one that comes from another family, by its own evidence: that of the one that stays says nothing of it.
  const wrong = items
    .filter((item) => familyOf(item.id) !== familyOf(one.into))
    .map((item) => unfit(familyOf(one.into), [item], world))
    .find(Boolean);
  if (wrong) return wrong;
  return linesOfText(one.text) > MOST.lines ? TOO_LONG : null;
}

/** How many lines more, or fewer, this operation gives to all the rules together. */
function moreOfRules(one: Operation, { shelf, headless }: World): number {
  if (one.do === "check") return one.type === "Rule" ? linesOfText(headless.get(one.item)?.text ?? "") : 0;
  if (one.do === "add") return one.type === "Rule" ? linesOfText(one.text) : 0;
  if (!("text" in one) || one.do === "correct-document") return 0;
  const named = one.do === "merge" ? one.items : [one.item];
  const before = linesOfRules(shelf.filter(({ id }) => named.includes(id)));
  return before > 0 ? linesOfText(one.text) - before : 0;
}
const linesOfRules = (shelf: readonly Shelved[]): number =>
  shelf.reduce((sum, { type, text }) => sum + (type === "Rule" ? linesOfText(text) : 0), 0);

/** What the script refuses, by the name of each operation. The limits count them all together (KN-13). */
export function refusals(all: readonly Operation[], world: World): Map<string, string> {
  const found = new Map<string, string>();
  const met = new Set<string>();
  const names = new Set<string>();
  for (const one of all) {
    const twice = names.has(one.id)
      ? "this name is given twice"
      : itemsOf(one).some((id) => met.has(id))
        ? "another operation names this item"
        : null;
    const why = twice ?? refusal(one, world);
    names.add(one.id);
    for (const id of itemsOf(one)) met.add(id);
    if (why) found.set(one.id, why);
  }
  const removed = all.flatMap((one) => (one.do === "remove" && !found.has(one.id) ? [one.item] : []));
  for (const one of all) {
    const lost =
      "sources" in one && removed.find((id) => one.sources.some((by) => by.resource === `item:${id}`));
    if (lost && !found.has(one.id))
      found.set(one.id, `its evidence, ${lost}, is removed by another operation`);
  }
  const accepted = all.filter((one) => !found.has(one.id));
  let lines = accepted.reduce((sum, one) => sum + moreOfRules(one, world), linesOfRules(world.shelf));
  for (const one of accepted.toReversed()) {
    const more = moreOfRules(one, world);
    if (more <= 0 || lines <= MOST.rules) continue;
    found.set(one.id, `the rules hold ${MOST.rules} lines at most, all together: shorten or merge (KN-13)`);
    lines -= more;
  }
  const kept = accepted.filter((one) => !found.has(one.id));
  let entries =
    world.shelf.length +
    kept.filter((one) => one.do === "add").length -
    kept.filter((one) => one.do === "remove").length -
    kept.flatMap((one) => (one.do === "merge" ? gone(one) : [])).length;
  for (const one of kept.toReversed())
    if (one.do === "add" && entries > MOST.entries) {
      found.set(one.id, `the index holds ${MOST.entries} entries at most: remove first (KN-13)`);
      entries -= 1;
    }
  return found;
}

export type Learnt = z.infer<(typeof LEARN_FORMS)["retrospective"]["fields"]>;

/** What is wrong in a retrospective: the first time only, then what is refused is dropped (RN-63). */
export function wrongLearning(
  { operations, still_true = [], reported = [] }: Learnt,
  world: World,
): string[] {
  const why = refusals(operations, world);
  const answered = [...operations.flatMap(itemsOf), ...still_true, ...reported.map((one) => one.item)];
  return [
    ...operations.filter((one) => why.has(one.id)).map((one) => `${one.id}: ${why.get(one.id)}`),
    ...world.named
      .filter((id) => !answered.includes(id))
      .map(
        (id) =>
          `${id}: the design says that this work makes it false: correct it, remove it, or name it in still_true or reported`,
      ),
  ];
}

/** A reader that refuses nothing of an operation has said that its commands may be run (CG-1A). */
export function unnamedIn(
  operations: readonly Operation[],
  { statements, fields }: { readonly statements: Statements; readonly fields: object },
): string[] {
  const named = judgedHarmless({ fields });
  const loosens = loosensIn({ fields });
  const against = [...statements.F.filter(isAgainst).map((one) => one.on), ...loosens];
  const unread = commandsOfOps(operations)
    .filter(({ id }) => !named.has(id) && !against.includes(id.split("#")[0]))
    .map(
      ({ id }) =>
        `fields.harmless: ${id}: its command is not named: name it, or make a serious finding on ${id.split("#")[0]}`,
    );
  const unknown = loosens.filter((id) => !operations.some((one) => one.id === id));
  return [...unread, ...unknown.map((id) => `fields.loosens: ${id} is no operation`)];
}
const commandsOfOps = (all: readonly Operation[]) =>
  commandsOfFacts(
    all.flatMap((one) =>
      "sources" in one ? [{ id: one.id, sources: one.sources }] : [],
    ) as unknown as Parameters<typeof commandsOfFacts>[0],
  );

const loosensIn = (reader: { readonly fields: object } | undefined): readonly string[] =>
  LEARN_FORMS["review-knowledge"].fields.safeParse(reader?.fields).data?.loosens ?? [];
const loosenedIn = ({ retrospective, "review-knowledge": said }: Returned): Operation[] =>
  (retrospective?.fields.operations ?? []).filter(({ id }) => loosensIn(said).includes(id));
/**
 * What a reader said to loosen a protection, in any round: each one is filed as a need (KN-23, WV-94). Said again of the
 * same item, the last one stands.
 */
export const loosening = ({ earlier = {}, ...now }: Results): Operation[] => [
  ...new Map([...loosenedIn(earlier), ...loosenedIn(now)].map((one) => [itemOf(one), one])).values(),
];

/** The operations that the reader refuses. A finding on no operation is on them all. */
export function refusedByReader(results: Results): Map<string, string> {
  const { "review-knowledge": said, retrospective } = results;
  const all = retrospective?.fields.operations ?? [];
  const loose = loosening(results);
  // Its author did not hear it: given again, under its name or on its item, it is refused whatever its reader says now.
  const loosens = all.filter((one) =>
    loose.some((of) => of.id === one.id || itemsOf(of).some((id) => itemsOf(one).includes(id))),
  );
  return new Map([
    ...(said?.statements.F.filter(isAgainst) ?? []).flatMap((finding) => {
      const one = all.filter(({ id }) => id === finding.on);
      return (one.length > 0 ? one : all).map(({ id }) => [id, `its reader: ${finding.text}`] as const);
    }),
    ...loosens.map(({ id }) => [id, "it loosens a protection: filed as a need (WV-94)"] as const),
  ]);
}

/** The verdict stands whatever happens here: what stops is dropped, and the run goes to its closing (spec-03, section 7). */
export const closes = (why: string, subject?: string): LineContent => ({
  ...{ kind: "state", of: "run", from: "running", to: "running", phase: "closing", why },
  ...(subject ? { subject: subject.slice(0, 1000) } : {}),
});
export const DROPPED = "knowledge-dropped";
/** At the closing of a wave, which goes on to its end. */
export const dropped = (why: string): LineContent => ({
  ...{ kind: "noted", what: DROPPED },
  text: why.slice(0, 1000),
});

/** What differs between the retrospective of a run and the knowledge of a closing. */
export interface Learner {
  readonly author: "retrospective" | "knowledge";
  readonly attempt: number;
  /** Sends the operations back to their author. */
  readonly rework: LineContent;
  /** The checks of this work that may be run again (RN-64). */
  readonly checks: readonly Command[];
  /** All is said, or dropped for `why`: nothing if nothing is to be written. */
  readonly over: (why?: string) => Action | null;
}

export function learning(work: Run | Wave, results: Results, by: Learner): Action | null {
  if (work.launch) {
    const next = afterLaunch(work, work.launch);
    const line = next.do === "write" ? next.line : null;
    if (line?.kind === "state" && line.to === "given-up") return by.over(line.subject ?? "");
    if (line?.kind === "noted") return by.over(line.text);
    // Said only, never waited for (spec-03, section 1).
    return next.do === "pause" && ["right-missing", "agent-silent"].includes(next.reason)
      ? by.over(next.text)
      : next;
  }
  const { retrospective } = results;
  if (!retrospective) return launch(work, by.author, by.attempt);
  const { operations } = retrospective.fields;
  if (operations.length === 0) return by.over();
  const said = results["review-knowledge"];
  if (!said) return launch(work, "review-knowledge", work.readings + 1);
  // Corrected once (RN-63), if the limit pays it: otherwise what its reader accepted is still written (CG-75).
  // What loosens a protection is not to be corrected: it is a need.
  const loosens = loosensIn(said);
  const against = said.statements.F.some((one) => isAgainst(one) && !loosens.includes(one.on ?? ""));
  if (work.readings < 2 && paysTwo(work) && against) return write(by.rework);
  const harmless = judgedHarmless(said);
  const refused = refusedByReader(results);
  const tested = work.created.settings.test.map((one) => one.run);
  const command = commandsOfOps(operations.filter((one) => !refused.has(one.id))).find(
    (one) => harmless.has(one.id) && !tested.includes(one.command) && !work.checks[one.id],
  );
  const answers = { met: "yes", unmet: "no", cannot: "no" } as const;
  if (command && !work.learnt) return seenByCommand(work, command, harmless, answers);
  if (!work.learnt) return { do: "learn", undo: false };
  if (work.learnt.applied.length === 0) return by.over();
  // The checks that read a file of knowledge are run again (RN-64); those that read a document corrected too: a command
  // proves only what it was seen to pass on these files (CG-C2, CG-8B).
  const changed = [
    KNOWLEDGE,
    ...work.learnt.applied.map(({ item }) => item).filter((one) => DOCUMENT.test(one)),
  ];
  const again = by.checks
    .filter((one) => changed.some((path) => one.command.includes(path)))
    .map((one) => ({ ...one, id: `${one.id} again` }));
  const next = again.find((one) => !work.checks[one.id]);
  if (next) return seenByCommand(work, next, new Set(again.map((one) => one.id)), answers);
  return again.some((one) => work.checks[one.id] === "no") ? { do: "learn", undo: true } : by.over();
}
