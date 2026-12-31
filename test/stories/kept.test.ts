import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { z } from "zod";
import { hook, page, status, toType, type } from "../tools/ends.ts";
import { Project } from "../tools/project.ts";
import { ALL_WELL, E, FILES, K, N, needs, READ, retry, task, verdict, work } from "../tools/results.ts";
import { setTell, told } from "../tools/told.ts";
import { ONLY, SEEN, SHORT, STOP } from "../tools/wave.ts";

test("CG-07 CG-70 S-173 the commit holds the journal, whole: its launches, their figures, its end, no place of the machine", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...ALL_WELL);
  project.runizer("start", "--run", "Two decimals");
  const kept = project.git("show", `HEAD:${project.runs()[0]}/journal.jsonl`);
  assert.equal(kept, project.read(`${project.runs()[0]}/journal.jsonl`).trim());
  assert.ok(!kept.includes(project.top) && !kept.includes(project.env["HOME"] ?? "?"));
  const [created, ...lines] = project.journal();
  assert.equal(created?.["harness_version"], "2.1.357");
  const ended = lines.filter((one) => one.kind === "launch-ended");
  assert.equal(ended.length, 4);
  assert.deepEqual(z.object({ tokens: z.unknown() }).parse(ended[0]?.["figures"]).tokens, {
    "claude-sonnet-5": { input: 120, output: 340, cache_read: 800, cache_write: 90 },
  });
  assert.equal(lines.at(-1)?.["to"], "done");
  assert.match(page(project), /One commit, on the branch `runizer\/.*`; its last line is `Runizer: .* run`/);
  assert.equal(project.held(), null);
});

test("CG-07 a project that ignores `.runizer/waves/` keeps nothing in its commits", (t) => {
  const project = new Project(t);
  project.write(".gitignore", "junit.xml\n.runizer/waves/\n");
  project.commit();
  project.agentsAnswer(...ALL_WELL);
  assert.match(project.runizer("start", "--run", "x").stdout, /Done\./);
  assert.equal(project.git("diff", "--name-only", "main", "HEAD"), "src/total.js\ntest/total.test.js");
  assert.match(page(project), /Done\./);
});

test("CG-02 FM-53 an agent that writes in the journal stops the work, and the journal is put back", (t) => {
  const project = new Project(t);
  const forge = "for one in .runizer/waves/*/journal.jsonl; do echo '{}' >> $one; done; sleep 0.5";
  setTell(project, "cat >> told");
  project.agentsAnswer({ result: needs() }, { result: work(), files: FILES, runs: ["sh", "-c", forge] });
  const run = project.runizer("start", "--run", "x");
  assert.equal(run.status, 1);
  assert.match(run.stdout, /A defect of Runizer:[\s\S]*journal\.jsonl was changed by something else/);
  assert.ok(!project.read(`${project.runs()[0]}/journal.jsonl`).includes("{}\n"));
  assert.notEqual(project.held(), null);
  assert.equal(told(project)[0]?.reason, "defect");
});

test("CG-07 CG-24 a hook that formats the pages of a work before does not stop this one", (t) => {
  const project = new Project(t);
  project.agentsAnswer(STOP);
  project.toTheEnd("--run", "x");
  hook(
    project,
    "pre-commit",
    "for one in $(git diff --cached --name-only | grep result.md); do echo >> $one; git add $one; done",
  );
  project.agentsAnswer(...SHORT, ...ONLY, ...SEEN);
  assert.match(project.wave().stdout, /the commit of one run, then that of the closing/);
});

test("CG-24 what is kept of a work before is not changed by this one", (t) => {
  const project = new Project(t);
  project.toTheEnd("--run", "one");
  const before = project.runs()[0];
  const runs = ["sh", "-c", `echo more >> ${before}/result.md`];
  project.agentsAnswer({ result: needs() }, { result: work(), files: FILES, runs });
  assert.match(
    project.runizer("start", "--run", "x").stdout,
    /set-up files changed since the start: .*result\.md/,
  );
});

