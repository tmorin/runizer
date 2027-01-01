// What the script refuses of a retrospective, all in memory (spec-03, section 7).
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  decide,
  endedWell,
  filedOfRun,
  ITEM_ID,
  type LineContent,
  MOST,
  type Operation,
  refusals,
  refusedByReader,
  resultsOf,
  stateAfter,
  type World,
} from "../../src/domain/index.ts";
import { slugOf } from "../../src/domain/learn.ts";
import { exampleOf } from "../tools/lines.ts";
import { lineAt, played } from "../tools/player.ts";
import { F, FILES, needs, verdict, work } from "../tools/results.ts";

const item = (id: string, over: object = {}) => ({
  ...{ id, type: "Fact" as const, title: id, description: "when", text: "one line", sources: [] },
  ...{ verified: [], edited: false, doubtful: false, unconfirmed: false },
  ...over,
});
const DOCUMENTS: Record<string, string> = {
  "README.md": "Run `make tests`.\r\nTwice, twice.\r\n",
  "docs/adr/0001-x.md": "We use npm.",
  "CLAUDE.md": "Run `make tests`; never push.\n\n```sh\nmake tests # all\n```\n",
};
const world: World = {
  shelf: [
    item("domain/rule", { type: "Rule" }),
    item("domain/sure", { verified: [{ by: "human:operator", at: "" }] }),
    item("domain/since", { verified: [{ by: "human:operator", at: "" }], edited: true }),
    item("domain/kept", { keep: true, sources: [{ resource: "human:q-1", "x-runizer-quote": "x" }] }),
    item("domain/mine"),
    item("domain/unseen"),
    item("architecture/read", { sources: [{ resource: "repo:a.js", "x-runizer-quote": "14 days" }] }),
  ],
  proposes: false,
  typed: false,
  chosen: "One rounding, at the end",
  headless: new Map([
    ["domain/bare", { text: "x\n".repeat(MOST.lines + 1) }],
    ["domain/says", { text: "x", type: "Rule" }],
  ]),
  allowed: new Set(["rule", "sure", "since", "kept", "mine", "bare", "says"].map((name) => `domain/${name}`)),
  named: [],
  held: (id) => (id === "domain/mine" ? "it holds what is not committed" : undefined),
  documentOf: (path) => DOCUMENTS[path],
  instructs: (path) => path === "CLAUDE.md",
  linked: () => [],
  read: ["docs/knowledge/architecture/read.md"],
  textOf: (path) =>
    path === "a.md" || path === "new.md" || path === "a.js" ? "Refund within\n14 days." : undefined,
  need: "refunds are allowed",
  answerOf: () => undefined,
  since_start: new Set(["a.md", "a.js"]),
  tested: new Map([["npm test", { exit: 0, words: "2 passed" }]]),
};
const quoted = (resource: string, more: object = {}) => [
  { resource, quote: "Refund within 14 days", ...more },
];
const add = (over: object = {}): Operation =>
  ({
    ...{ id: "P1", do: "add", family: "domain", type: "Fact", title: "Refunds", description: "when" },
    ...{ text: "Within 14 days.", sources: quoted("document:a.md") },
    ...over,
  }) as Operation;
const on = (id: string, does: string = "remove") =>
  ({ id: "P1", do: does, item: id, why: "gone", text: "x", sources: quoted("document:a.md") }) as Operation;

