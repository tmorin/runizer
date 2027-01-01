import assert from "node:assert/strict";
import { chmodSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  correctable,
  givenTo,
  makeIndex,
  pointedAtHead,
  pointToIndex,
  shelfOf,
  unreadable,
} from "../../src/engine/knowledge.ts";
import { namesThere, removedByHand, takePoint } from "../../src/workspace/index.ts";
import { hook, page } from "../tools/ends.ts";
import { Project, RUN as RUN_TESTS, SETTINGS } from "../tools/project.ts";
import {
  ALL_WELL,
  E,
  F,
  FILES,
  K,
  NEED,
  needs,
  PLAN_OF_RUN,
  planned,
  STEPS_OF_WAVE,
  task,
  verdict,
  work,
} from "../tools/results.ts";
import { END, inFull, ONLY, observed, PASS, ROADMAP, roadmap, run, SHORT, steps } from "../tools/wave.ts";

const ITEM = "---\ntype: Fact\ntitle: The total is in one file\ndescription: Read before changing it.\n---\n";

test("KN-20 KN-02 KN-38 KN-40 KN-44 an item and a rule are given; what an agent writes there is in no commit, and the index is", (t) => {
  const project = new Project(t);
  // Their words, and old: nobody asks, and the page says how to confirm them.
  const old = 'generated: {at: "2020-01-01"}\nsources: [{resource: human}]\n---\n';
  project.write("docs/knowledge/domain/total.md", `${ITEM.replace(/---\n$/, old)}Said by the human.\n`);
  const rule = ITEM.replace("Fact", "Rule");
  project.write("docs/knowledge/domain/cents.md", `${rule}Count in cents.\n`);
  // No line is asked of a file that would lose its accents, and it is said.
  writeFileSync(join(project.top, "AGENTS.md"), Buffer.from("Sois tr\u00e8s bref.\n", "latin1"));
  project.write(".runizer/settings.yaml", `${SETTINGS}index_line: true\n`);
  // Of an older version: it counts for nothing, and stops nothing.
  project.write(".runizer/waves/20260101-old/journal.jsonl", '{"n":1,"kind":"created","form":1}\n');
  project.commit();
  const files = {
    ...FILES,
    "docs/knowledge/domain/added.md": `${ITEM}x\n`,
    "docs/knowledge/domain/total.md": "x",
    // Named by nobody: put back in the same launch, each with its copies.
    "src/unnamed.js": "x",
  };
  const unnamed = ["src/unnamed.js"];
  project.agentsAnswer({ result: needs() }, { result: work(), files, unnamed }, { result: verdict() });
  const run = project.runizer("start", "--run", "Two decimals");
  assert.match(run.stdout, /knowledge, which only the script writes, put back/);
  assert.match(
    project.launches()[0]?.brief ?? "",
    /Rules in force:[\s\S]*> Count in cents\.[\s\S]*Index:[\s\S]*> Said by the human\./,
  );
  assert.equal(project.has("docs/knowledge/domain/added.md"), false);
  assert.equal(project.has("src/unnamed.js"), false);
  assert.match(project.read("docs/knowledge/domain/total.md"), /Said by the human/);
  const committed = project.git("log", "-1", "--name-only", "--format=").split("\n");
  assert.deepEqual(
    committed.filter((one) => one.startsWith("docs/")),
    ["docs/knowledge/index.md"],
  );
  assert.match(project.read("docs/knowledge/index.md"), /\(domain\/total\.md\): .*doubtful, not confirmed/);
  assert.match(page(project, "result"), /what still holds: `runizer confirm domain\/total`/);
  assert.match(page(project, "result"), /AGENTS\.md is not in UTF-8, too large, or closed to Runizer/);
  assert.equal(project.status(), "");
  const launched = project.journal().find((one) => one.kind === "launch-started");
  assert.deepEqual(launched?.["knowledge"], ["domain/cents", "domain/total"]);
});

test("KN-02 an index that Runizer did not make is left as it is, in no commit", async (t) => {
  const project = new Project(t);
  project.write("docs/knowledge/domain/total.md", `${ITEM}Said by the human.\n`);
  project.write("docs/knowledge/index.md", "# Written by hand\n");
  project.commit();
  assert.deepEqual((await makeIndex(project.top)).paths, []);
  assert.equal(project.read("docs/knowledge/index.md"), "# Written by hand\n");
});

