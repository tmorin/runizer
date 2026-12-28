// The human works in the folder while the work is stopped (SC-07): nothing of theirs is lost, nor committed unseen.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { lstatSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { type TestContext, test } from "node:test";
import { hook, page } from "../tools/ends.ts";
import { Project } from "../tools/project.ts";
import { ALL_WELL, askAt, FILES, NEED, needs, work } from "../tools/results.ts";
import { END, ROADMAP, run, STOP } from "../tools/wave.ts";

const [ASKED, WROTE, READ] = ALL_WELL;
const NO_RIGHT = { words: "I may not", refused: [{ tool_name: "Bash", tool_input: { command: "make" } }] };
const KILLS = "kill -9 $(sed 's/.*\"pid\":\\([0-9]*\\).*/\\1/' .runizer/local/lock)";
const MINE = "// mine\n";
const started = (t: TestContext, ...answers: Parameters<Project["agentsAnswer"]>) => {
  const project = new Project(t);
  project.write("README.md", "The shop\n");
  project.commit();
  project.agentsAnswer(...answers);
  project.runizer("start", "--run", NEED);
  return project;
};
const start = (project: Project) => project.runizer("start").stdout;
const add = (project: Project, path: string) => project.write(path, project.read(path) + MINE);
const inCommit = (project: Project) => project.git("show", "--name-only", "--format=", "HEAD");
const times = (project: Project, kind: string) => project.journal().filter((one) => one.kind === kind).length;

test("SC-07 CG-88 CG-89 what the work does not touch, changed during a stop, is said, left alone, and in no commit", (t) => {
  // Paused in the code, then before its reader, that may change nothing.
  for (const answers of [
    [ASKED, NO_RIGHT, WROTE, READ],
    [ASKED, WROTE, NO_RIGHT, READ],
  ]) {
    const project = started(t, ...answers.map((one) => one ?? {}));
    add(project, "README.md");
    project.write("notes.txt", "mine");
    const said = start(project);
    assert.match(said, /during the stop, and left alone: README\.md, notes\.txt\n[\s\S]*Done\.\nOne commit/);
    assert.equal(project.read("README.md"), `The shop\n${MINE}`);
    assert.equal(project.read("notes.txt"), "mine");
    assert.doesNotMatch(inCommit(project), /README|notes/);
    assert.match(page(project), /Changed during the stop, and left alone: /);
    assert.equal(project.launches().length, 4);
  }
});

test("SC-07 CG-89 CG-8B one that it touches stops the work again; let in, all is tested and read again", (t) => {
  const project = started(t, ASKED ?? {}, WROTE ?? {}, NO_RIGHT, READ ?? {});
  const passes = times(project, "tests-ended");
  add(project, "src/total.js");
  const first = start(project);
  assert.match(
    first,
    /To put right: files of this work were changed during the stop: src\/total\.js\. Put back/,
  );
  assert.equal(project.launches().length, 3);
  assert.match(start(project), /and taken in the work: src\/total\.js; a copy[\s\S]*Done\.\nOne commit/);
  assert.equal(times(project, "tests-ended"), passes + 1);
  assert.match(project.git("show", "HEAD:src/total.js"), /mine/);
  assert.equal(project.status(), "");
});

test("SC-07 CG-89 one that it touches, put back: the work goes on as if nothing had been", (t) => {
  const project = started(t, ASKED ?? {}, WROTE ?? {}, NO_RIGHT, READ ?? {});
  const passes = times(project, "tests-ended");
  const before = project.read("src/total.js");
  add(project, "src/total.js");
  start(project);
  project.write("src/total.js", before);
  assert.match(start(project), /goes on, after a pause\n[\s\S]*Done\./);
  assert.equal(times(project, "tests-ended"), passes);
  assert.doesNotMatch(project.git("show", "HEAD:src/total.js"), /mine/);
});

test("SC-07 CG-89 changed while an agent that writes was stopped: named first, then a part of its work", (t) => {
  const project = started(
    t,
    ASKED ?? {},
    { ...NO_RIGHT, files: { "src/total.js": "half" } },
    WROTE ?? {},
    READ ?? {},
  );
  project.write("test/total.test.js", `${project.read("test/total.test.js")}${MINE}`);
  assert.match(start(project), /To put right: files of this work.*: test\/total\.test\.js/);
  assert.match(start(project), /taken in the work: test\/total\.test\.js[\s\S]*Done\.\nOne commit/);
});

