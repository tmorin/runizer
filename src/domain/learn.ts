// The retrospective of a run (spec-03, section 7) and the knowledge of a closing (spec-02, section 6): the operations
// that an agent asks for, what the script refuses of them, and what comes next. An agent writes no file (KN-10, RN-61).

import { z } from "zod";
import { type Command, commandsOfFacts, judgedHarmless, seenByCommand } from "./commands.ts";
import { AUTHOR, anyHarmless, type Form, isAgainst, REVIEW } from "./form.ts";
import { FAMILIES, ITEM_ID, ITEM_TYPES, KNOWLEDGE, type Shelved } from "./knowledge.ts";
import { type LineContent, TEST_ITEM } from "./line.ts";
import { afterLaunch, launch, write } from "./loop.ts";
import { paysTwo } from "./question.ts";
import type { Action } from "./run/decide.ts";
import type { Returned } from "./run/judge.ts";
import type { Run } from "./run/state.ts";
import { path as inProject, type Statements, source, text, texts } from "./statements.ts";
import type { Wave } from "./wave/state.ts";

/** Lines of the text of an item, and entries of the index (KN-13). */
export const MOST = { lines: 60, entries: 150, operations: 20 };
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
]);
export type Operation = z.infer<typeof operation>;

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
  "review-knowledge": { ...REVIEW, fields: z.strictObject(anyHarmless) },
} as const satisfies Record<string, Form>;