test("KN-53 KN-54 KN-25 KN-01 a text changed since it was confirmed is doubtful, whatever its name; one removed is known", async (t) => {
  const project = new Project(t);
  const id = "domain/d\u00e9lai-de-retour";
  const path = `docs/knowledge/${id}.md`;
  const put = (days: number, verified: string, message: string) => {
    project.write(path, `${ITEM.replace(/---\n$/, `verified: [${verified}]\n---\n`)}${days} days.\n`);
    project.git("add", "-A");
    if (message) project.git("commit", "-qm", message);
  };
  const edited = async () => (await shelfOf(project.top)).shelf.map((one) => [one.id, one.edited]);
  // Git shows no change of these files: they are looked at all the same.
  project.write(".gitattributes", "docs/** -diff\n");
  put(14, "process:w-L1", "feat: x\n\nRunizer: w run");
  put(20, "process:w-L1", "docs: by hand");
  assert.deepEqual(await edited(), [[id, true]]);
  const theirs = "process:w-L1, {by: human:operator, at: '2026-12-01'}";
  // Typed, and in no commit yet; then in one.
  put(30, theirs, "");
  assert.deepEqual(await edited(), [[id, false]]);
  put(30, theirs, "docs: confirm");
  assert.deepEqual(await edited(), [[id, false]]);
  put(90, theirs, "docs: by somebody");
  assert.deepEqual(await edited(), [[id, true]]);
  // Back to what Runizer wrote, which is not what they confirmed.
  put(14, theirs, "docs: by somebody");
  assert.deepEqual(await edited(), [[id, true]]);
  put(14, `${theirs}, {by: human:operator, at: '2026-12-02'}`, "");
  assert.deepEqual(await edited(), [[id, false]]);
  project.git("rm", "-qf", path);
  project.git("commit", "-qm", "docs: no more");
  const removed = await removedByHand(project.top, "docs/knowledge");
  assert.deepEqual(
    removed.map((one) => [one.path, /14 days/.test(one.text)]),
    [[path, true]],
  );
});

test("KN-24 a rule written since the start is not even in the index, where an agent would follow it", async (t) => {
  const project = new Project(t);
  const rule = (name: string) =>
    project.write(`docs/knowledge/domain/${name}.md`, `${ITEM.replace("Fact", "Rule")}Said.\n`);
  rule("old");
  project.commit();
  const start = await takePoint(project.top);
  rule("new");
  project.commit();
  const { text = "" } = await givenTo(project.top, { activity: "task", named: [], start }, []);
  assert.match(text, /domain\/old\.md/);
  assert.doesNotMatch(text, /domain\/new/);
});

test("KN-55 EN-35 the line of the index is added once, known as ours in the commit, and what the human changes is left", async (t) => {
  const project = new Project(t);
  const add = async (barred = false) => (await pointToIndex(project.top, [], () => barred)).paths;
  assert.deepEqual(await add(), []);
  project.write("AGENTS.md", "Be brief.");
  project.commit();
  assert.deepEqual(await add(true), []);
  project.write("AGENTS.md", "Be very brief.");
  assert.deepEqual(await add(), []);
  project.commit();
  assert.deepEqual(await add(), ["AGENTS.md"]);
  assert.match(project.read("AGENTS.md"), /^Be very brief\.\n\nWhat .*\(docs\/knowledge\/index\.md\)\.\n$/);
  project.commit();
  assert.deepEqual(await pointedAtHead(project.top), ["AGENTS.md"]);
  assert.deepEqual(await add(), []);
  project.write("AGENTS.md", `${project.read("AGENTS.md")}By a hook.\n`);
  project.commit();
  assert.deepEqual(await pointedAtHead(project.top), []);
  // One in Latin-1 would lose its accents: neither written nor corrected; the mark of another stays.
  const path = join(project.top, "AGENTS.md");
  const latin = Buffer.from("Sois tr\u00e8s bref.\n", "latin1");
  writeFileSync(path, latin);
  project.commit();
  assert.deepEqual([await add(), unreadable(project.top)], [[], ["AGENTS.md"]]);
  assert.deepEqual(readFileSync(path), latin);
  assert.equal(correctable(project.top, ["AGENTS.md"], [], () => false).documentOf("AGENTS.md"), undefined);
  project.write("AGENTS.md", "\ufeffSois tr\u00e8s bref.\n");
  // Another one may already name the index, and nobody can read it.
  writeFileSync(join(project.top, "CLAUDE.md"), latin);
  project.commit();
  assert.deepEqual(await add(), []);
  project.git("rm", "-q", "CLAUDE.md");
  assert.deepEqual([await add(), unreadable(project.top)], [["AGENTS.md"], []]);
  assert.match(project.read("AGENTS.md"), /^\ufeffSois tr\u00e8s bref\.\n\nWhat /);
});

