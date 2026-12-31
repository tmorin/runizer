// Who receives which item, and what the script computes of them (spec-04), all in memory.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  type Activity,
  type Item,
  isDecision,
  isDocument,
  linesOfDocuments,
  selected,
  shelve,
} from "../../src/domain/index.ts";

const item = (id: string, over: Partial<Item> = {}): Item => ({
  ...{ id, type: "Fact", title: id, description: "when", text: "one line", sources: [], verified: [] },
  edited: false,
  ...over,
});
const proofs = {
  textOf: (path: string) => (path === "a.md" ? "Refund within\n14 days." : undefined),
  hashOf: (text: string) => `${text.length}`,
  old_before: "2026-07-01T00:00:00.000Z",
};
const file = (quote?: string, hash?: string) => [
  { resource: "repo:a.md", "x-runizer-quote": quote, "x-runizer-hash": hash },
];
const OLD = "2026-01-01T00:00:00.000Z";

test("KN-50 the documents that no reference names are listed with their titles, by folder beyond 50 lines", () => {
  const all = ["README.md", "docs/a.md", "docs/adr/0001-x.md", "requirements.txt", "src/a.md"];
  const documents = all.filter(isDocument);
  assert.deepEqual(documents, all.slice(0, 3));
  const reference = item("domain/r", { type: "Reference", sources: [{ resource: "document:docs/a.md" }] });
  const lines = linesOfDocuments(documents, shelve([reference], proofs), (path) => `[x](y)\u202e of ${path}`);
  assert.deepEqual(lines, [
    "README.md: (x)(y) of README.md",
    "docs/adr/0001-x.md: (x)(y) of docs/adr/0001-x.md",
  ]);
  const many = (folder: (at: number) => string) =>
    linesOfDocuments(
      Array.from({ length: 60 }, (_, at) => `docs/${folder(at)}a${at}.md`),
      [],
      () => "",
    );
  assert.deepEqual(
    many((at) => (at < 9 ? "api/" : "")),
    ["docs/api/: 9 documents", "docs/: 51 documents"],
  );
  const folders = many((at) => `${at}/`);
  assert.deepEqual([folders.length, folders.at(-1)], [50, "and 11 more folders"]);
});

test("S-66 an ADR is known by the usual names of its file or of its folder", () => {
  const names = [
    "docs/adr/x.md",
    "docs/architectural-decisions/x.md",
    "docs/decision_log.md",
    "doc/ADR-use-x.md",
  ];
  for (const path of [...names, "docs/arch/0001-use-x.md", "docs/0002_adr.md"])
    assert.ok(isDecision(path), path);
  for (const path of ["docs/quadrant.md", "docs/2-start.md", "README.md"]) assert.ok(!isDecision(path), path);
});

test("KN-40 each step and phase receives its families, a validator those of what it judges", () => {
  const shelf = shelve(
    ["domain/d", "architecture/a", "operational/o"].map((id) => item(id)),
    proofs,
  );
  const families = (activity: Activity, stuck?: "design") =>
    selected(shelf, { activity, stuck, named: [], rules_then: new Map(), times: new Map() })
      .items.map((one) => one.id[0])
      .sort()
      .join("");
  for (const [activities, expected] of [
    [["findings", "objective", "needs"], "d"],
    [["cause", "solution", "design"], "a"],
    [["planning", "task", "read-task", "test-command", "diagnosis"], "o"],
    [["roadmap", "review-roadmap", "review-request", "light-work"], "ao"],
    [["verification", "observation", "review-observation"], "do"],
    [["review-analysis"], "ad"],
    [["review-plan"], "ado"],
  ] as const)
    for (const activity of activities) assert.equal(families(activity), expected, activity);
  assert.equal(families("diagnosis", "design"), "a");
});

test("KN-24 KN-40 KN-41 200 lines at most: those named, then not doubtful, the most given, by name; the rules as at the start", () => {
  const long = { text: Array(90).fill("x").join("\n") };
  const shelf = shelve(
    [
      item("operational/a", { ...long, edited: true }),
      item("operational/big", { text: Array(201).fill("x").join("\n") }),
      item("operational/b", long),
      item("operational/c", long),
      item("operational/d", long),
      item("domain/named", { text: "x" }),
      item("domain/rule", { type: "Rule", text: "corrected since" }),
      item("domain/written-since", { type: "Rule" }),
    ],
    proofs,
  );
  const times = new Map([
    ["operational/big", 3],
    ["operational/c", 2],
  ]);
  const rules_then = new Map([["domain/rule", { title: "Rule", text: "as at the start", sources: [] }]]);
  const { rules, items } = selected(shelf, { activity: "task", named: ["domain/named"], rules_then, times });
  assert.deepEqual(
    items.map((one) => one.id),
    ["domain/named", "operational/c", "operational/b"],
  );
  assert.deepEqual(
    rules.map((one) => [one.id, one.text]),
    [["domain/rule", "as at the start"]],
  );
});

test("KN-42 KN-53 S-56 each reason to be doubtful", () => {
  const human = [{ resource: "human:q-1", "x-runizer-quote": "30 days" }];
  const cases: readonly [string, Partial<Item>, boolean][] = [
    ["quote found, whatever its lines", { sources: file("within 14 days") }, false],
    ["quote gone", { sources: file("within 30 days") }, true],
    ["hash differs", { sources: file(undefined, "1") }, true],
    ["a reference whose target stays", { type: "Reference", sources: file("gone words") }, false],
    ["target gone", { type: "Reference", sources: [{ resource: "document:b.md" }] }, true],
    ["item removed", { sources: [{ resource: "item:domain/gone" }] }, true],
    ["item doubtful", { sources: [{ resource: "item:domain/edited" }] }, true],
    ["text changed outside", { edited: true }, true],
    [
      "a command checked long ago",
      { sources: [{ resource: "command:x" }], verified: [{ by: "process:1", at: OLD }] },
      true,
    ],
    [
      "words that only an agent checked",
      { sources: human, verified: [{ by: "process:1", at: proofs.old_before }], generated_at: OLD },
      true,
    ],
    [
      "words that the human confirmed",
      { sources: human, verified: [{ by: "human:operator", at: proofs.old_before }], generated_at: OLD },
      false,
    ],
    ["age without any date", { sources: human }, false],
  ];
  const all = [
    item("domain/edited", { edited: true }),
    ...cases.map(([, over], n) => item(`domain/c-${n}`, over)),
  ];
  const shelf = shelve(all, proofs);
  for (const [n, [what, , expected]] of cases.entries()) assert.equal(shelf[n + 1]?.doubtful, expected, what);
});