/** What the script knows of the project, to believe an operation. */
export interface World {
  readonly shelf: readonly Shelved[];
  /** The items followed by git that have no valid header. */
  readonly headless: readonly string[];
  /** Those that this run may touch (KN-31). */
  readonly allowed: ReadonlySet<string>;
  /** Named by the design as made false: each one is answered (RN-60). */
  readonly named: readonly string[];
  /** Why the file of this item may not be written: it is the human's, or not a file of ours. */
  readonly held: (id: string) => string | undefined;
  /** The items, with or without a valid header, whose links lead to this one (KN-04). */
  readonly linked: (id: string) => readonly string[];
  /** Files of knowledge that a check reads. */
  readonly read: readonly string[];
  readonly textOf: (path: string) => string | undefined;
  readonly need: string;
  readonly answerOf: (question: string) => string | undefined;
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
export const itemOf = (one: Operation): string => {
  if (one.do === "add") return `${one.family}/${slugOf(one.title)}`;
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
/** Written from change 5 of the plan on: until then, the page shows it. */
export const isOnlyShown = (one: Operation): boolean => one.do === "add" && one.type !== "Fact";

const flat = (words: string) => words.replace(/\s+/g, " ").trim();
const DOCUMENT = /\.(md|mdx|txt|rst|adoc)$/i;
const fileOf = (resource: string) => /^(?:repo|document):(.+)$/.exec(resource)?.[1];
/** Written in one way only; nothing if it is out of the project. */
const inside = (one: string) => inProject.safeParse(one).data;

/** What is wrong in the evidence of one operation, for the family of its item (KN-12; spec-04, section 3). */
function evidence(family: string, all: z.infer<typeof sources>, world: World): string | null {
  for (const { resource, quote = "", exit, output = quote } of all) {
    const words = flat(quote);
    const file = fileOf(resource);
    if (file !== undefined) {
      const path = inside(file);
      if (!path || path.startsWith(`${KNOWLEDGE}/`) || path.startsWith(".runizer"))
        return `${file} cannot be evidence`;
      const held = world.textOf(path);
      if (held === undefined) return `${path} is not a text of the project`;
      if (!words || !flat(held).includes(words)) return `these words are not in ${path}: ${quote}`;
    } else if (resource === "human" || resource.startsWith("human:")) {
      const said = resource === "human" ? world.need : world.answerOf(resource.slice("human:".length));
      if (!words || !flat(said ?? "").includes(words)) return `the human did not say these words: ${quote}`;
    } else if (resource.startsWith("command:")) {
      if (exit === undefined) return `${resource}: exit is missing`;
      const command = resource.slice("command:".length);
      const last = world.tested.get(command);
      if (last && last.exit !== exit) return `${command} ended with ${last.exit} the last time, not ${exit}`;
      if (last && !flat(last.words).includes(flat(output)))
        return `${command} did not say these words the last time: ${output}`;
    } else return `${resource}: resource: human, human:<question>, repo:, document: or command:`;
  }
  const said = all.some(({ resource }) => proves(family, resource, world));
  return said
    ? null
    : {
        domain:
          "the domain is proved by the words of the human or a document that the starting commit holds as it is now, never by the code alone (say what the code does, its intention unknown, in the architecture)",
        architecture: "the architecture is proved by a file, its passage quoted",
        operational: "the operation is proved by a command, its exit code and its words",
      }[family as (typeof FAMILIES)[number]];
}

/** Whether a source of this name is evidence of the kind that the family asks (spec-04, section 3). */
function proves(family: string, resource: string, world: World): boolean {
  if (family === "operational") return resource.startsWith("command:");
  const path = fileOf(resource);
  if (family === "architecture") return path !== undefined;
  if (resource.startsWith("human")) return true;
  // A document only as the starting commit holds it: another may be the word of an agent (KN-12).
  const document = inside(path ?? "") ?? "";
  return DOCUMENT.test(document) && !document.startsWith(`${KNOWLEDGE}/`) && world.since_start.has(document);
}

const familyOf = (id: string) => id.split("/")[0] ?? "";
const linesOfText = (words: string) => words.split("\n").length;
const confirmed = (item: Shelved) => item.verified.some(({ by }) => by === "human:operator");
const TEST_KEPT = "the item of the test command is written by the script alone (KN-27)";

function refusal(one: Operation, world: World): string | null {
  if (itemsOf(one).some((id) => `${KNOWLEDGE}/${id}.md` === TEST_ITEM)) return TEST_KEPT;
  const read = itemsOf(one).find((id) => world.read.includes(`${KNOWLEDGE}/${id}.md`));
  if (read) return "a check of this run reads this item";
  if (one.do === "add") return refusedAdd(one, world) ?? written(one, world);
  if (one.do === "shorten" || one.do === "merge" || one.do === "move") return refusedOrder(one, world);
  return refusedChange(one, world) ?? written(one, world);
}

/** A new text or a new header, once its item may be written: its size, then its evidence. */
function written(one: Extract<Operation, { do: "add" | "correct" | "check" | "remove" }>, world: World) {
  const held = world.held(itemOf(one));
  if (held) return held;
  if (one.do === "remove") return null;
  if (one.do !== "check" && linesOfText(one.text) > MOST.lines) return TOO_LONG;
  return evidence(familyOf(itemOf(one)), one.sources, world);
}
const TOO_LONG = `more than ${MOST.lines} lines: shorten it (KN-13)`;

function refusedAdd(one: Extract<Operation, { do: "add" }>, world: World): string | null {
  const id = itemOf(one);
  if (isOnlyShown(one))
    return one.type === "Reference" ? "a reference is not written yet" : "a rule or a decision is only shown";
  if (!ITEM_ID.test(id)) return "its title gives no name";
  if (world.shelf.some((item) => item.id === id) || world.headless.includes(id))
    return `${id} is there already`;
  return world.shelf.some((item) => flat(item.title) === flat(one.title))
    ? "an item has this title already"
    : null;
}

function refusedChange(one: Extract<Operation, { do: "correct" | "check" | "remove" }>, world: World) {
  const id = one.item;
  const there = world.shelf.find((item) => item.id === id);
  const headless = world.headless.includes(id);
  if (!there && !headless) return `${id} is no item`;
  if (!world.allowed.has(id)) return `${id} was not given to this run, nor named by its design`;
  if (headless && !(one.do === "check" && one.type === "Fact" && one.title && one.description))
    return `${id} has no valid header: a check completes it, with type Fact, title and description`;
  if (there && one.do === "check")
    return (one.type ?? one.title ?? one.description)
      ? "its header is valid: a check changes nothing of it"
      : null;
  if (!there) return null;
  if (there.type === "Rule" || there.type === "Decision")
    return "a rule or a decision is not changed by a run yet: report it";
  if (confirmed(there)) return "the human confirmed it: no agent changes it, report the gap (KN-33)";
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
  if (items.some((item) => item.type === "Rule" || item.type === "Decision"))
    return "a rule or a decision is not changed yet: report it";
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
    if (`${KNOWLEDGE}/${id}.md` === TEST_ITEM) return TEST_KEPT;
    if (world.headless.includes(id))
      return "an item without a valid header links to it, and its text is not changed (KN-04, KN-53)";
    if (world.read.includes(`${KNOWLEDGE}/${id}.md`))
      return "a check of this run reads an item that links to it";
    if (world.shelf.some((item) => item.id === id && item.edited))
      return `${id} links to it, and was changed outside Runizer: check it first (KN-53)`;
    const held = world.held(id);
    if (held) return held;
  }
  return null;
}

function refusedMove(to: string, item: Shelved, world: World): string | null {
  if (!ITEM_ID.test(to)) return `${to}: <family>/<a-name>, in lower case with hyphens`;
  if (world.shelf.some((other) => other.id === to) || world.headless.includes(to))
    return `${to} is there already`;
  return familyOf(to) === familyOf(item.id) ? null : unfit(familyOf(to), [item], world);
}

/** What is taken into another family rests there as if it were written there: its words seen again (KN-12). */
function unfit(family: string, items: readonly Shelved[], world: World): string | null {
  const rests = items
    .flatMap((item) => item.sources)
    .some(({ resource, "x-runizer-quote": quote = "" }) => {
      const file = fileOf(resource);
      if (!proves(family, resource, world)) return false;
      return !file || (!!flat(quote) && flat(world.textOf(file) ?? "").includes(flat(quote)));
    });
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
  if (items.some(confirmed) && !items.every(confirmed))
    return "the human confirmed one and not all: its confirmation would be lost (KN-33)";
  // Each one that comes from another family, by its own evidence: that of the one that stays says nothing of it.
  const wrong = items
    .filter((item) => familyOf(item.id) !== familyOf(one.into))
    .map((item) => unfit(familyOf(one.into), [item], world))
    .find(Boolean);
  if (wrong) return wrong;
  return linesOfText(one.text) > MOST.lines ? TOO_LONG : null;
}

/** What the script refuses, by the name of each operation. The limit of the index counts them all (KN-13). */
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
  const kept = all.filter((one) => !found.has(one.id));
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
    ...operations
      .filter((one) => why.has(one.id) && !isOnlyShown(one))
      .map((one) => `${one.id}: ${why.get(one.id)}`),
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
  const against = statements.F.filter(isAgainst).map((one) => one.on);
  return commandsOfOps(operations)
    .filter(({ id }) => !named.has(id) && !against.includes(id.split("#")[0]))
    .map(
      ({ id }) =>
        `fields.harmless: ${id}: its command is not named: name it, or make a serious finding on ${id.split("#")[0]}`,
    );
}
const commandsOfOps = (all: readonly Operation[]) =>
  commandsOfFacts(
    all.flatMap((one) =>
      "sources" in one ? [{ id: one.id, sources: one.sources }] : [],
    ) as unknown as Parameters<typeof commandsOfFacts>[0],
  );