test("KN-34 what an instruction file imports or links to instructs agents too; the set-up of a harness is no document", async (t) => {
  const project = new Project(t);
  const files = {
    ...{ "CLAUDE.md": "See @docs/a.md, first.", "docs/a.md": "@./deep/b.md", "docs/deep/b.md": "x" },
    // Followed by nobody, and read by the harness.
    ...{ "CLAUDE.local.md": "@docs/c.md", "docs/c.md": "x", "docs/linked.md": "x", "docs/free.md": "x" },
    ...{ "docs/CLAUDE.local.md": "x", "docs/.claude/rules/r.md": "x" },
    ...{ "docs/nested.md": "x", "docs/ruled.md": "x" },
  };
  for (const [path, text] of Object.entries(files)) project.write(path, text);
  symlinkSync("docs/linked.md", join(project.top, "AGENTS.md"));
  // Known to no commit, below the top, and in a folder that git ignores whole.
  project.write(".gitignore", ".claude/\n");
  project.write("web/AGENTS.md", "@../docs/nested.md");
  project.write("web/.claude/rules/r.md", "@../../../docs/ruled.md");
  const followed = [...Object.keys(files), "AGENTS.md"].filter((path) => path !== "CLAUDE.local.md");
  const seen = async () => correctable(project.top, followed, await namesThere(project.top), () => false);
  const { documentOf, instructs } = await seen();
  assert.deepEqual(
    followed.filter((path) => !instructs(path)),
    ["docs/free.md"],
  );
  assert.equal(documentOf("docs/.claude/rules/r.md"), undefined);
  assert.equal(documentOf("docs/free.md"), "x");
  const free = async () => !(await seen()).instructs("docs/free.md");
  // Neither a large image, nor a file outside, nor the copy of a harness, named by git with a `/`, takes a document.
  project.write(".gitignore", "");
  project.write(".claude/skills/image.png", "\0".repeat(2_000_001));
  project.write("lib/CLAUDE.md", "@/etc/hostname");
  symlinkSync("/etc/hostname", join(project.top, ".claude/host.md"));
  project.write(".claude/worktrees/w/a.md", "@../../../docs/free.md");
  project.git("init", "-q", ".claude/worktrees/w");
  assert.ok((await namesThere(project.top)).includes(".claude/worktrees/w/"));
  assert.equal(await free(), true);
  // What a link to a folder leads to is read, though no commit knows it.
  project.write("shared/new.md", "@../docs/free.md");
  symlinkSync("../shared", join(project.top, ".claude/shared"));
  assert.equal(await free(), false);
  project.write("shared/new.md", "x");
  assert.equal(await free(), true);
  // A repository in the project, that git names as one folder.
  project.write("apart/AGENTS.md", "@../docs/free.md");
  project.git("init", "-q", "apart");
  // A link in it that goes back up: the walk ends all the same.
  symlinkSync("..", join(project.top, "apart/up"));
  assert.equal(await free(), false);
  project.write("apart/AGENTS.md", "x");
  // A folder outside is not walked: what it imports is not known, so no document is free.
  symlinkSync("/etc", join(project.top, ".claude/etc"));
  assert.equal(await free(), false);
});

