// Somebody else commits on the branch of the work (CG-91): their commit stays as it is, and what was verified is again.
import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import { hook, page, toType, type } from "../tools/ends.ts";
import { Project } from "../tools/project.ts";
import { ALL_WELL, askAt, FILES, NEED, work } from "../tools/results.ts";

const [ASKED, WROTE, READ] = ALL_WELL;
const NO_RIGHT = { words: "I may not", refused: [{ tool_name: "Bash", tool_input: { command: "make" } }] };
const KILLS = "kill -9 $(sed 's/.*\"pid\":\\([0-9]*\\).*/\\1/' .runizer/local/lock)";
const HUMAN = "git -c user.name=Human -c user.email=human@example.invalid";
const MINE = "// mine";
/** The human adds a line to this file, and commits it alone. */
const commits = (path: string) =>
  `echo '${MINE}' >> ${path} && ${HUMAN} commit -q -m "mine: ${path}" --only ${path}`;
const typed = (project: Project, line: string) => project.git("-c", `alias.typed=!${line}`, "typed");
const start = (project: Project) => project.runizer("start").stdout;
const begun = (t: TestContext, ...answers: Parameters<Project["agentsAnswer"]>) => {
  const project = new Project(t);
  project.write("README.md", "The shop\n");
  project.write("src/total.js", FILES["src/total.js"]);
  project.commit();
  project.agentsAnswer(...answers);
  return project;
};
const begins = (project: Project) => project.runizer("start", "--run", NEED).stdout;
const passes = (project: Project) => project.journal().filter((one) => one.kind === "tests-ended").length;
/** Who committed what, the last commit first. */
const log = (project: Project) => project.git("log", "--format=%an", "main..HEAD").split("\n");
const CHANGED = { ...FILES, "src/total.js": `${FILES["src/total.js"]}// by the agent\n` };
const CODE = { ...WROTE, files: CHANGED };
/** The line of the human is in their commit, in those after it, and in the folder. */
function staysIn(project: Project, path: string) {
  for (const text of [project.git("show", `HEAD:${path}`), project.read(path)])
    assert.match(text, /\/\/ mine/, path);
  assert.deepEqual(log(project).slice(1), ["Human"]);
}

test("CG-91 CG-8B EN-35 a file of the work committed by the human during a pause: taken as it is, tested again, and our commit, once cut, is made on it", (t) => {
  const project = begun(t, ASKED ?? {}, CODE, NO_RIGHT, READ ?? {});
  hook(project, "pre-commit", `test -e .git/once || { touch .git/once; ${KILLS}; sleep 1; }`);
  begins(project);
  const before = passes(project);
  typed(project, commits("src/total.js").replace("commit", "commit --no-verify"));
  assert.match(start(project), /committed by somebody else on this branch[^\n]* mine: /);
  assert.ok(passes(project) > before);
  typed(project, "rm -f .git/index.lock");
  assert.match(start(project), /Done\.\nOne commit/);
  staysIn(project, "src/total.js");
  assert.match(page(project), /Committed by somebody else on this branch/);
  assert.equal(project.status(), "");
});

test("CG-91 CG-80 committed while an agent works, it stops the work, that names it; the next start takes it, and puts nothing of it back", (t) => {
  const path = "README.md";
  const reads = { ...READ, runs: ["sh", "-c", commits(path)] };
  const project = begun(t, ASKED ?? {}, CODE, reads, READ ?? {}, READ ?? {});
  assert.match(
    begins(project),
    /is paused[\s\S]*if this commit is right: [^\n]*Its files: README\.md\. [^\n]* mine: /,
  );
  assert.match(start(project), /Done\.\nOne commit/);
  staysIn(project, path);
});

/** The line that the pause gives is typed as it is. */
function putsRight(project: Project) {
  const said = start(project);
  const line = /git branch mine-\w+ && git reset --soft \w+/.exec(said)?.[0];
  assert.ok(line, said);
  typed(project, line);
  return line.split(" ")[2];
}

test("CG-91 CG-90 committed after a cut, the line to type loses nothing: what was cut is undone, and the commit waits on its branch", (t) => {
  const path = "src/total.js";
  const cut = { ...CODE, runs: ["sh", "-c", KILLS] };
  const project = begun(t, ASKED ?? {}, cut, CODE, READ ?? {}, READ ?? {});
  begins(project);
  typed(project, commits(path));
  const kept = putsRight(project);
  assert.match(start(project), /Done\.\nOne commit/);
  assert.match(project.git("show", `${kept}:${path}`), /mine/);
  assert.doesNotMatch(project.read(path), /mine/);
  assert.equal(project.status(), "");
});

test("CG-91 WV-51 all that is there committed by the human during a question, then given up: nothing of it goes, and the line to type does not drop it", (t) => {
  const handed = { result: { ...work(), outcome: "handed-back", reason: "x" }, files: CHANGED };
  const project = begun(t, ASKED ?? {}, handed, { result: askAt("code") });
  begins(project);
  typed(project, `${HUMAN} commit -q -a -m all`);
  project.answer("give-up");
  for (const text of [project.read("src/total.js"), project.git("show", "HEAD:src/total.js")])
    assert.match(text, /by the agent/);
  assert.doesNotMatch(project.git("status", "--porcelain"), /total.js/);
  for (const line of toType(project)) assert.throws(() => type(project, line), /not fully merged/);
});