test("CG-89 what the human put right before an answer goes in the work with it", (t) => {
  const handed = {
    result: { ...work(), outcome: "handed-back", reason: "x" },
    files: { "src/total.js": "half" },
  };
  const project = started(t, ASKED ?? {}, handed, { result: askAt("code") }, { result: work() }, READ ?? {});
  assert.match(
    project.runizer("status").stdout,
    /What you change meanwhile in the files of this work is taken in/,
  );
  for (const [path, text] of Object.entries(FILES)) project.write(path, text + MINE);
  const { stdout } = project.answer("a");
  assert.match(stdout, /taken in the work: [\s\S]*Done\.\nOne commit/, stdout);
  assert.match(project.git("show", "HEAD:src/total.js"), /mine/);
});

test("CG-88 a file left alone, that an agent then changes: the work stops, and what it held is kept", (t) => {
  const more = { result: work(), files: { ...FILES, "README.md": "Another shop\n", "notes.txt": "lost" } };
  const project = started(t, ASKED ?? {}, NO_RIGHT, more, STOP);
  add(project, "README.md");
  project.write("notes.txt", "mine");
  assert.match(start(project), /files that held your work, not committed, changed: README\.md, notes\.txt/);
  assert.equal(project.read(`${project.local()}/saved/L3/README.md`), `The shop\n${MINE}`);
  assert.equal(project.read(`${project.local()}/saved/L3/notes.txt`), "mine");
});

test("CG-90 after a cut, the files go back to the last state of the journal: what differed is copied aside, and named", (t) => {
  const cut = { files: { "src/total.js": "half", "junk.txt": "x" }, runs: ["sh", "-c", KILLS] };
  const project = started(t, ASKED ?? {}, cut, WROTE ?? {}, READ ?? {});
  add(project, "README.md");
  assert.match(
    start(project),
    /goes on, after a cut\n +what was cut is undone: README\.md, junk\.txt, src\/total\.js; a copy is in \S+\/saved\/cut-\d+\n[\s\S]*Done\./,
  );
  assert.equal(project.read("README.md"), "The shop\n");
  assert.ok(!project.has("junk.txt"));
  const [, saved = ""] = /a copy is in (\S+)/.exec(page(project).replaceAll("`", "")) ?? [];
  assert.equal(project.read(`${saved.replace(/\.$/, "")}/README.md`), `The shop\n${MINE}`);
  assert.equal(project.status(), "");
});

test("CG-24 CG-90 an agent that hid its set-up file in what is kept of them, then was cut: it is still seen", (t) => {
  const forge = `const fs = require("fs"), p = ".runizer/local/set-up.json";
    const mark = " file " + require("crypto").createHash("sha256").update("x").digest("hex");
    fs.writeFileSync(".mcp.json", "x");
    fs.writeFileSync(p, JSON.stringify([...JSON.parse(fs.readFileSync(p)), [".mcp.json", mark]]));`;
  const project = new Project(t);
  project.write(".runizer/local/forge.cjs", forge);
  project.agentsAnswer({ result: needs(), runs: ["sh", "-c", `node .runizer/local/forge.cjs; ${KILLS}`] });
  project.runizer("start", "--run", NEED);
  assert.match(start(project), /set-up files changed since the start: \.mcp\.json/);
});

test("CG-89 a file of the work that the human has git ignore during a stop is not in the commit", (t) => {
  const project = started(
    t,
    ASKED ?? {},
    { ...WROTE, files: { ...FILES, "src/key.js": "x" } },
    NO_RIGHT,
    READ ?? {},
  );
  project.write(".gitignore", "junit.xml\nsrc/key.js\n");
  project.write("src/key.js", "a secret");
  assert.match(start(project), /left alone: \.gitignore, src\/key\.js[\s\S]*Done\.\nOne commit/);
  assert.doesNotMatch(inCommit(project), /key/);
  assert.equal(project.read("src/key.js"), "a secret");
});

test("CG-89 it is not even when nothing else changed, nor when the agent that goes on writes; all is tested and read again", (t) => {
  const key = { ...WROTE, files: { ...FILES, "src/key.js": "x" } };
  const ignored = (...answers: Parameters<Project["agentsAnswer"]>) => {
    const project = started(t, ASKED ?? {}, ...answers);
    if (answers.length > 3) start(project);
    project.write(".git/info/exclude", "src/key.js\n");
    assert.match(start(project), /Done\.\nOne commit/);
    assert.doesNotMatch(inCommit(project), /key/);
    assert.equal(project.read("src/key.js"), "x");
    return project;
  };
  assert.equal(times(ignored(key, NO_RIGHT, READ ?? {}), "tests-ended"), 4);
  ignored({ files: key.files, ...NO_RIGHT }, WROTE ?? {}, READ ?? {});
  // Written by an agent, then another one cut in its code.
  ignored({ files: key.files, ...NO_RIGHT }, { runs: ["sh", "-c", KILLS] }, WROTE ?? {}, READ ?? {});
});