const fact = (id: string, family: string, title: string, source: object) => ({
  ...{ id, do: "add", family, type: "Fact", title, description: "Read before changing the total." },
  ...{ text: `${title}.`, sources: [source] },
});
const DOMAIN = fact("P1", "domain", "A total is shown with two decimals", {
  ...{ resource: "human", quote: "Two decimals" },
});
const BUILT = fact("P2", "architecture", "One function makes the total", {
  ...{ resource: "repo:src/total.js", quote: "export const total" },
});
const RUN = fact("P3", "operational", "The tests need Node alone", {
  ...{ resource: "command:node -e 0", exit: 0, harmless: true },
});
const learntWith = (fields: object, ...operations: object[]) => ({
  result: { outcome: "done", reason: "", statements: [], fields: { operations, ...fields }, question: null },
});
const learnt = (...operations: object[]) => learntWith({}, ...operations);
const agreed = (...harmless: string[]) => ({ result: verdict({ fields: { harmless } }) });

test("RN-60 RN-61 KN-10 KN-11 a run learns one fact in each family, in its commit @common", (t) => {
  const project = new Project(t);
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }],
    ...[learnt(DOMAIN, BUILT, RUN), agreed("P3")],
  );
  project.runizer("start", "--run", "Two decimals");
  const committed = project.git("log", "-1", "--name-only", "--format=").split("\n");
  for (const path of [
    "domain/a-total-is-shown-with-two-decimals",
    "architecture/one-function-makes-the-total",
    "operational/the-tests-need-node-alone",
  ])
    assert.ok(committed.includes(`docs/knowledge/${path}.md`), committed.join(" "));
  assert.ok(committed.includes("docs/knowledge/index.md"));
  const written = project.read("docs/knowledge/operational/the-tests-need-node-alone.md");
  assert.match(written, /generated:[\s\S]*verified:\n {2}- by: process:[\s\S]*x-runizer-exit: 0/);
});

test("RN-72 a hook that formats a learnt item with the code: the item is still in the commit that is made", (t) => {
  const project = new Project(t);
  const format = "for f in src/total.js docs/knowledge/*/*.md; do test -e $f && ! grep -q FMT $f &&";
  hook(project, "pre-commit", `${format} { echo '// FMT' >> $f; git add $f; }; done; exit 0`);
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }],
    ...[learnt(RUN), agreed("P3"), { result: verdict() }],
  );
  assert.match(project.runizer("start", "--run", "Two decimals").stdout, /Done\./);
  assert.match(
    project.git("log", "-1", "--name-only", "--format="),
    /operational\/the-tests-need-node-alone/,
  );
  assert.equal(project.status(), "");
});

test("KN-34 KN-36 KN-50 KN-51 KN-55 a command that is no more is corrected in the instruction file, with the line of the index; a document read is indexed, and listed no more", (t) => {
  const project = new Project(t);
  project.write("CLAUDE.md", "# Rules\n\nTest with `node gone.js`. Never push.\n");
  project.write("README.md", "# The shop\n\nTotals, and nothing else.\n");
  project.write(".runizer/settings.yaml", `${SETTINGS}index_line: true\n`);
  project.commit();
  const reference = {
    ...fact("P1", "domain", "What the shop does", {
      ...{ resource: "document:README.md", quote: "Totals, and nothing else" },
    }),
    ...{ type: "Reference", text: "[README](../../../README.md): what is sold, and what is not." },
  };
  const correct = {
    ...{ id: "P2", do: "correct-document", document: "CLAUDE.md", why: "gone.js is no more" },
    ...{
      passage: "`node gone.js`",
      text: `\`${RUN_TESTS}\``,
      sources: [{ resource: "command:node gone.js", exit: 1, harmless: true }],
    },
  };
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }],
    ...[learnt(reference, correct), agreed("P2")],
    ...[{ result: needs() }, { result: work() }, { result: verdict() }],
  );
  // Killed once the commit is made, before anything says it: what is there is ours.
  const kill = "kill -9 $(sed 's/.*\"pid\":\\([0-9]*\\).*/\\1/' .runizer/local/lock)";
  hook(project, "post-commit", `test -e .git/once || { touch .git/once; ${kill}; }`);
  project.runizer("start", "--run", "Two decimals");
  assert.match(project.runizer("start").stdout, /Done\./);
  assert.equal(
    project.git("show", "HEAD:CLAUDE.md").trim(),
    `# Rules\n\nTest with \`${RUN_TESTS}\`. Never push.\n\nWhat the works on this project have learnt is listed in [docs/knowledge/index.md](docs/knowledge/index.md).`,
  );
  assert.match(
    project.git("log", "-1", "--format=%B"),
    /Documents corrected: CLAUDE\.md \(gone\.js is no more\)/,
  );
  assert.match(page(project), /`CLAUDE\.md`: corrected, gone\.js is no more/);
  assert.equal(project.status(), "");
  project.runizer("start", "--run", "Two decimals");
  const briefs = project.launches().map((one) => one.brief);
  assert.match(briefs[0] ?? "", /Documents of the project[\s\S]*> CLAUDE\.md: Rules\n> README\.md: The shop/);
  assert.match(
    briefs[5] ?? "",
    /What the shop does[\s\S]*Documents of the project[\s\S]*> CLAUDE\.md: Rules/,
  );
  assert.doesNotMatch(briefs[5] ?? "", /README\.md: The shop/);
});

