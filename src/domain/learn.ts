// The retrospective of a run alone (spec-03, section 7): the operations on knowledge that an agent asks for, what the
// script refuses of them, and what comes next. An agent writes no file: the script does (KN-10, RN-61).

import { z } from "zod";
import { commandsOfFacts, judgedHarmless, seenByCommand } from "./commands.ts";
import { AUTHOR, anyHarmless, type Form, isAgainst, REVIEW } from "./form.ts";
import { FAMILIES, ITEM_TYPES, KNOWLEDGE, type Shelved } from "./knowledge.ts";
import { type LineContent, TEST_ITEM } from "./line.ts";
import { afterLaunch, launch, write } from "./loop.ts";
import { paysTwo } from "./question.ts";
import type { Action } from "./run/decide.ts";
import type { Returned } from "./run/judge.ts";
import type { Run } from "./run/state.ts";
import { commandsOfRun } from "./run/tasks.ts";
import { path as inProject, type Statements, source, text, texts } from "./statements.ts";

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
  title
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
export const itemOf = (one: Operation): string =>
  one.do === "add" ? `${one.family}/${slugOf(one.title)}` : one.item;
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
  const said = all.some(({ resource }) => {
    if (family === "operational") return resource.startsWith("command:");
    const path = fileOf(resource);
    if (family === "architecture") return path !== undefined;
    const document = inside(path ?? "") ?? "";
    return resource.startsWith("human") || (DOCUMENT.test(document) && world.since_start.has(document));
  });
  return said
    ? null
    : {
        domain:
          "the domain is proved by the words of the human or a document that the starting commit holds as it is now, never by the code alone (say what the code does, its intention unknown, in the architecture)",
        architecture: "the architecture is proved by a file, its passage quoted",
        operational: "the operation is proved by a command, its exit code and its words",
      }[family as (typeof FAMILIES)[number]];
}

function refusal(one: Operation, world: World): string | null {
  const id = itemOf(one);
  if (`${KNOWLEDGE}/${id}.md` === TEST_ITEM)
    return "the item of the test command is written by the script alone (KN-27)";
  if (world.read.includes(`${KNOWLEDGE}/${id}.md`)) return "a check of this run reads this item";
  const there = world.shelf.find((item) => item.id === id);
  if (one.do === "add") {
    if (isOnlyShown(one))
      return one.type === "Reference"
        ? "a reference is not written yet"
        : "a rule or a decision is only shown";
    if (!/\/(?!(index|log)$)[a-z0-9]/.test(id)) return "its title gives no name";
    if (there || world.headless.includes(id)) return `${id} is there already`;
    if (world.shelf.some((item) => flat(item.title) === flat(one.title)))
      return "an item has this title already";
  } else {
    const headless = world.headless.includes(id);
    if (!there && !headless) return `${id} is no item`;
    if (!world.allowed.has(id)) return `${id} was not given to this run, nor named by its design`;
    if (headless && !(one.do === "check" && one.type === "Fact" && one.title && one.description))
      return `${id} has no valid header: a check completes it, with type Fact, title and description`;
    if (there && one.do === "check" && (one.type ?? one.title ?? one.description))
      return "its header is valid: a check changes nothing of it";
    if (there && one.do !== "check") {
      if (there.type === "Rule" || there.type === "Decision")
        return "a rule or a decision is not changed by a run yet: report it";
      if (there.verified.some(({ by }) => by === "human:operator"))
        return "the human confirmed it: no agent changes it, report the gap (KN-33)";
      if (one.do === "remove" && there.keep) return "marked keep: only the human removes it";
    }
  }
  const held = world.held(id);
  if (held) return held;
  if (one.do === "remove") return null;
  if ((one.do === "add" || one.do === "correct") && one.text.split("\n").length > MOST.lines)
    return `more than ${MOST.lines} lines: shorten it (KN-13)`;
  return evidence(id.split("/")[0] ?? "", one.sources, world);
}

/** What the script refuses, by the name of each operation. The limit of the index counts them all (KN-13). */
export function refusals(all: readonly Operation[], world: World): Map<string, string> {
  const found = new Map<string, string>();
  const met = new Set<string>();
  const names = new Set<string>();
  for (const one of all) {
    const twice = names.has(one.id)
      ? "this name is given twice"
      : met.has(itemOf(one))
        ? "another operation names this item"
        : null;
    const why = twice ?? refusal(one, world);
    names.add(one.id);
    met.add(itemOf(one));
    if (why) found.set(one.id, why);
  }
  const kept = all.filter((one) => !found.has(one.id));
  let entries =
    world.shelf.length +
    kept.filter((one) => one.do === "add").length -
    kept.filter((one) => one.do === "remove").length;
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
  const answered = [...operations.map(itemOf), ...still_true, ...reported.map((one) => one.item)];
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
      one.do === "remove" ? [] : [{ id: one.id, sources: one.sources }],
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

export function learning(run: Run, results: Returned): Action {
  if (run.launch) {
    const next = afterLaunch(run, run.launch);
    if (next.do === "write" && next.line.kind === "state" && next.line.to === "given-up")
      return write(closes(DROPPED, next.line.subject));
    // Said only, never waited for (spec-03, section 1).
    return next.do === "pause" && ["right-missing", "agent-silent"].includes(next.reason)
      ? write(closes(DROPPED, next.text))
      : next;
  }
  const { retrospective } = results;
  if (!retrospective) return launch(run, "retrospective", run.readings + 1);
  const { operations } = retrospective.fields;
  if (operations.every(isOnlyShown)) return write(closes("learnt"));
  const said = results["review-knowledge"];
  if (!said) return launch(run, "review-knowledge", run.readings + 1);
  // Corrected once (RN-63), if the limit pays it: otherwise what its reader accepted is still written (CG-75).
  if (run.readings < 2 && paysTwo(run) && said.statements.F.some(isAgainst))
    return write({
      kind: "state",
      of: "run",
      from: "running",
      to: "running",
      phase: "retrospective",
      why: "rework",
    });
  const harmless = judgedHarmless(said);
  const refused = refusedByReader(results);
  const tested = run.created.settings.test.map((one) => one.run);
  const command = commandsOfOps(operations.filter((one) => !refused.has(one.id))).find(
    (one) => harmless.has(one.id) && !tested.includes(one.command) && !run.checks[one.id],
  );
  const answers = { met: "yes", unmet: "no", cannot: "no" } as const;
  if (command && !run.learnt) return seenByCommand(run, command, harmless, answers);
  if (!run.learnt) return { do: "learn", undo: false };
  if (run.learnt.applied.length === 0) return write(closes("learnt"));
  // The checks that read a file of knowledge are run again (RN-64).
  const again = commandsOfRun(results)
    .filter((one) => one.command.includes(KNOWLEDGE))
    .map((one) => ({ ...one, id: `${one.id} again` }));
  const next = again.find((one) => !run.checks[one.id]);
  if (next) return seenByCommand(run, next, new Set(again.map((one) => one.id)), answers);
  return again.some((one) => run.checks[one.id] === "no")
    ? { do: "learn", undo: true }
    : write(closes("learnt"));
}