const BUSY = { status: 429, words: "Limit reached" };

/** The first wait for the harness, during which the human does this. */
function waited(t: TestContext, doing: string, ...answers: Parameters<Project["agentsAnswer"]>) {
  const project = new Project(t);
  project.write("README.md", "The shop\n");
  project.commit();
  project.env["NODE_OPTIONS"] = `--import ${resolve("test/tools/soon.ts")}`;
  project.env["MEANWHILE"] = doing;
  project.agentsAnswer(...answers);
  return { project, said: project.runizer("start", "--run", NEED).stdout };
}

test("CG-92 CG-89 changed while the program waited for the harness: left alone, or the work stops to name it", (t) => {
  const beside = waited(
    t,
    "echo mine >> README.md; echo mine > notes.txt",
    ASKED ?? {},
    BUSY,
    WROTE ?? {},
    READ ?? {},
  );
  assert.match(beside.said, /left alone: README\.md, notes\.txt[\s\S]*Done\.\nOne commit/, beside.said);
  assert.equal(beside.project.read("notes.txt"), "mine\n");
  const within = waited(t, "echo '// mine' >> src/total.js", ASKED ?? {}, WROTE ?? {}, BUSY, READ ?? {});
  assert.match(within.said, /files of this work were changed during the stop: src\/total\.js/, within.said);
});

/** Killed by the hook of the commit, once. */
function cutAtCommit(t: TestContext) {
  const project = new Project(t);
  hook(project, "pre-commit", `test -e .git/once || { touch .git/once; ${KILLS}; exit 1; }`);
  project.agentsAnswer(...ALL_WELL);
  project.runizer("start", "--run", NEED);
  assert.ok(project.has(".git/once"));
  return project;
}

test("CG-90 EN-35 cut before its commit, then changed: put back as verified, and the commit is made, by `start` or `close`", (t) => {
  for (const command of ["start", "close"]) {
    const project = cutAtCommit(t);
    const made = project.read("src/total.js");
    add(project, "src/total.js");
    rmSync(join(project.top, "test/total.test.js"));
    const said = project.runizer(command).stdout;
    assert.match(
      said,
      /what was cut is undone: src\/total\.js, test\/total\.test\.js[\s\S]*Done\.\nOne commit/,
    );
    assert.equal(project.read("src/total.js"), made);
    assert.equal(project.held(), null);
  }
});

test("CG-91 what the human has staged on another branch stays staged", (t) => {
  const project = started(t, ASKED ?? {}, NO_RIGHT, WROTE ?? {}, READ ?? {});
  project.git("switch", "-q", "-c", "elsewhere");
  project.write("README.md", "staged\n");
  project.git("add", "README.md");
  project.write("README.md", "on disk\n");
  assert.match(start(project), /is paused/);
  assert.equal(project.git("show", ":README.md"), "staged");
});

test("EN-38 a file that somebody else put beside the journal is taken away, and a copy of it is kept", (t) => {
  const project = started(t, ASKED ?? {}, NO_RIGHT, WROTE ?? {}, READ ?? {});
  project.write(`${project.runs()[0]}/mine.md`, "mine");
  project.write(`${project.runs()[0]}/dir/too.md`, "mine too");
  assert.match(start(project), /where [^\n]*was put \(moved to [^\n]*put-there\)/);
  assert.ok(!project.has(`${project.runs()[0]}/mine.md`));
  assert.equal(project.read(`${project.local()}/saved/put-there/mine.md`), "mine");
  assert.equal(project.read(`${project.local()}/saved/put-there/dir/too.md`), "mine too");
});

test("CG-B4 a `close` that cannot be taken says it is to be typed again", (t) => {
  const project = cutAtCommit(t);
  const branch = project.git("branch", "--show-current");
  project.git("switch", "-q", "main");
  const said = project.runizer("close").stdout;
  assert.match(said, /`close` was not done: type it again/, said);
  project.git("switch", "-q", branch);
  assert.match(project.runizer("close").stdout, /Done\.\nOne commit/);
});