test("RN-72 a commit that a hook refuses for an item is made without it", (t) => {
  const project = new Project(t);
  hook(project, "pre-commit", "! git diff --cached --name-only | grep -q '^docs/knowledge/architecture'");
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }],
    ...[learnt(BUILT), agreed()],
  );
  project.runizer("start", "--run", "Two decimals");
  assert.equal(project.has("docs/knowledge/architecture/one-function-makes-the-total.md"), false);
  assert.equal(project.git("status", "--porcelain", "--", "docs", "src"), "");
  assert.match(page(project), /not written, the project refuses the commit/);
  assert.match(project.git("log", "-1", "--format=%B"), /Runizer: .* run/);
});

test("RN-72 a hook that refuses an item, and writes elsewhere: the run is given up, not committed beside a file of nobody", (t) => {
  const project = new Project(t);
  hook(
    project,
    "pre-commit",
    "! git diff --cached --name-only | grep -q '^docs/knowledge/architecture' || { echo > beside.txt; exit 1; }",
  );
  project.agentsAnswer(...ALL_WELL, learnt(BUILT), agreed());
  const { stdout } = project.runizer("start", "--run", "Two decimals");
  assert.match(stdout, /Given up: the project refuses the commit, and something changed meanwhile/);
  assert.equal(project.git("rev-list", "--count", "main..HEAD"), "0");
});

const same = (title: string, name: string) =>
  fact("P1", "architecture", title, { resource: `repo:src/${name}.js`, quote: "export const name" });
const KEPT = "docs/knowledge/architecture/a-file-says-its-name";
const SAID_AGAIN = "each-file-has-a-name";
const TWO_RUNS = [
  { ...roadmap.statements[0], from: ["C1", "C4"] },
  { ...roadmap.statements[1], from: ["C2"], after: [{ run: "r01", why: "its file" }] },
];
const seen = observed({ check: "C2", answer: "yes", place: "src/three.js:1" });
const reviewed = { result: PASS };