test("RN-72 a commit that a hook refuses: a fresh agent reads its words, one task more, one commit; they are never in what is committed", (t) => {
  const project = new Project(t);
  hook(project, "pre-commit", "! grep -q TODO src/total.js || { echo the lint is red; exit 1; }");
  const files = { ...FILES, "src/total.js": `${FILES["src/total.js"]}// TODO\n` };
  project.agentsAnswer(
    ...[{ result: needs() }, { result: work(), files }, { result: verdict() }],
    ...[{ result: retry("code") }, { result: task(), files: FILES }, { result: verdict() }],
  );
  assert.match(
    project.runizer("start", "--run", "x").stdout,
    /T1, made for what was refused[\s\S]*Done\.\nOne commit/,
  );
  assert.match(
    project.launches()[3]?.brief ?? "",
    /refused the commit\. [^\n]*copy none[\s\S]*> the lint is red/,
  );
  assert.doesNotMatch(JSON.stringify(project.journal()) + page(project), /the lint is red/);
  assert.equal(project.git("rev-list", "--count", "main..HEAD"), "1");
  assert.doesNotMatch(project.git("show", "HEAD:src/total.js"), /TODO/);
  assert.equal(status(project), "");
});

test("RN-72 a hook that reformats a file, and lets the commit be or refuses it once: verified again, then committed", (t) => {
  const format = "grep -q formatted src/total.js || { echo '// formatted' >> src/total.js";
  for (const then of ["git add src/total.js; }", "exit 1; }"]) {
    const project = new Project(t);
    hook(project, "pre-commit", `${format}; ${then}`);
    project.agentsAnswer(...ALL_WELL, { result: verdict() });
    assert.match(project.runizer("start", "--run", "x").stdout, /Done\.\nOne commit/);
    // Read again, once the file is as the hook left it.
    assert.equal(project.launches().length, 4);
    assert.match(project.git("show", "HEAD:src/total.js"), /formatted/);
    assert.equal(project.git("rev-list", "--count", "main..HEAD"), "1");
    assert.equal(status(project), "");
  }
});

test("RN-72 a hook that changes files at each commit: there is no third try", (t) => {
  const project = new Project(t);
  hook(project, "pre-commit", "echo '// again' >> src/total.js; git add src/total.js");
  project.agentsAnswer(...ALL_WELL, { result: verdict() });
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /Given up: a hook changed the commit, or its files/);
  assert.equal(project.launches().length, 4);
});

test("RN-72 a hook that changes the commit after the verification: it is said, and the run is not done", (t) => {
  const project = new Project(t);
  hook(
    project,
    "pre-commit",
    "echo '// added' >> src/total.js; echo > beside.txt; git add src/total.js beside.txt",
  );
  project.agentsAnswer(...ALL_WELL);
  const run = project.runizer("start", "--run", "x");
  assert.match(
    run.stdout,
    /Given up: a hook changed the commit, or its files, after they were verified: src\/total\.js, beside\.txt\nOne commit/,
  );
  type(project, toType(project).at(-1));
  assert.equal(project.git("branch", "--list", "runizer/*"), "");
});

test("CG-07 what is kept of a run without a commit waits for the next one, and goes with it", (t) => {
  const project = new Project(t);
  const reading = { result: needs({ statements: [N, E, K, READ] }) };
  const answers = [{ check: "K2", answer: "cannot-tell", place: "src/total.js:1" }];
  const refuses = { result: verdict({ outcome: "rework", fields: { answers } }) };
  const twice = [refuses, { result: task() }, refuses];
  // The last repair never comes: the answer is still that of the reader before it.
  project.agentsAnswer(reading, { result: work(), files: FILES }, ...twice, { words: "no" }, { words: "no" });
  project.toTheEnd("--run", "x");
  const [first] = project.runs();
  assert.match(page(project), /\*\*no\*\*, judged by an agent \(L5\)/);
  const waiting = project.read(`${first}/journal.jsonl`);
  type(project, toType(project).at(-1));
  project.write(`${first}/strange.txt`, "not ours");
  project.agentsAnswer(...ALL_WELL);
  project.toTheEnd("--run", "x");
  assert.equal(project.git("show", `HEAD:${first}/journal.jsonl`), waiting.trim());
  assert.match(project.git("show", `HEAD:${first}/result.md`), /Given up/);
  assert.equal(status(project), `?? ${first}/strange.txt`);
});

