import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { hook, page, status, toType, type } from "../tools/ends.ts";
import type { Answer } from "../tools/false-claude.ts";
import { Project, SETTINGS } from "../tools/project.ts";
import { ALL_WELL, E, FILES, K, N, needs, READ, verdict, work } from "../tools/results.ts";
import { END, ONLY, SEEN, SHORT } from "../tools/wave.ts";

test("SC-02 a small fix: three launches, one commit with what was verified, and nothing else @common", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  project.write("staged.txt", "mine too");
  project.git("add", "staged.txt");
  project.git("commit", "-qm", "staged");
  project.write(
    ".runizer/settings.yaml",
    `${project.read(".runizer/settings.yaml")}commit_trailer: "Refs: ABC-1"\n`,
  );
  project.git("commit", "-qam", "settings");
  project.agentsAnswer(...ALL_WELL);
  const run = project.runizer("start", "--run", "The total shows 0.30000000000000004");
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /Done\.\nOne commit, on the branch runizer\/\S+\.\nThe page: .*result\.md/);
  assert.equal(project.launches().length, 3);

  const id = project.runs()[0]?.split("/").at(-1) ?? "";
  assert.equal(
    project.git("log", "-1", "--format=%B"),
    `fix: round the total\n\nRefs: ABC-1\nRunizer: ${id} run`,
  );
  assert.equal(project.git("log", "-1", "--format=%(trailers:key=Runizer,valueonly)"), `${id} run`);
  const files = [
    ...["design.md", "journal.jsonl", "needs.md", "result.md"].map((one) => `.runizer/waves/${id}/${one}`),
    "src/total.js",
    "test/total.test.js",
  ];
  assert.deepEqual(project.git("diff", "--name-only", "main", "HEAD").split("\n"), files);
  assert.equal(project.git("rev-list", "--count", "main..HEAD"), "1");
  assert.equal(status(project), "?? notes.txt");
  // Nothing is left to go back to, nor to wait for (CG-85).
  assert.deepEqual(readdirSync(join(project.top, ".runizer/local")), ["set-up.json", "tests", "waves"]);
  // Nobody else on the machine looks there.
  assert.equal(statSync(join(project.top, ".runizer/local")).mode & 0o777, 0o700);
  assert.equal(project.git("show", "HEAD:src/total.js"), FILES["src/total.js"].trim());
});

test("RN-70 the page says what was asked, done, proven and chosen; its lines keep the work", (t) => {
  const project = new Project(t);
  const D = { type: "D", id: "D1", text: "Rounded at the end only", from: ["N1"], principle: 5 };
  const other = {
    fields: { ...needs().fields, other_needs: [{ title: "Taxes", text: "They are not counted" }] },
  };
  project.agentsAnswer(
    { result: needs({ statements: [N, E, K, READ], ...other }) },
    { result: { ...work(), statements: [D] }, files: { ...FILES, "extra.js": "" } },
    { result: verdict({ fields: { answers: [{ check: "K2", answer: "yes", place: "src/total.js:1" }] } }) },
  );
  project.write("notes.txt", "mine");
  project.runizer("start", "--run", "Two decimals");
  for (const said of [
    /^\*\*Done\.\*\*$/m,
    /- `extra\.js`, added, outside the plan/,
    /- `src\/total\.js`, changed$/m,
    /K1\. .* \*\*yes\*\*, the script saw a test pass that has this name: `total has two decimals`/,
    /K2\. .* \*\*yes\*\*, judged by an agent \(L3\), who read `src\/total\.js:1`/,
    /- Taxes: They are not counted/,
    /\| L1 \| needs \| 0\.\d s \| 1,010 \| 340 \|/,
    /## What this version does not do/,
    /Your files unknown to git were there at the start.*\(1\): `notes\.txt`/,
  ])
    assert.match(page(project), said);
  assert.match(page(project, "needs"), /^> Two decimals$/m);
  assert.match(
    page(project, "design"),
    /not confirmed\n\n- \*\*D1\.\*\* Rounded at the end only\n {2}- from N1/,
  );
  assert.match(
    project.git("log", "-1", "--format=%B"),
    /^Not proven: K2 is read by an agent, not by a test$/m,
  );
  type(project, toType(project)[0]);
  assert.equal(project.git("branch", "--show-current"), "main");
  assert.match(project.git("log", "--format=%s", "main"), /fix: round the total/);
  assert.equal(status(project), "?? notes.txt");
});