test("SC-12 KN-04 KN-23 KN-25 KN-32 KN-41 KN-54 RN-60 RN-63 RN-65 WV-26 WV-94 WV-95 what is learnt, wave after wave", (t) => {
  const project = new Project(t);
  const CENTS = "domain/amounts-are-kept-in-cents";
  const CHOICE = "architecture/a-file-by-hand";
  const NEVER = "Never call the bank in a test";
  const LOOSE = "Skip the slow tests on Fridays";
  const BANK = "operational/never-call-the-bank-in-a-test";
  const rule = (id: string, title: string) => ({
    ...fact(id, "operational", title, { resource: "repo:src/total.js", quote: "export const total" }),
    type: "Rule",
  });
  const fileOf = (id: string) => `docs/knowledge/${id}.md`;
  const briefs = () => project.launches().map((one) => one.brief);
  const briefOf = (work: string) => briefs().filter((one) => one.startsWith(`# Your work: ${work}`));
  const filesOf = (commit: string) => project.git("show", "--name-only", "--format=", commit).split("\n");
  const alone = (ends: RegExp) =>
    assert.match(project.runizer("start", "--run", "Two decimals").stdout, ends);
  const closed = ({ stdout }: { stdout: string }) => assert.match(stdout, /^Closed, objective reached\.$/m);
  project.write("docs/prices.md", "# Prices\n\nEvery amount is kept in cents.\n");
  project.write(fileOf(CHOICE), `${ITEM.replace("Fact", "Decision")}No library writes it.\n`);
  const linker = `---\ntype: Fact\ntitle: Notes\ndescription: Read them.\nsources:\n  - resource: item:architecture/${SAID_AGAIN}\n---\nSee [it](../architecture/${SAID_AGAIN}.md).\n`;
  project.write("docs/knowledge/domain/notes.md", linker);
  project.commit();

  // 1. A run learns one item, read by another agent, in its commit.
  const kept = { resource: "document:docs/prices.md", quote: "Every amount is kept in cents" };
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }],
    ...[learnt(fact("P1", "domain", "Amounts are kept in cents", kept)), agreed()],
  );
  alone(/Done\./);
  assert.ok(filesOf("HEAD").includes(fileOf(CENTS)) && filesOf("HEAD").includes("src/total.js"));

  // 2. Its planning gives it to the task, which would not receive the domain otherwise; its evidence is seen again.
  const again = { ...E, id: "E9", sources: [{ ...kept, resource: "repo:docs/prices.md" }] };
  const { needs: first, design, "review-plan": review } = PLAN_OF_RUN;
  const see = { test: "test/cents.test.js › in cents" };
  const asked = { ...first, statements: first.statements.map((one) => (one === K ? { ...K, see } : one)) };
  const IN_CENTS = 'import { test } from "node:test";\n\ntest("in cents", () => {});\n';
  project.agentsAnswer(
    ...[{ result: asked }, { result: design }, planned({ items: [CENTS] }), { result: review }],
    { result: { ...task(), statements: [again] }, files: { "test/cents.test.js": IN_CENTS } },
    ...[{ result: task() }, { result: verdict() }],
  );
  alone(/Done\./);
  const given = new RegExp(`Items given:[\\s\\S]*#### ${CENTS} [\\s\\S]*Evidence: .*docs/prices\\.md`);
  const [task_given = "", other = ""] = briefOf("do one task");
  assert.match(task_given, given);
  assert.doesNotMatch(other, given);

  // 3. A run makes it false, and corrects it; two say the same, and propose the same rule; one loosens a protection.
  const EUROS = "Amounts are kept in euros from now on";
  const correct = { id: "P2", do: "correct", item: CENTS, text: `${EUROS}.`, why: "the need changes it" };
  const merge = {
    ...{ id: "P1", do: "merge", into: KEPT.slice("docs/knowledge/".length), why: "said twice" },
    ...{ items: [KEPT.slice("docs/knowledge/".length), `architecture/${SAID_AGAIN}`] },
    text: "Each file says its name.",
  };
  project.agentsAnswer(
    ...steps({ C1: { test: "test/one.test.js › the file of one" } }, { ...roadmap, statements: TWO_RUNS }),
    ...inFull("one", [CENTS]),
    learntWith({ rules: [NEVER] }, same("A file says its name", "one"), {
      ...{ ...correct, sources: [{ resource: "human", quote: EUROS }] },
    }),
    ...[agreed(), ...run("three")],
    ...[learntWith({ rules: [NEVER, LOOSE] }, same("Each file has a name", "three")), agreed(), ...END],
    ...[
      learnt(merge, rule("P2", NEVER), rule("P3", LOOSE)),
      { result: verdict({ fields: { loosens: ["P3"] } }) },
    ],
  );
  // Killed once, during the commit of the closing: its page is of the last line all the same.
  const kill = "kill -9 $(sed 's/.*\"pid\":\\([0-9]*\\).*/\\1/' .runizer/local/lock)";
  hook(
    project,
    "pre-commit",
    `git diff --cached --name-status | grep -q '^D.*docs/knowledge' && ! test -e .git/once || exit 0\ntouch .git/once; ${kill}; exit 1`,
  );
  const [, wave = ""] = /^Wave (\S+)/m.exec(project.runizer("start", `${NEED}. ${EUROS}.`).stdout) ?? [];
  closed(project.runizer("start"));
  assert.ok(briefs().some((one) => one.includes(`makes these items false:** ${CENTS}.`)));
  const [one = ""] = project.git("log", "--format=%H", "--grep=^feat: one").split("\n");
  assert.ok(filesOf(one).includes(fileOf(CENTS)) && filesOf(one).includes("src/one.js"));
  assert.match(project.git("show", `${one}:${fileOf(CENTS)}`), /Amounts are kept in euros from now on\.$/);
  const [, second = ""] = briefOf("say what one change");
  assert.match(second, /A file says its name/);
  assert.equal(project.has(fileOf(`architecture/${SAID_AGAIN}`)), false);
  assert.match(project.read(`${KEPT}.md`), /src\/one\.js[\s\S]*src\/three\.js[\s\S]*Each file says its name/);
  assert.match(
    briefs().at(-2) ?? "",
    /proposed as rules[\s\S]*Never call the bank[\s\S]*Skip the slow tests/,
  );
  const written = project.git("ls-tree", "-r", "--name-only", "HEAD").split("\n");
  assert.ok(written.includes(fileOf(BANK)));
  const [need = "", ...more] = written.filter((path) => path.includes("skip-the-slow-tests"));
  assert.deepEqual(more, []);
  assert.match(need, /^\.runizer\/needs\//);
  assert.match(project.read(need), /why: rule-proposed\n---\nSkip the slow tests on Fridays/);
  assert.match(
    project.read(`.runizer/waves/${wave}/wave.md`),
    /Skip the slow tests on Fridays.*runizer start needs\/[\s\S]*not written, it loosens a protection/,
  );
  assert.match(
    project.read("docs/knowledge/domain/notes.md"),
    /item:architecture\/a-file-says-its-name[\s\S]*\(\.\.\/architecture\/a-file-says-its-name\.md\)/,
  );
  assert.match(
    project.git("log", "-1", "--format=%B"),
    /closing of [\s\S]*Knowledge removed: architecture\/each-file-has-a-name \(said twice\)/,
  );
  assert.equal(project.status(), "");

  // 4. The human removes the rule: proposed again, both agents know it, and what the reader refuses twice is not written.
  assert.match(project.typed("remove", BANK), /^Removed: [\s\S]*git add -A/);
  assert.match(project.typed("confirm", CHOICE), /^Confirmed: /);
  project.git("commit", "-qam", "docs: what I want");
  const no = { ...F, on: "P1", text: "The human removed it, and no fact is new" };
  const refuses = { result: verdict({ outcome: "rework", statements: [no], fields: { harmless: [] } }) };
  project.agentsAnswer(
    ...[{ result: needs() }, { result: verdict() }],
    ...[learnt(rule("P1", NEVER)), refuses, learnt(rule("P1", NEVER)), refuses],
  );
  alone(/never-call-the-bank-in-a-test not written: its reader: The human removed it/);
  const last = briefs().slice(-4);
  for (const brief of last) assert.match(brief, /human removed[\s\S]*> Never call the bank in a test\./);
  assert.match(last[2] ?? "", /no fact is new/);
  assert.equal(project.has(fileOf(BANK)), false);

  // 5. A choice against the decision that they confirmed: it is asked, before any run.
  const { solution } = STEPS_OF_WAVE;
  const against = solution.statements.map((all) =>
    "principle" in all ? { ...all, against: [`${CHOICE}: a library is safer`] } : all,
  );
  project.agentsAnswer(...ROADMAP.slice(0, 3), { result: { ...solution, statements: against } });
  assert.match(
    project.wave().stdout,
    /q-1: It goes against what you confirmed\. Which one stands\?[\s\S]*architecture\/a-file-by-hand[\s\S]*a library is safer/,
  );
  assert.equal(project.launches().length, 4);
});