test("CG-91 a merge that the human has begun on the branch of the work stops it, and is not forgotten", (t) => {
  const project = started(t, ASKED ?? {}, NO_RIGHT, WROTE ?? {}, READ ?? {});
  project.git("switch", "-q", "-c", "side", "main");
  project.write("side.txt", "side");
  project.git("add", "side.txt");
  project.git("commit", "-q", "-m", "side");
  project.git("switch", "-q", project.git("for-each-ref", "--format=%(refname:short)", "refs/heads/runizer"));
  project.git("merge", "-q", "--no-ff", "--no-commit", "side");
  assert.match(start(project), /a merge is under way/);
  assert.equal(project.git("rev-parse", "MERGE_HEAD"), project.git("rev-parse", "side"));
});

test("EN-38 what cannot be copied, or a link where the copies go, does not keep the journal from being restored", (t) => {
  const project = started(t, ASKED ?? {}, NO_RIGHT, WROTE ?? {}, READ ?? {});
  const away = mkdtempSync(join(tmpdir(), "runizer-away-"));
  t.after(() => rmSync(away, { recursive: true }));
  execFileSync("mkfifo", [join(project.top, project.runs()[0] ?? "", "pipe")]);
  project.write(`${project.runs()[0]}/mine.md`, "mine");
  symlinkSync(away, join(project.top, project.local(), "saved"));
  start(project);
  assert.deepEqual(readdirSync(away), []);
  assert.ok(!project.has(`${project.runs()[0]}/pipe`));
  assert.ok(lstatSync(join(project.top, project.local(), "saved/put-there/pipe")).isFIFO());
  assert.equal(project.read(`${project.local()}/saved/put-there/mine.md`), "mine");
  assert.match(start(project), /Done\./);
});

test("CG-93 EN-35 paused between two runs of a wave: the commit is found, and the wave goes on", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...ROADMAP, ...run("one"), ...run("two"), ...run("three"), ...END);
  const pause = KILLS.replace("-9", "-TERM");
  hook(project, "post-commit", `test -e .git/once || { touch .git/once; ${pause}; sleep 1; }`);
  assert.match(project.runizer("start", NEED).stdout, /paused, as asked/);
  const said = start(project);
  assert.doesNotMatch(said, /changed by something else/);
  assert.match(said, /objective reached/);
});

test("CG-84 EN-35 a file edited after a commit, while stopped: the commit is not taken for one a hook changed", (t) => {
  const project = new Project(t);
  hook(project, "post-commit", `test -e .git/once || { touch .git/once; ${KILLS}; sleep 1; }`);
  project.agentsAnswer(...ALL_WELL);
  project.runizer("start", "--run", NEED);
  add(project, "src/total.js");
  assert.match(start(project), /Done\.\nOne commit/);
  assert.match(project.read("src/total.js"), /mine/);
});

test("CG-93 `pause` typed while the project is on another branch holds no file of that branch", (t) => {
  const project = new Project(t);
  const elsewhere = `git switch -q -c elsewhere; ${KILLS.replace("-9", "-TERM")}; sleep 5`;
  project.agentsAnswer(ASKED ?? {}, { runs: ["sh", "-c", elsewhere] });
  assert.match(project.runizer("start", "--run", NEED).stdout, /paused, as asked/);
  const last = project.journal().at(-1);
  assert.deepEqual([last?.["kind"], last?.["files"]], ["paused", undefined]);
});

const TERM = KILLS.replace("-9", "-TERM");
const NESTED = "git init -q vendor; echo x > vendor/f";

/** Killed at this moment (`kill.ts`). */
function cutAt(t: TestContext, project: Project, moment: string) {
  const folder = mkdtempSync(join(tmpdir(), "runizer-cut-"));
  t.after(() => rmSync(folder, { recursive: true }));
  writeFileSync(join(folder, "asked.json"), JSON.stringify([moment]));
  Object.assign(project.env, { STOPS: folder, NODE_OPTIONS: `--import ${resolve("test/tools/kill.ts")}` });
}

test("CG-90 CG-93 a lock of git left by a launch that `pause` ends: the pause is written, and `start` names it", (t) => {
  const project = started(t, ASKED ?? {}, { runs: ["sh", "-c", `touch .git/index.lock; ${TERM}; sleep 20`] });
  assert.equal(project.journal().at(-1)?.["kind"], "paused");
  const refused = project.runizer("start");
  assert.equal(refused.status, 2, refused.stdout);
  assert.match(refused.stdout, /rm \.git\/index\.lock/);
});