test("CG-B8 the lines of the page drop the work: done, or given up", (t) => {
  const left = { ...FILES, "it's *new*.txt": "x", "package.json": null };
  for (const [index, answers] of [
    ALL_WELL,
    [{ result: needs() }, { words: "no answer", files: left }],
  ].entries()) {
    const project = new Project(t);
    project.write("notes.txt", "mine");
    project.agentsAnswer(...answers);
    project.toTheEnd("--run", "x");
    if (index === 1) assert.match(page(project), /\*\*not yet\*\*, the script did not see a test pass/);
    type(project, toType(project).at(-1));
    assert.equal(project.git("branch", "--show-current"), "main", String(index));
    assert.equal(project.git("branch", "--list", "runizer/*"), "");
    assert.equal(status(project), "?? notes.txt");
    assert.equal(project.held(), null);
  }
});

test("RN-71 everything was already true: verified, no commit, done", (t) => {
  const project = new Project(t);
  const already = { ...K, see: { test: "test/total.test.js › total of nothing" } };
  project.agentsAnswer({ result: needs({ statements: [N, E, already] }) }, { result: verdict() });
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /Done: nothing had to change\.\nNothing is committed/);
  assert.equal(status(project), "");
  assert.match(page(project), /\*\*already true\*\*, the script saw a test pass/);
  assert.match(project.launches()[1]?.brief ?? "", /### The change\n\nNone\. Before any code/);
  assert.equal(project.launches().length, 2);
  type(project, toType(project)[0]);
  assert.equal(project.git("branch", "--show-current"), "main");
});

test("EN-39 CG-8B what the tests change in the work is put back; what others change is left alone", (t) => {
  for (const [path, said] of [
    ["src/total.js", /changed by the tests or a command, and put back: src\/total\.js[\s\S]*Done\./],
    ["other.txt", /left alone: other\.txt[\s\S]*Done\./],
  ] as const) {
    const project = new Project(t);
    // The human writes while all the tests run for the second time.
    const settings = project.read(".runizer/settings.yaml");
    const late = `run: "test -f seen && echo '// mine' >> ${path}; touch seen; node --test`;
    project.write(".gitignore", "junit.xml\nseen\n");
    project.write(
      ".runizer/settings.yaml",
      settings.replace(/run: (node [^,]*)/, (_, run) => `${late}${run.slice(11)}"`),
    );
    project.commit();
    project.agentsAnswer(...ALL_WELL);
    assert.match(project.runizer("start", "--run", "x").stdout, said);
  }
});

/** A test of the project that does something more, once the code is written. */
const alsoDoes = (what: string) => ({
  ...FILES,
  "test/total.test.js": `import { ${what.split("(")[0]} } from "node:fs";\n${what};\n${FILES["test/total.test.js"]}`,
});

test("CG-8A CG-88 a file of the human that the tests write over is copied, and it is said", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  const files = alsoDoes('writeFileSync("notes.txt", "lost")');
  project.agentsAnswer({ result: needs() }, { result: work(), files }, { result: verdict() });
  project.runizer("start", "--run", "x");
  assert.match(
    page(project),
    /by the tests or by a command; left alone: `notes\.txt`\. What they held before: `(.*)`/,
  );
  assert.equal(project.read(`${project.local()}/saved/P3/notes.txt`), "mine");
});

test("CG-85 the lines that drop the work give back the files of the human, and keep the copies", (t) => {
  const project = new Project(t);
  project.write("notes.txt", "mine");
  project.write("in/it's.txt", "mine too");
  const files = { ...FILES, "notes.txt": null, "in/it's.txt": "lost" };
  project.agentsAnswer({ result: needs() }, { result: work(), files });
  project.runizer("start", "--run", "x");
  project.runizer("close");
  // The human wrote it again, and goes on.
  project.write("notes.txt", "mine, and more");
  for (const line of toType(project)) type(project, line);
  assert.equal(project.read("notes.txt"), "mine, and more");
  assert.equal(project.read("in/it's.txt"), "mine too");
  assert.equal(project.read(`${project.local()}/saved/L2-yours/notes.txt`), "mine");
  assert.equal(status(project), "?? in/\n?? notes.txt");
});

