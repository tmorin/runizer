import assert from "node:assert/strict";
import { chmodSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { correctable, givenTo, makeIndex, pointedAtHead, pointToIndex } from "../../src/engine/knowledge.ts";
import { takePoint } from "../../src/workspace/index.ts";
import { hook, page } from "../tools/ends.ts";
import { Project, RUN as RUN_TESTS, SETTINGS } from "../tools/project.ts";
import { F, FILES, needs, verdict, work } from "../tools/results.ts";
import { ONLY, observed, PASS, ROADMAP, run, SHORT } from "../tools/wave.ts";

const ITEM = "---\ntype: Fact\ntitle: The total is in one file\ndescription: Read before changing it.\n---\n";

test("KN-20 KN-02 KN-38 KN-40 KN-44 an item and a rule are given; what an agent writes there is in no commit, and the index is", (t) => {
  const project = new Project(t);
  // Their words, and old: nobody asks, and the page says how to confirm them.
  const old = 'generated: {at: "2020-01-01"}\nsources: [{resource: human}]\n---\n';
  project.write("docs/knowledge/domain/total.md", `${ITEM.replace(/---\n$/, old)}Said by the human.\n`);
  const rule = ITEM.replace("Fact", "Rule");
  project.write("docs/knowledge/domain/cents.md", `${rule}Count in cents.\n`);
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
});

test("KN-34 what an instruction file imports or links to instructs agents too; the set-up of a harness is no document", (t) => {
  const project = new Project(t);
  const files = {
    ...{ "CLAUDE.md": "See @docs/a.md, first.", "docs/a.md": "@./deep/b.md", "docs/deep/b.md": "x" },
    // Followed by nobody, and read by the harness.
    ...{ "CLAUDE.local.md": "@docs/c.md", "docs/c.md": "x", "docs/linked.md": "x", "docs/free.md": "x" },
    ...{ "docs/CLAUDE.local.md": "x", "docs/.claude/rules/r.md": "x" },
  };
  for (const [path, text] of Object.entries(files)) project.write(path, text);
  symlinkSync("docs/linked.md", join(project.top, "AGENTS.md"));
  const followed = [...Object.keys(files), "AGENTS.md"].filter((path) => path !== "CLAUDE.local.md");
  const { documentOf, instructs } = correctable(project.top, followed, () => false);
  assert.deepEqual(
    followed.filter((path) => !instructs(path)),
    ["docs/free.md"],
  );
  assert.equal(documentOf("docs/.claude/rules/r.md"), undefined);
  assert.equal(documentOf("docs/free.md"), "x");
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

test("RN-60 RN-61 KN-10 KN-11 a run learns one fact in each family, in its commit, and the next receives them @common", (t) => {
  const project = new Project(t);
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }],
    ...[learnt(DOMAIN, BUILT, RUN), agreed("P3")],
    ...[{ result: needs() }, { result: work() }, { result: verdict() }],
  );
  project.runizer("start", "--run", "Two decimals");
  const committed = project.git("log", "-1", "--name-only", "--format=").split("\n");
  for (const path of ["domain/a-total-is-shown-with-two-decimals", "operational/the-tests-need-node-alone"])
    assert.ok(committed.includes(`docs/knowledge/${path}.md`), committed.join(" "));
  assert.ok(committed.includes("docs/knowledge/index.md"));
  const written = project.read("docs/knowledge/operational/the-tests-need-node-alone.md");
  assert.match(written, /generated:[\s\S]*verified:\n {2}- by: process:[\s\S]*x-runizer-exit: 0/);
  project.runizer("start", "--run", "Two decimals");
  const given = project
    .launches()
    .slice(5)
    .map((one) => one.brief)
    .join("\n");
  for (const said of [DOMAIN, BUILT, RUN]) assert.match(given, new RegExp(said["title"] as string));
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

test("KN-25 RN-63 RN-72 what the human removed is named to the author and the reader; a commit that a hook refuses for an item is made without it", (t) => {
  const project = new Project(t);
  project.write("docs/knowledge/domain/old.md", `${ITEM}Prices are in cents.\n`);
  project.commit();
  project.git("rm", "-q", "docs/knowledge/domain/old.md");
  project.git("commit", "-qm", "not true");
  const refuses = "#!/bin/sh\n! git diff --cached --name-only | grep -q '^docs/knowledge/architecture'\n";
  project.write(".git/hooks/pre-commit", refuses);
  chmodSync(join(project.top, ".git/hooks/pre-commit"), 0o755);
  const no = { ...F, on: "P2", text: "The file does not say that" };
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files: FILES }, { result: verdict() }],
    ...[
      learnt(BUILT),
      { result: verdict({ outcome: "rework", statements: [no], fields: { harmless: [] } }) },
    ],
    ...[
      learnt(BUILT),
      { result: verdict({ statements: [{ ...no, status: "closed" }], fields: { harmless: [] } }) },
    ],
  );
  project.runizer("start", "--run", "Two decimals");
  const [, , , author, reader, again] = project.launches().map((one) => one.brief);
  for (const brief of [author, reader])
    assert.match(brief ?? "", /human removed[\s\S]*> Prices are in cents/);
  assert.match(again ?? "", /The file does not say that/);
  assert.equal(project.has("docs/knowledge/architecture/one-function-makes-the-total.md"), false);
  assert.equal(project.git("status", "--porcelain", "--", "docs", "src"), "");
  assert.match(project.read(`${project.runs()[0]}/result.md`), /not written, the project refuses the commit/);
  assert.match(project.git("log", "-1", "--format=%B"), /Runizer: .* run/);
});