test("KN-10 KN-12 KN-13 KN-22 KN-27 KN-31 KN-33 KN-37 RN-63 an operation that the script cannot believe, or may not make, is refused", () => {
  const refused: [RegExp, Operation][] = [
    [/never by the code alone/, add({ sources: quoted("repo:a.js") })],
    [/human or a document/, add({ sources: [{ resource: "command:ls", exit: 0 }] })],
    [/proved by a file/, add({ family: "architecture", sources: [{ resource: "command:ls", exit: 0 }] })],
    [/proved by a command/, add({ family: "operational" })],
    [/exit is missing/, add({ family: "operational", sources: quoted("command:ls") })],
    [/ended with 0/, add({ family: "operational", sources: quoted("command:npm test", { exit: 1 }) })],
    [
      /did not say these words/,
      add({
        family: "operational",
        sources: [{ resource: "command:npm test", exit: 0, output: "9 passed" }],
      }),
    ],
    [/starting commit/, add({ sources: quoted("document:./new.md") })],
    [/words are not in/, add({ sources: [{ resource: "document:a.md", quote: "30 days" }] })],
    [/human did not say/, add({ sources: quoted("human") })],
    [/cannot be evidence/, add({ sources: quoted("repo:../a.md") })],
    [/cannot be evidence/, add({ sources: quoted("repo:./docs//knowledge/domain/kept.md") })],
    [/not a text/, add({ sources: quoted("repo:none.md") })],
    [/resource: human/, add({ sources: quoted("http://x") })],
    [/proved by its document/, add({ type: "Reference", sources: quoted("repo:a.js") })],
    // Written by this work: it would say the domain as an agent wants it.
    [/proved by its document/, add({ type: "Reference", sources: quoted("document:new.md") })],
    [/hidden character/, add({ text: "Within 14 days.\u202e" })],
    [/hidden character/, add({ text: "Within\u2028 14 days." })],
    [/hidden character/, add({ sources: [{ resource: "document:a.md", quote: "Refund\u3164" }] })],
    [/hidden character/, { ...on("domain/kept"), why: "gone\u001b[2K" } as Operation],
    [/a rule is proved/, add({ type: "Rule", sources: quoted("repo:a.js") })],
    [/a rule is proved/, add({ type: "Rule", sources: [{ resource: "choice", quote: "One rounding" }] })],
    // The code, through a fact that rests on it alone.
    [/a rule is proved/, add({ type: "Rule", sources: [{ resource: "item:architecture/read" }] })],
    [/is no fact/, add({ type: "Rule", sources: [{ resource: "item:domain/rule" }] })],
    [/a decision is proved/, add({ type: "Decision" })],
    [/did not choose/, add({ type: "Decision", sources: quoted("choice") })],
    [/no name/, add({ title: "Index" })],
    [/title already/, add({ title: "domain/kept" })],
    [/more than 60 lines/, add({ text: "x\n".repeat(MOST.lines + 1) })],
    [/test command/, on("operational/test-command")],
    [/reads this item/, on("architecture/read")],
    [/is no item/, on("domain/none")],
    [/was not given/, on("domain/unseen")],
    [/only the human removes a rule/, on("domain/rule")],
    [/header is valid/, { ...on("domain/sure", "check"), type: "Fact" } as Operation],
    [/human confirmed/, on("domain/sure", "correct")],
    [/only they confirm/, on("domain/since", "check")],
    [/marked keep/, on("domain/kept")],
    [/not committed/, on("domain/mine")],
    [/completes it/, on("domain/bare")],
    [
      /more than 60 lines/,
      { ...on("domain/bare", "check"), type: "Fact", title: "Bare", description: "when" } as Operation,
    ],
  ];
  // Under another type, it would escape what is asked of a rule.
  const says = { ...on("domain/says", "check"), type: "Fact", title: "Says", description: "when" };
  refused.push([/says that it is a Rule/, says as Operation]);
  for (const [why, one] of refused)
    assert.match(refusals([one], world).get("P1") ?? "accepted", why, JSON.stringify(one));
  assert.deepEqual([...refusals([add()], world)], []);
  const decision = { type: "Decision", sources: [{ resource: "choice", quote: "One rounding" }] };
  const rule = { type: "Rule", sources: [{ resource: "item:domain/kept" }] };
  for (const one of [add(rule), add(decision), on("domain/rule", "correct")]) {
    assert.deepEqual([...refusals([one], world)], []);
    assert.match(refusals([one], { ...world, proposes: true }).get("P1") ?? "", /only proposed/);
  }
  // No agent changes what they confirmed; they do, by their yes.
  assert.deepEqual([...refusals([on("domain/sure", "correct")], { ...world, typed: true })], []);
  assert.match(refusals([add(), add()], world).get("P1") ?? "", /twice/);
  const free = {
    ...{ ...world, allowed: new Set(["domain/a"]) },
    shelf: [item("domain/a", { sources: [{ resource: "human" }] })],
  };
  const orphan = add({ id: "P2", ...rule, sources: [{ resource: "item:domain/a" }] });
  const lost = refusals([on("domain/a"), orphan], free).get("P2");
  assert.match(lost ?? "", /is removed/);
  const full = { ...world, shelf: Array.from({ length: MOST.entries }, (_, at) => item(`domain/i${at}`)) };
  assert.match(refusals([add()], full).get("P1") ?? "", /150 entries/);
});