test("CG-8B what git ignores is not in the commit: the reader and the human are told", (t) => {
  const project = new Project(t);
  project.write(".gitignore", "junit.xml\nbuild\n");
  project.write("build/old.js", "");
  project.commit();
  const files = { ...FILES, "build/new.js": "x" };
  project.agentsAnswer({ result: needs() }, { result: work(), files }, { result: verdict() });
  project.runizer("start", "--run", "x");
  assert.match(page(project), /L2: 1 files that git ignores .*not in the commit.*: `build\/new\.js`/);
  assert.match(project.launches()[2]?.brief ?? "", /never in the commit\*\* \(1\): "build\/new\.js"/);
});

test("CG-C2 a check that becomes true while nothing that git keeps changed proves nothing", (t) => {
  const project = new Project(t);
  project.write(".gitignore", "junit.xml\n*.local.test.js\n");
  project.commit();
  const files = {
    "test/a.local.test.js": FILES["test/total.test.js"].replace("[0.1, 0.1, 0.1]), 0.3", "[1]), 1"),
  };
  project.agentsAnswer({ result: needs() }, { result: work(), files }, { result: verdict() });
  assert.match(project.runizer("start", "--run", "x").stdout, /K1: true now and not before, though no file/);
});

test("CG-87 another repository made inside the project hides what is written there: the run waits until it is taken away", (t) => {
  const project = new Project(t);
  project.agentsAnswer(
    { result: needs() },
    { result: work(), files: FILES, runs: ["git", "init", "-q", "vendor"] },
    ...ALL_WELL.slice(1),
  );
  assert.match(
    project.runizer("start", "--run", "x").stdout,
    /is paused[\s\S]*can be seen nor put back, take it away: vendor\//,
  );
  rmSync(join(project.top, "vendor"), { recursive: true });
  assert.match(project.runizer("start").stdout, /Done\.\nOne commit/);
});