const same = (title: string, name: string) =>
  fact("P1", "architecture", title, { resource: `repo:src/${name}.js`, quote: "export const name" });
const KEPT = "docs/knowledge/architecture/a-file-says-its-name";
const SAID_AGAIN = "each-file-has-a-name";
const seen = observed({ check: "C2", answer: "yes", place: "src/three.js:1" });
const reviewed = { result: PASS };

test("KN-04 KN-23 KN-24 KN-31 KN-32 RN-65 WV-94 WV-95 EN-35 two runs of a wave say the same, the next receives it, and the closing leaves one item; a rule that they propose is written once, one that loosens a protection is a need", (t) => {
  const project = new Project(t);
  const linker = `---\ntype: Fact\ntitle: Notes\ndescription: Read them.\nsources:\n  - resource: item:architecture/${SAID_AGAIN}\n---\nSee [it](../architecture/${SAID_AGAIN}.md).\n`;
  project.write("docs/knowledge/domain/notes.md", linker);
  project.commit();
  const merge = {
    ...{ id: "P1", do: "merge", into: KEPT.slice("docs/knowledge/".length), why: "said twice" },
    ...{
      items: [KEPT.slice("docs/knowledge/".length), `architecture/${SAID_AGAIN}`],
      text: "Each file says its name.",
    },
  };
  const NEVER = "Never call the bank in a test";
  const LOOSE = "Skip the slow tests on Fridays";
  const rule = (id: string, title: string) => ({
    ...fact(id, "operational", title, { resource: "repo:src/one.js", quote: "export const name" }),
    type: "Rule",
  });
  project.agentsAnswer(
    ...ROADMAP,
    ...[...run("one"), learntWith({ rules: [NEVER] }, same("A file says its name", "one")), agreed()],
    ...[...run("two"), learntWith({ rules: [NEVER, LOOSE] }, same("Each file has a name", "two")), agreed()],
    ...run("three"),
    ...[observed(), reviewed, learnt(merge, rule("P2", NEVER), rule("P3", LOOSE))],
    { result: verdict({ fields: { loosens: ["P3"] } }) },
  );
  // Killed once, during the commit of the closing: its page is of the last line all the same.
  const kill = "kill -9 $(sed 's/.*\"pid\":\\([0-9]*\\).*/\\1/' .runizer/local/lock)";
  hook(
    project,
    "pre-commit",
    `git diff --cached --name-status | grep -q '^D.*docs/knowledge' && ! test -e .git/once || exit 0\ntouch .git/once; ${kill}; exit 1`,
  );
  project.wave();
  assert.match(project.runizer("start").stdout, /^Closed, objective reached\.$/m);
  const briefs = project.launches().map((one) => one.brief);
  assert.match(
    briefs.find(
      (one) =>
        one.includes("feat: one") === false &&
        /^# Your work: say what one change/.test(one) &&
        one.includes("A file says its name"),
    ) ?? "",
    /A file says its name/,
  );
  assert.equal(project.has(`docs/knowledge/architecture/${SAID_AGAIN}.md`), false);
  assert.match(project.read(`${KEPT}.md`), /src\/one\.js[\s\S]*src\/two\.js[\s\S]*Each file says its name/);
  assert.match(briefs.at(-2) ?? "", /proposed as rules[\s\S]*Never call the bank[\s\S]*Skip the slow tests/);
  const written = project.git("ls-tree", "-r", "--name-only", "HEAD").split("\n");
  assert.ok(written.includes("docs/knowledge/operational/never-call-the-bank-in-a-test.md"));
  const about = written.filter((one) => one.includes("skip-the-slow-tests"));
  assert.equal(about.length, 1);
  assert.match(about[0] ?? "", /^\.runizer\/needs\//);
  assert.match(project.read(about[0] ?? ""), /why: rule-proposed\n---\nSkip the slow tests on Fridays/);
  assert.match(
    page(project, "wave"),
    /Skip the slow tests on Fridays.*runizer start needs\/[\s\S]*not written, it loosens a protection/,
  );
  const notes = project.read("docs/knowledge/domain/notes.md");
  assert.match(
    notes,
    /item:architecture\/a-file-says-its-name[\s\S]*\(\.\.\/architecture\/a-file-says-its-name\.md\)/,
  );
  const closing = project.git("log", "-1", "--format=%B");
  assert.match(
    closing,
    /closing of [\s\S]*Knowledge removed: architecture\/each-file-has-a-name \(said twice\)/,
  );
  assert.equal(project.status(), "");
});

test("WV-94 CG-67 KN-54 what loosens a protection is written as the human left it, once they type yes, and removed as they type it", (t) => {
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
  assert.match(project.typed("confirm", item), /^Confirmed: /);
  assert.match(project.read(path), /(by: human:operator[\s\S]*){2}/);
  assert.match(project.typed("remove", item), /^Removed: [\s\S]*git add -A/);
  assert.equal(project.has(path), false);
  project.git("commit", "-qam", "docs: remove the rule");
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