test("CG-07 FM-53 what an agent puts beside the journal is taken out, and stops the work", (t) => {
  const project = new Project(t);
  const runs = ["sh", "-c", "cd .runizer/waves/* && echo > wave.md && mkdir strange"];
  project.agentsAnswer({ result: needs() }, { result: work(), files: FILES, runs }, { result: verdict() });
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /where strange, wave\.md was put \(moved to [^)]*\), was changed by something else/);
  assert.deepEqual(readdirSync(join(project.top, project.runs()[0] ?? "")), ["journal.jsonl"]);
});

test("CG-06 a lock that an agent takes away is put back: files left still stop the next start", (t) => {
  const project = new Project(t);
  const runs = ["rm", ".runizer/local/lock"];
  hook(project, "pre-commit", "echo > beside.txt; exit 1");
  project.agentsAnswer({ result: needs() }, { result: work(), files: FILES, runs }, { result: verdict() });
  project.toTheEnd("--run", "x");
  assert.match(project.runizer("start", "--run", "y").stdout, /left its files in this folder/);
});

test("RN-72 a hook that changes a file and leaves it so: it is said, and the line to type works", (t) => {
  const project = new Project(t);
  hook(
    project,
    "pre-commit",
    "echo '// formatted' >> src/total.js; rm test/total.test.js; echo > beside.txt",
  );
  project.agentsAnswer(...ALL_WELL);
  assert.match(
    project.runizer("start", "--run", "x").stdout,
    /Given up: a hook changed .*: src\/total\.js, test\/total\.test\.js\n/,
  );
  type(project, toType(project)[0]);
  assert.equal(project.git("branch", "--list", "runizer/*"), "");
  assert.equal(status(project), "?? beside.txt");
});

test("RN-72 a hook that writes in the journal: the page and the lines to type say the truth", (t) => {
  for (const [ignored, end, said] of [
    [true, "exit 1", /Given up: the project refuses the commit[^\n]*\nNothing is committed/],
    [false, "git add -u; echo > beside.txt; git add beside.txt", /Given up: a hook changed the commit/],
  ] as const) {
    const project = new Project(t);
    if (ignored) project.write(".gitignore", "junit.xml\n.runizer/waves/\n");
    if (ignored) project.commit();
    hook(project, "pre-commit", `for one in .runizer/waves/*/journal.jsonl; do echo x >> $one; done; ${end}`);
    // A name that the shell, or git, could read in another way.
    const files = { ...FILES, ...(ignored ? { "it's *new*.txt": "x" } : {}) };
    project.agentsAnswer({ result: needs() }, { result: work(), files }, { result: verdict() });
    const { stdout } = project.toTheEnd("--run", "x");
    assert.match(stdout, said);
    assert.doesNotMatch(stdout, /A defect/);
    assert.match(page(project), /\*\*Given up:\*\*/);
    type(project, toType(project).at(-1));
    assert.equal(project.git("branch", "--list", "runizer/*"), "");
    assert.equal(project.held(), null);
    if (ignored) assert.equal(status(project), "");
  }
});

test("RN-72 a hook that puts the pages in form, in the commit or beside it: nothing verified changed, and the project is as its commit", (t) => {
  const project = new Project(t);
  hook(project, "pre-commit", "cd .runizer/waves/*; echo >> result.md; git add result.md; echo >> needs.md");
  project.agentsAnswer(...ALL_WELL);
  assert.match(project.runizer("start", "--run", "x").stdout, /Done\.\nOne commit/);
  assert.equal(status(project), "");
});

test("RN-73 killed before the put-back, with set-up files changed: the start pauses once, and returns", (t) => {
  const project = new Project(t);
  project.agentsAnswer({ result: needs() }, { result: work(), files: FILES });
  assert.match(project.runizer("start", "--run", "x").stdout, /waits for an answer/);
  const folder = mkdtempSync(join(tmpdir(), "runizer-kill-"));
  writeFileSync(join(folder, "asked.json"), JSON.stringify(["^line state run given-up then ^line noted"]));
  Object.assign(project.env, { STOPS: folder, NODE_OPTIONS: `--import ${resolve("test/tools/kill.ts")}` });
  project.answer();
  Object.assign(project.env, { STOPS: undefined, NODE_OPTIONS: undefined });
  project.write(".runizer/settings.yaml", "profile: HIGH\n");
  project.runizer("start");
  assert.equal(project.journal().filter((one) => one.kind === "paused").length, 1);
});