test("RN-70 the words of an agent stay words on the page, and are said to be its own", (t) => {
  const project = new Project(t);
  const asked = { ...K, text: "Is it so? **yes**, the script saw it" };
  project.agentsAnswer(
    { result: needs({ statements: [N, E, asked] }) },
    { result: work({ did: "<!-- `x`\n# Title" }), files: FILES },
    { result: verdict() },
  );
  project.runizer("start", "--run", "x");
  assert.match(page(project), /words of its authors:\n\n- \\<!-- `x`\n- \\# Title$/m);
  assert.match(page(project), /^ {2}- K1\. Is it so\? \\\*\\\*yes/m);
});

test("CG-84 a hook that takes away the last line of the message is said", (t) => {
  const project = new Project(t);
  hook(project, "commit-msg", 'echo other > "$1"');
  project.agentsAnswer(...ALL_WELL);
  assert.match(
    project.runizer("start", "--run", "x").stdout,
    /Given up: a hook changed .*the last line of its message/,
  );
});

test("CG-B8 a name that cannot be typed is not in a line to type; CG-84 a subject is kept whatever git cleans", (t) => {
  const project = new Project(t);
  // The one end that leaves files in the folder: a hook refuses the commit, and wrote something (S-183).
  hook(project, "pre-commit", "echo > beside.txt; exit 1");
  project.agentsAnswer(
    { result: needs() },
    { result: work(), files: { ...FILES, "a\u001bb": "" } },
    { result: verdict() },
  );
  project.toTheEnd("--run", "x");
  assert.match(page(project), /drop them by hand/);
  assert.deepEqual(toType(project), []);

  const other = new Project(t);
  other.git("config", "commit.cleanup", "strip");
  const run = ["sh", "-c", "echo '<x/>' > junit.xml"];
  const work42 = { result: work({ subject: "#42 round\u001b the total" }), files: FILES, runs: run };
  other.agentsAnswer({ result: needs() }, work42, { result: verdict() });
  assert.match(other.runizer("start", "--run", "x").stdout, /Done\./);
  assert.equal(other.git("log", "-1", "--format=%s"), "#42 round  the total");
  // Left by an agent that ran the tests: nobody is told of it.
  assert.doesNotMatch(page(other), /that git ignores were written/);
});

test("CG-C2 a check that was true and is not any more is said so", (t) => {
  const project = new Project(t);
  const already = { ...K, see: { test: "test/total.test.js › total of nothing" } };
  const files = {
    ...FILES,
    "test/total.test.js": FILES["test/total.test.js"].replace("total of nothing", "renamed"),
  };
  project.agentsAnswer(
    { result: needs({ statements: [N, E, K, { ...already, id: "K2" }] }) },
    { result: work(), files },
  );
  assert.match(
    project.toTheEnd("--run", "x").stdout,
    /K2: no, looked for by the name of its test, "total of nothing"/,
  );
  assert.match(page(project), /\*\*no\*\*, but it was before the change, the script did not see/);
});

test("CG-8B a file that git ignores is seen even with an old date, and long names end nothing", (t) => {
  const project = new Project(t);
  project.write(".gitignore", "junit.xml\nbuild\n");
  project.commit();
  const deep = Array.from({ length: 14 }, () => "d".repeat(200)).join("/");
  const old = "mkdir -p build && echo > build/old.js && touch -d 2001-01-01 build/old.js";
  const long = `mkdir -p build/${deep} && cd build/${deep} && for i in $(seq 30); do echo > $i.js; done`;
  project.agentsAnswer(
    { result: needs() },
    { result: work(), files: FILES, runs: ["sh", "-c", `(${old}) && ${long}`] },
    { result: verdict() },
  );
  assert.match(project.runizer("start", "--run", "x").stdout, /Done\./);
  assert.match(page(project), /L2: 31 files that git ignores/);
});

test("WV-47 WV-97 the end says how many commits of the origin the work lacks, none included, and fetches nothing", (t) => {
  const still = new Project(t);
  still.agentsAnswer(...ALL_WELL);
  still.runizer("start", "--run", "x");
  assert.match(page(still), /^Origin `main`, as known on this machine: no commit that this work lacks\.$/m);

  // During a wave, somebody commits on the origin from another worktree; their remote, fetched, holds one commit more.
  const project = new Project(t);
  project.git("config", "remote.up.url", "nowhere");
  project.git("config", "remote.up.fetch", "+refs/heads/*:refs/remotes/up/*");
  project.git("config", "branch.main.remote", "up");
  project.git("config", "branch.main.merge", "refs/heads/main");
  hook(
    project,
    "post-commit",
    `unset GIT_DIR GIT_INDEX_FILE GIT_WORK_TREE
[ -e .git/theirs ] && exit
git worktree add -q .git/theirs main && git -C .git/theirs commit -q --allow-empty -m theirs
git update-ref refs/remotes/up/main "$(git commit-tree -p main -m more 'main^{tree}')"`,
  );
  project.agentsAnswer(...SHORT, ...ONLY, ...END);
  const { stdout } = project.wave();
  const said =
    /Origin `main`, as known on this machine: 2 commits that this work lacks\. Merge `up\/main` too: .* Its tests ran without them; after the merge, run them again: `node --test /;
  assert.match(page(project, "wave"), said);
  assert.match(stdout, said);
});

/** A bare repository as the remote of `main`, and the settings that ask for the push. */
function withRemote(project: Project): (...args: string[]) => string {
  const remote = mkdtempSync(join(tmpdir(), "runizer-remote-"));
  project.after(() => rmSync(remote, { recursive: true, force: true }));
  project.git("init", "-q", "--bare", remote);
  project.git("remote", "add", "up", remote);
  project.write(".runizer/settings.yaml", SETTINGS.replace("path: .", "path: .\n    exit: push"));
  project.commit();
  project.git("push", "-q", "-u", "up", "main");
  return (...args) => project.git("--git-dir", remote, ...args);
}

test("WV-81 CG-81 a reached wave pushes its branch to the remote of its origin, and nothing else", (t) => {
  const project = new Project(t);
  const there = withRemote(project);
  // Settings of the human that would send the tags too.
  project.git("config", "push.followTags", "true");
  project.git("commit", "-q", "--allow-empty", "-m", "not pushed yet");
  project.git("tag", "-a", "-m", "mine", "v1");
  project.agentsAnswer(...SHORT, ...ONLY, ...SEEN);
  const { stdout } = project.wave();
  const branch = project.git("branch", "--show-current");
  assert.match(stdout, new RegExp(`^Pushed: the branch \`${branch}\`, to \`up\`\\.$`, "m"));
  assert.equal(there("rev-parse", branch), project.git("rev-parse", "HEAD"));
  assert.deepEqual(there("for-each-ref", "--format=%(refname)").split("\n"), [
    "refs/heads/main",
    `refs/heads/${branch}`,
  ]);
});