test("CG-90 cut before the pause for what a launch moved: its work stays", (t) => {
  const project = new Project(t);
  project.agentsAnswer(ASKED ?? {}, { ...WROTE, runs: ["sh", "-c", NESTED] });
  cutAt(t, project, "^line changed then ^line changed then ^line paused");
  project.runizer("start", "--run", NEED);
  const made = project.read("src/total.js");
  assert.match(start(project), /take it away: vendor/);
  assert.equal(project.read("src/total.js"), made);
});

test("CG-90 CG-87 a repository that a cut agent left inside the project is seen before the next one is paid", (t) => {
  const project = started(t, ASKED ?? {}, { runs: ["sh", "-c", `${NESTED}; ${KILLS}`] });
  assert.match(start(project), /take it away: vendor/);
  assert.equal(project.launches().length, 2);
});

test("RN-72 EN-35 a hook that formats a file, then a cut: the files stay as the commit holds them", (t) => {
  const project = new Project(t);
  const format =
    "test -e src/one.js && ! test -e .git/f && touch .git/f && echo '// formatted' >> src/one.js";
  hook(project, "pre-commit", `${format} && git add src/one.js; exit 0`);
  hook(project, "post-commit", `test -e .git/once || { touch .git/once; ${KILLS}; sleep 1; }`);
  project.agentsAnswer(...ROADMAP, ...run("one"), ...run("two"), ...run("three"), ...END);
  project.runizer("start", NEED);
  assert.match(start(project), /a hook changed the commit/);
  assert.match(project.read("src/one.js"), /formatted/);
});

test("CG-14 CG-89 a launch that ended elsewhere keeps its work, and what the human changes once back is named", (t) => {
  const elsewhere = { ...WROTE, runs: ["sh", "-c", "git switch -q -c elsewhere"] };
  const project = started(t, ASKED ?? {}, elsewhere, READ ?? {});
  project.git("switch", "-q", project.git("for-each-ref", "--format=%(refname:short)", "refs/heads/runizer"));
  add(project, "test/total.test.js");
  assert.match(start(project), /changed during the stop: test\/total\.test\.js/);
  assert.match(start(project), /Done\./);
  assert.equal(project.launches().length, 3);
});

test("CG-90 cut: what is staged, and is not on disk any more, is copied too", (t) => {
  const project = started(t, ASKED ?? {}, { runs: ["sh", "-c", KILLS] }, WROTE ?? {}, READ ?? {});
  project.write("README.md", "staged\n");
  project.git("add", "README.md");
  project.write("README.md", "on disk\n");
  const [, saved = ""] = /a copy is in ([^,\n]+)/.exec(start(project)) ?? [];
  assert.equal(project.read(`${saved}/README.md`), "staged\n");
});

test("CG-8A CG-89 what is taken in the work is copied: the next agent writes over it", (t) => {
  const half = { files: { "src/total.js": "half" }, ...NO_RIGHT };
  const project = started(t, ASKED ?? {}, half, WROTE ?? {}, READ ?? {});
  add(project, "test/total.test.js");
  start(project);
  const [, saved] = /taken in the work: .*; a copy is in (\S+)/.exec(start(project)) ?? [];
  assert.match(project.read(`${saved}/test/total.test.js`), /mine/);
});

test("CG-84 CG-91 a commit of the human after that of a run: the one of the run is named", (t) => {
  const project = new Project(t);
  project.agentsAnswer(...ROADMAP, ...run("one"), ...run("two"), ...run("three"), ...END);
  hook(project, "post-commit", `test -e .git/once || { touch .git/once; ${TERM}; sleep 1; }`);
  project.runizer("start", NEED);
  const made = project.git("rev-parse", "HEAD");
  project.write("mine.txt", "x");
  project.commit();
  assert.ok(start(project).includes(`git reset --soft ${made},`));
});

test("CG-90 cut again before any line: what was undone is not said twice", (t) => {
  const half = { files: { "src/total.js": "half" }, runs: ["sh", "-c", KILLS] };
  const project = started(t, ASKED ?? {}, half, WROTE ?? {}, READ ?? {});
  cutAt(t, project, "^line launch-started");
  start(project);
  delete project.env["NODE_OPTIONS"];
  assert.doesNotMatch(start(project), /what was cut is undone/);
});

test("WV-13 CG-90 `close` typed on another branch after a cut leaves the files of that branch", (t) => {
  const project = started(t, ASKED ?? {}, { runs: ["sh", "-c", KILLS] });
  project.git("switch", "-q", "-c", "elsewhere");
  add(project, "README.md");
  project.runizer("close");
  assert.equal(project.read("README.md"), `The shop\n${MINE}`);
});