test("WV-94 CG-67 KN-54 what loosens a protection is written as the human left it; only they type yes, and what they remove meanwhile stays removed", (t) => {
  const project = new Project(t);
  project.write("docs/knowledge/domain/old.md", `${ITEM}Old.\n`);
  project.commit();
  const loose = { ...RUN, type: "Rule", title: "Skip the slow tests", text: "Skip them." };
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }],
    ...[learnt(loose), { result: verdict({ fields: { harmless: ["P3"], loosens: ["P3"] } }) }],
  );
  project.runizer("start", "--run", "Two decimals");
  const [need = ""] = project.git("ls-files", ".runizer/needs").split("\n");
  project.write(need, project.read(need).replace("Skip them.", "Skip them on Fridays."));
  project.agentsAnswer();
  const started = project.runizer("start", need).stdout;
  assert.match(started, /yes, write it: in `operational\/skip-the-slow-tests`.*Skip them on Fridays/);
  assert.match(
    project.runizer("answer", "q-1", "yes").stdout,
    /only the human says so[\s\S]*runizer answer q-1 yes/,
  );
  assert.match(project.typed("answer", "q-1", "yes"), /Done\./);
  // The same need again: refused before they are asked, as their yes would write nothing.
  assert.match(project.runizer("start", need).stdout, /Refused \(WV-94\)[\s\S]*is there already/);
  assert.deepEqual(project.launches(), []);
  const item = "operational/skip-the-slow-tests";
  const path = `docs/knowledge/${item}.md`;
  assert.match(project.git("show", `HEAD:${path}`), /human:operator[\s\S]*human:q-1[\s\S]*on Fridays\./);
  assert.match(project.runizer("remove", item).stdout, /Only the human/);
  // A correction is read beside what it replaces; `from:` out of a header is an agent's all the same, and it is said.
  const as = '{"do":"correct","item":"domain/old","why":"it is out of date"}';
  project.write(".runizer/needs/fix.md", `correct domain/old\n\nNew.\n\n---\nProposed as: ${as}\nfrom: x\n`);
  const fix = project.runizer("start", "needs/fix.md").stdout;
  assert.match(fix, /outside a header[\s\S]*as it is out of date: New\. In place of: Old\./);
  // The work is stopped, and not cut: what they settle stays, and its commit waits for the end.
  assert.match(project.typed("remove", "domain/old"), /^Removed: .*Once \S+ is over, commit it/);
  project.runizer("answer", "q-1", "give-up");
  assert.equal(project.has("docs/knowledge/domain/old.md"), false);
});