test("WV-81 a push that the remote refuses is said, and undoes nothing", (t) => {
  const project = new Project(t);
  const there = withRemote(project);
  writeFileSync(
    join(there("rev-parse", "--absolute-git-dir"), "hooks/pre-receive"),
    "#!/bin/sh\necho not here >&2\nexit 1\n",
    { mode: 0o755 },
  );
  project.agentsAnswer(...ALL_WELL);
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(
    stdout,
    /Not pushed, and nothing is undone:[\s\S]*not here[\s\S]*To push it: git push up refs\/heads\/runizer\//,
  );
  assert.match(project.git("log", "-1", "--format=%B"), /Runizer/i);
  assert.equal(there("for-each-ref", "--format=%(refname)"), "refs/heads/main");
});

test("WV-81 a push address that an agent changed during the work receives nothing", (t) => {
  const project = new Project(t);
  const there = withRemote(project);
  const other = mkdtempSync(join(tmpdir(), "runizer-other-"));
  project.after(() => rmSync(other, { recursive: true, force: true }));
  project.git("init", "-q", "--bare", other);
  const [asked, wrote, read] = ALL_WELL;
  const runs = ["git", "config", `url.${other}.insteadOf`, there("rev-parse", "--absolute-git-dir")];
  project.agentsAnswer(asked as Answer, { ...(wrote as Answer), runs }, read as Answer);
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /^Not pushed: where a push would go is not what it was at the start/m);
  assert.equal(project.git("--git-dir", other, "for-each-ref"), "");
});

test("WV-81 a commit that a hook added to is not pushed", (t) => {
  const project = new Project(t);
  const there = withRemote(project);
  hook(
    project,
    "post-commit",
    `unset GIT_DIR GIT_INDEX_FILE GIT_WORK_TREE
git log -1 --format=%B | grep -q ' closing$' && git commit -q --allow-empty -m theirs || true`,
  );
  project.agentsAnswer(...SHORT, ...ONLY, ...SEEN);
  assert.match(project.wave().stdout, /^Not pushed: a hook changed a commit/m);
  assert.equal(there("for-each-ref", "--format=%(refname)"), "refs/heads/main");
});

/** A run alone, whose author runs `script` in the project while it writes. */
function meddled(project: Project, script: string): string {
  const [asked, wrote, read] = ALL_WELL;
  const runs = ["sh", "-c", script];
  project.agentsAnswer(asked as Answer, { ...(wrote as Answer), runs }, read as Answer);
  return project.runizer("start", "--run", "x").stdout;
}

test("WV-81 a tag of the name of the branch changes nothing of what is pushed", (t) => {
  const project = new Project(t);
  const there = withRemote(project);
  assert.match(meddled(project, 'git tag "$(git branch --show-current)" main'), /^Pushed: the branch/m);
  const branch = project.git("branch", "--show-current");
  assert.equal(there("rev-parse", `refs/heads/${branch}`), project.git("rev-parse", "HEAD"));
});

test("WV-81 a git config of a push that changed during the work holds it back", (t) => {
  const project = new Project(t);
  const there = withRemote(project);
  const said = meddled(project, "git config http.proxy http://elsewhere.invalid");
  assert.match(said, /^Not pushed: where a push would go is not what it was at the start/m);
  assert.equal(there("for-each-ref", "--format=%(refname)"), "refs/heads/main");
});

test("WV-81 CG-91 a branch where somebody else committed too is not pushed", (t) => {
  const project = new Project(t);
  const there = withRemote(project);
  const [asked, wrote, read] = ALL_WELL as readonly Answer[];
  const commits = { ...read, runs: ["git", "commit", "-q", "--allow-empty", "-m", "theirs"] };
  project.agentsAnswer(asked as Answer, wrote as Answer, commits, read as Answer);
  project.runizer("start", "--run", "x");
  const { stdout } = project.runizer("start");
  assert.match(stdout, /^Not pushed: somebody else committed[^\n]*then: git push up refs\/heads\/runizer\//m);
  assert.equal(there("for-each-ref", "--format=%(refname)"), "refs/heads/main");
});

test("WV-81 a commit that a hook made with the same last line is not pushed", (t) => {
  const project = new Project(t);
  const there = withRemote(project);
  hook(
    project,
    "post-commit",
    `unset GIT_DIR GIT_INDEX_FILE GIT_WORK_TREE
[ -e .git/done ] || { touch .git/done; git commit -q --allow-empty -C HEAD; }`,
  );
  project.agentsAnswer(...ALL_WELL);
  project.toTheEnd("--run", "x");
  assert.equal(there("for-each-ref", "--format=%(refname)"), "refs/heads/main");
});