/** The operations that the reader refuses. A finding on no operation is on them all. */
export function refusedByReader({ "review-knowledge": said, retrospective }: Returned): Map<string, string> {
  const all = retrospective?.fields.operations ?? [];
  return new Map(
    (said?.statements.F.filter(isAgainst) ?? []).flatMap((finding) => {
      const one = all.filter(({ id }) => id === finding.on);
      return (one.length > 0 ? one : all).map(({ id }) => [id, `its reader: ${finding.text}`] as const);
    }),
  );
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

export function learning(work: Run | Wave, results: Returned, by: Learner): Action | null {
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
  if (operations.every(isOnlyShown)) return by.over();
  const said = results["review-knowledge"];
  if (!said) return launch(work, "review-knowledge", work.readings + 1);
  // Corrected once (RN-63), if the limit pays it: otherwise what its reader accepted is still written (CG-75).
  if (work.readings < 2 && paysTwo(work) && said.statements.F.some(isAgainst)) return write(by.rework);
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
  // The checks that read a file of knowledge are run again (RN-64).
  const again = by.checks
    .filter((one) => one.command.includes(KNOWLEDGE))
    .map((one) => ({ ...one, id: `${one.id} again` }));
  const next = again.find((one) => !work.checks[one.id]);
  if (next) return seenByCommand(work, next, new Set(again.map((one) => one.id)), answers);
  return again.some((one) => work.checks[one.id] === "no") ? { do: "learn", undo: true } : by.over();
}