test("WV-95 RN-72 a closing whose commit a hook refuses for knowledge is made without it", (t) => {
  const project = new Project(t);
  const refuses = "#!/bin/sh\n! git diff --cached --name-status | grep -q '^D.*docs/knowledge'\n";
  project.write(".git/hooks/pre-commit", refuses);
  chmodSync(join(project.top, ".git/hooks/pre-commit"), 0o755);
  const gone = { id: "P1", do: "remove", item: KEPT.slice("docs/knowledge/".length), why: "no use" };
  project.agentsAnswer(
    ...SHORT,
    ...[...ONLY, learnt(same("A file says its name", "three")), agreed()],
    ...[seen, reviewed, learnt(gone), agreed()],
  );
  project.wave();
  assert.match(project.git("log", "-1", "--format=%s"), /^closing of/);
  assert.ok(project.has(`${KEPT}.md`));
  assert.equal(project.status(), "");
});

test("RN-73 a run given up after it learnt keeps nothing of it, index included", (t) => {
  const project = new Project(t);
  const format = "grep -q FMT src/total.js || { echo '// FMT' >> src/total.js; git add src/total.js; }";
  hook(project, "pre-commit", `${format}; exit 0`);
  // Verified again after the hook, and the verification gives nothing: given up.
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }],
    ...[learnt(RUN), agreed("P3")],
  );
  const { stdout } = project.toTheEnd("--run", "Two decimals");
  assert.match(stdout, /Given up/);
  assert.doesNotMatch(stdout, /does not give what it gave/);
  assert.equal(project.has("docs/knowledge/index.md"), false);
  assert.equal(project.has("docs/knowledge/operational/the-tests-need-node-alone.md"), false);
});

test("KN-12 the words of a test pass that was green are believed", (t) => {
  const project = new Project(t);
  const run = `${RUN_TESTS} && echo all good`;
  project.write(".runizer/settings.yaml", SETTINGS.replace(`run: ${RUN_TESTS},`, `run: "${run}",`));
  project.commit();
  const quoted = fact("P4", "operational", "The tests say it is good", {
    ...{ resource: `command:${run}`, exit: 0, output: "all good", harmless: true },
  });
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }],
    ...[learnt(quoted), agreed("P4")],
  );
  project.runizer("start", "--run", "Two decimals");
  assert.equal(project.has("docs/knowledge/operational/the-tests-say-it-is-good.md"), true);
});