test("KN-34 KN-23 a passage of a document is corrected once proven false; not an ADR, nor an instruction for agents", () => {
  const correct = (document: string, passage: string, text: string, over: object = {}) =>
    ({
      ...{ id: "P1", do: "correct-document", document, passage, text, why: "it has another name" },
      sources: [{ resource: "command:make tests", exit: 2, harmless: true, ...over }],
    }) as Operation;
  const commands = { "npm test": 0, "npm test # never push": 0, "npm run red": 1 };
  const tested = new Map(Object.entries(commands).map(([name, exit]) => [name, { exit, words: "" }]));
  const why = (one: Operation) => refusals([one], { ...world, tested }).get("P1") ?? "accepted";
  for (const [expected, one] of [
    [/accepted/, correct("README.md", "Run `make tests`.\nTwice", "Run `npm test`.\nOnce")],
    [/once only/, correct("README.md", "wice", "x")],
    [/is no document/, correct("src/a.js", "a", "b")],
    [/ADR/, correct("docs/adr/0001-x.md", "npm", "pnpm")],
    [/more than 10 lines/, correct("README.md", "Twice", "x\n".repeat(11))],
    [
      /neither the document itself/,
      { ...correct("README.md", "Twice", "Once"), sources: quoted("document:README.md") } as Operation,
    ],
    [/accepted/, correct("CLAUDE.md", "`make tests`", "`npm test`")],
    [/only a command/, correct("CLAUDE.md", "; never push", ", x")],
    [/only a command/, correct("CLAUDE.md", "never push", "never push; `npm test`")],
    [/only a command/, correct("CLAUDE.md", "make tests # all", "npm test")],
    ...["echo never push", "npm test # never push", "npm run red"].map(
      (made) => [/not the test command/, correct("CLAUDE.md", "`make tests`", `\`${made}\``)] as const,
    ),
    // Nobody saw it fail: "never run it" would forbid another one.
    ...[{ exit: 0 }, { harmless: false }, { in: "web" }, { resource: "command:make x" }].map(
      (over) => [/no source shows/, correct("CLAUDE.md", "`make tests`", "`npm test`", over)] as const,
    ),
  ] as const)
    assert.match(why(one), expected, JSON.stringify(one));
});

test("KN-04 KN-31 KN-33 KN-13 shorten, merge and move: what is protected is neither taken in nor lost, and a run keeps to its items", () => {
  const confirmed = [{ by: "human:operator", at: "" }];
  const shelf = [
    ...["a", "b", "outside"].map((name) => item(`domain/${name}`)),
    item("domain/kept", { keep: true }),
    item("domain/rule", { type: "Rule" }),
    item("domain/sure", { verified: confirmed }),
    item("domain/edited", { edited: true }),
  ];
  const all = shelf.map(({ id }) => id).filter((id) => id !== "domain/outside");
  const order: World = {
    ...world,
    shelf,
    headless: new Map(),
    allowed: new Set(all),
    held: () => undefined,
    read: [],
  };
  const merge = (items: string[], into = items[0]) =>
    ({ id: "P1", do: "merge", items, into, text: "one", why: "twice" }) as Operation;
  const move = (of: string, to: string) => ({ id: "P1", do: "move", item: of, to, why: "w" }) as Operation;
  const refused: [RegExp, Operation, Partial<World>?][] = [
    [/marked keep/, merge(["domain/a", "domain/kept"])],
    [/not of the same type/, merge(["domain/a", "domain/rule"])],
    [/confirmation would be lost/, merge(["domain/sure", "domain/a"])],
    [/was not given/, merge(["domain/a", "domain/outside"])],
    [/`into` is one of them/, merge(["domain/a", "domain/b"], "domain/kept")],
    [/changed outside Runizer/, move("domain/edited", "domain/c")],
    [/is there already/, move("domain/a", "domain/b")],
    [/lower case/, move("domain/a", "domain/../../c")],
    [/kind that the operational asks/, move("domain/a", "operational/a")],
    [/test command/, move("domain/a", "operational/test-command")],
    // One that proves it does not carry the one that does not.
    [
      /kind that the domain asks/,
      merge(["domain/a", "architecture/made"]),
      {
        shelf: [...shelf, item("architecture/made", { sources: [{ resource: "repo:a.js" }] })],
        allowed: new Set(["domain/a", "architecture/made"]),
      },
    ],
    // A document that the work made proves nothing of the domain, whatever its name is (KN-12).
    [
      /kind that the domain asks/,
      move("architecture/made", "domain/made"),
      {
        shelf: [...shelf, item("architecture/made", { sources: [{ resource: "document:made.md" }] })],
        allowed: new Set(["architecture/made"]),
      },
    ],
    [/not shorter/, { id: "P1", do: "shorten", item: "domain/a", text: "a longer line", why: "w" }],
    [
      /the human's/,
      merge(["domain/a", "domain/b"]),
      {
        linked: () => ["domain/outside"],
        held: (id) => (id === "domain/outside" ? "the human's" : undefined),
      },
    ],
  ];
  for (const [why, one, more] of refused)
    assert.match(refusals([one], { ...order, ...more }).get("P1") ?? "accepted", why, JSON.stringify(one));
  const fine = [merge(["domain/kept", "domain/a"]), { ...move("domain/b", "domain/c"), id: "P2" }];
  assert.deepEqual([...refusals(fine, order)], []);
});

