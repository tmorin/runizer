// The human works in the folder while the work is stopped (SC-07): nothing of theirs is lost, nor committed unseen.
import assert from "node:assert/strict";
import { utimesSync } from "node:fs";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { page } from "../tools/ends.ts";
import { Project } from "../tools/project.ts";
import { ALL_WELL, askAt, FILES, NEED, needs, work } from "../tools/results.ts";
import { STOP } from "../tools/wave.ts";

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
  assert.match(start(project), /and taken in the work: src\/total\.js\n[\s\S]*Done\.\nOne commit/);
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

test("CG-90 after a cut, a file changed long after the last sign is of somebody else, but if the plan names it", (t) => {
  const later = (project: Project, path: string, text: string) => {
    project.write(path, text);
    const time = Date.now() / 1000 + 600;
    utimesSync(join(project.top, path), time, time);
  };
  for (const [cut, after] of [
    [{ result: needs(), runs: ["sh", "-c", KILLS], files: { "left.txt": "x" } }, ALL_WELL],
    [ASKED, [{ runs: ["sh", "-c", KILLS], files: { "src/total.js": "half" } }, WROTE, READ]],
  ] as const) {
    const project = started(t, cut ?? {}, ...after.map((one) => one ?? {}));
    later(project, "README.md", "mine");
    if (cut === ASKED) later(project, "src/total.js", "half, or mine");
    const said = start(project);
    assert.match(said, /and left alone: README\.md[\s\S]*Done\.\nOne commit/, said);
    assert.equal(/and taken in the work: src\/total\.js/.test(said), cut === ASKED);
    assert.equal(project.read("README.md"), "mine");
    assert.equal(project.status(), "M README.md");
  }
});

test("CG-88 CG-89 after a cut, two starts, or an answer to nothing: what the human changed is still theirs", (t) => {
  const cut = { ...READ, runs: ["sh", "-c", KILLS] };
  const project = started(t, ASKED ?? {}, WROTE ?? {}, cut, READ ?? {});
  const lock = join(project.top, ".runizer/local/lock");
  const before = Date.now() / 1000 - 600;
  utimesSync(lock, before, before);
  assert.equal(project.runizer("answer", "q-1", "a").status, 2);
  add(project, "README.md");
  add(project, "src/total.js");
  assert.match(
    start(project),
    /To put right: files of this work were changed during the stop: src\/total\.js/,
  );
  const said = start(project);
  assert.match(
    said,
    /taken in the work: src\/total\.js\n.*left alone: README\.md[\s\S]*Done\.\nOne commit/,
    said,
  );
  assert.equal(project.read("README.md"), `The shop\n${MINE}`);
  assert.equal(project.status(), "M README.md");
});

test("CG-14 CG-89 a reader cut after it wrote, and a file of the work changed: what it wrote is put back all the same", (t) => {
  const cut = { ...READ, files: { "junk.txt": "x" }, runs: ["sh", "-c", KILLS] };
  const project = started(t, ASKED ?? {}, WROTE ?? {}, cut, READ ?? {});
  add(project, "src/total.js");
  start(project);
  assert.match(start(project), /put back: junk\.txt[\s\S]*Done\.\nOne commit/);
  assert.equal(project.status(), "");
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

test("CG-90 something was still alive after a cut: no date tells whose a file is, and the next start knows it too", (t) => {
  const cut = { ...READ, runs: ["sh", "-c", `(sleep 30) & ${KILLS}`] };
  const project = started(t, ASKED ?? {}, WROTE ?? {}, cut, READ ?? {});
  assert.equal(project.runizer("answer", "q-1", "a").status, 2);
  assert.match(project.read(".runizer/local/lock"), /"last_sign":null/);
  assert.match(start(project), /Done\./);
  assert.equal(project.held(), null);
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