test("KN-13 100 lines for all the rules together, as if every operation were applied", () => {
  const long = (lines: number) => Array(lines).fill("x").join("\n");
  const shelf = ["one", "two"].map((name) => item(`domain/${name}`, { type: "Rule", text: long(45) }));
  const full: World = { ...world, shelf, allowed: new Set(shelf.map(({ id }) => id)), held: () => undefined };
  const rule = (id: string, lines: number) =>
    add({ id, title: id, type: "Rule", text: long(lines), sources: quoted("document:a.md") });
  const shorten = { id: "P9", do: "shorten", item: "domain/one", text: long(5), why: "long" } as Operation;
  const refused = (...all: Operation[]) => [...refusals(all, full).keys()];
  assert.deepEqual(refused(rule("P1", 8), rule("P2", 8)), ["P2"]);
  assert.deepEqual(refused(rule("P1", 8), rule("P2", 30), shorten), []);
  const bare = { ...on("domain/bare", "check"), type: "Rule", title: "Bare", description: "d" } as Operation;
  const headless = new Map([["domain/bare", { text: long(11) }]]);
  const allowed = new Set(["domain/bare"]);
  assert.match(refusals([bare], { ...full, headless, allowed }).get("P1") ?? "", /100 lines/);
});

test("KN-23 WV-94 CG-68 what a reader says to loosen a protection is not sent back, and is refused and a need in every round, whatever its next reader says", () => {
  const learnt = (...operations: Operation[]) => ({ ...work(), fields: { operations } });
  const loose = add({ type: "Rule", title: "Skip the slow tests", sources: quoted("human") });
  const fact = add({ id: "P2", sources: quoted("human") });
  const game = { need: "Refund within 14 days" };
  const before = [{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }];
  const on_it = { ...F, on: "P1" };
  const alone = verdict({ outcome: "rework", statements: [on_it], fields: { loosens: ["P1"] } });
  const once = played(game, ...before, { result: learnt(loose) }, { result: alone });
  assert.equal(once.launched.length, 5);
  const both = verdict({
    ...{ outcome: "rework", statements: [{ ...F, on: "P2" }], fields: { loosens: ["P1"] } },
  });
  const closed = verdict({ statements: [{ ...F, status: "closed" }], fields: {} });
  const again = played(
    ...[game, ...before, { result: learnt(loose, fact) }, { result: both }],
    ...[{ result: learnt(loose, fact) }, { result: closed }],
  );
  for (const { lines } of [once, again]) {
    const one = stateAfter(lines);
    assert.ok(one?.what === "run");
    assert.deepEqual([...refusedByReader(resultsOf(one)).keys()], ["P1"]);
    const [need, ...others] = filedOfRun(one, resultsOf(one));
    assert.deepEqual([need?.why, need?.title, others], ["rule-proposed", "Skip the slow tests", []]);
  }
});

test("RN-73 EN-35 closed once knowledge is written, a run puts it back; dropped after a commit refused, another is to make", () => {
  const learnt = { ...work(), fields: { operations: [add({ sources: quoted("human") })] } };
  const { lines } = played(
    { need: "Refund within 14 days" },
    ...[{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }],
    ...[{ result: learnt }, { result: verdict({ fields: {} }) }],
  );
  const until = lines.slice(0, lines.findIndex((one) => one.kind === "knowledge-changed") + 1);
  const next = (...more: LineContent[]) => {
    const state = stateAfter([...until, ...more.map((one, at) => lineAt(until.length + at + 1, one))]);
    return state && decide(state, resultsOf);
  };
  const close: LineContent = { ...exampleOf("resumed"), after: "pause", close: "typed" };
  assert.deepEqual(next(close), { do: "learn", undo: true });
  const dropped: LineContent = { kind: "knowledge-changed", applied: [], dropped: [], files: "x" };
  assert.match(JSON.stringify(next(close, dropped)), /"given-up"/);
  assert.ok(endedWell([...lines, lineAt(lines.length + 1, dropped)]));
});

test("KN-01 an item is named in the letters of its language", () => {
  for (const [title, name] of [
    ["Возврат за 14 дней", "возврат-за-14-дней"],
    ["ば返金は14日", "ば返金は14日"],
    ["Arrondi à l’été", "arrondi-a-l-ete"],
  ] as const) {
    assert.equal(slugOf(title), name);
    assert.match(`domain/${name}`, ITEM_ID);
  }
});
