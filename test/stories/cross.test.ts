// A work is stopped at some moment, the human does something in the folder, then goes on or closes: whatever the two, nothing of
// theirs is lost, nothing is committed unsaid, nothing is made twice (CG-88 to CG-93).
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { type TestContext, test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { Project } from "../tools/project.ts";
import { ALL_WELL, NEED } from "../tools/results.ts";

const MINE = "// mine\n";
const WORK = "src/total.js";

const append = (p: Project, path: string) => p.write(path, (p.has(path) ? p.read(path) : "") + MINE);
/** `file`: where the words of the human are, when the action writes some. */
const HUMAN: Readonly<Record<string, { readonly file?: string; act(p: Project): void }>> = {
  nothing: { act: () => undefined },
  "edits a file of the work": { file: WORK, act: (p) => append(p, WORK) },
  "edits another file": { file: "README.md", act: (p) => append(p, "README.md") },
  "adds a file": { file: "notes.txt", act: (p) => append(p, "notes.txt") },
  "removes a file of the work": { act: (p) => rmSync(join(p.top, WORK), { force: true }) },
  "writes beside the journal": {
    file: "mine.md",
    act: (p) => {
      const [run] = p.runs();
      if (run) p.write(`${run}/mine.md`, MINE);
    },
  },
  "stages on another branch": {
    file: "README.md",
    act: (p) => {
      p.git("switch", "-q", "-c", "elsewhere");
      append(p, "README.md");
      p.git("add", "README.md");
    },
  },
};

function prepared(t: TestContext, at: string) {
  const project = new Project(t);
  project.write("README.md", "The shop\n");
  project.commit();
  project.agentsAnswer(...ALL_WELL);
  const folder = mkdtempSync(join(tmpdir(), "runizer-cross-"));
  t.after(() => rmSync(folder, { recursive: true }));
  writeFileSync(join(folder, "asked.json"), JSON.stringify([at]));
  Object.assign(project.env, {
    STOPS: folder,
    FALSE_CLAUDE_AGAIN: "yes",
    NODE_OPTIONS: `--import ${resolve("test/tools/kill.ts")}`,
  });
  return { project, folder };
}

async function typed(project: Project, ...args: string[]) {
  const child = project.runizerLeft(...args);
  let said = "";
  for (const stream of [child.stdout, child.stderr])
    stream.setEncoding("utf8").on("data", (part) => (said += part));
  await once(child, "close");
  return said;
}

/** Everywhere the words of the human could be: the folder, the copies, and what git keeps. */
function found(p: Project, path: string): boolean {
  const name = path.split("/").at(-1) ?? path;
  const under = readdirSync(p.top, { recursive: true, encoding: "utf8" }).filter((one) => one.endsWith(name));
  const there = under.some(
    (one) => !one.startsWith(".git/") && readFileSync(join(p.top, one), "utf8").includes(MINE),
  );
  return there || p.git("log", "--all", "-p", "--", `:(glob)**/${name}`).includes(MINE.trim());
}

/** What the program that was killed had started goes on for a moment, and would write over the human. */
async function quiet(folder: string) {
  const bears = (pid: string) => {
    try {
      return readFileSync(`/proc/${pid}/environ`, "utf8").includes(`STOPS=${folder}\0`);
    } catch {
      return false;
    }
  };
  while (readdirSync("/proc").some(bears)) await wait(50);
}

async function crossed(t: TestContext, at: string, who: string, command: "start" | "close") {
  const { project, folder } = prepared(t, at);
  const human = HUMAN[who];
  let said = await typed(project, "start", "--run", NEED);
  const [run] = project.runs();
  const journal = `${run}/journal.jsonl`;
  assert.ok(project.held() && run && project.has(journal), `no stop to cross: ${said}`);
  await quiet(folder);
  const before = Date.now() / 1000 - 600;
  utimesSync(join(project.top, ".runizer/local/lock"), before, before);
  const branch = project.git("branch", "--show-current");
  human?.act(project);
  const away = project.git("branch", "--show-current") !== branch;
  const index = away ? project.git("diff", "--cached") : "";
  said = "";
  for (let times = 0; times < 6 && project.held(); times += 1) {
    // Typed elsewhere, it is not taken: it is typed again once back.
    said += await typed(project, times === 0 || (away && times === 1) ? command : "start");
    if (away && times === 0) {
      assert.equal(project.git("diff", "--cached"), index, said);
      project.git("stash", "push", "-q");
      project.git("switch", "-q", branch);
      project.git("stash", "pop", "-q");
    }
    if (/is over, and left its files|The line on its page/.test(said)) break;
  }
  assert.ok(
    !project.held() || /is over|The line on its page|waits for an answer|Given up: /.test(said),
    `not over: ${said}`,
  );
  const ours = project.git("log", "--format=%s", "main..HEAD").split("\n").filter(Boolean);
  assert.ok(ours.length <= 1, `${ours}\n${said}`);
  const file = human?.file;
  if (!file) return;
  const name = file.split("/").at(-1) ?? file;
  const committed =
    ours.length > 0 &&
    project.git("log", "-p", "main..HEAD", "--", `:(glob)**/${name}`).includes(MINE.trim());
  if (file === WORK) {
    // Named, it is the work's, which may write it again (CG-90); unsaid, it is neither lost nor committed.
    const named = /taken in the work: [^\n]*src\/total\.js/.test(said);
    assert.ok(named || (found(project, file) && !committed), `lost or slipped in: ${file}\n${said}`);
    return;
  }
  assert.ok(!committed, `committed: ${file}\n${said}`);
  // Beside the journal, it is moved aside; elsewhere, it stays where it was (CG-88).
  const kept =
    file === "mine.md" ? found(project, file) : project.has(file) && project.read(file).includes(MINE);
  assert.ok(kept, `lost: ${file}\n${said}`);
}

/**
 * Where a program or the commit is at work, and some of the writes between: a moment of each kind (`kill.ts`).
 * Twice the same: at the second one, that of the code.
 */
const PLACES = [
  "during claude -p then during claude -p",
  "during sh",
  "before git symbolic-ref",
  "before git commit",
  "during git commit",
  "^line state",
  "^line launch-ended then ^line launch-ended",
  "^line accepted then ^line accepted",
];

test("CG-88 CG-89 CG-90 CG-91 whenever it stops and whatever the human does then, nothing of theirs is lost or slipped in", {
  concurrency: 2,
}, async (t) => {
  const whos = Object.keys(HUMAN);
  // Each place with two things that the human does, and each of these at two places or more.
  await Promise.all(
    Array.from({ length: PLACES.length * 2 }, (_, i) => {
      const at = PLACES[i % PLACES.length] ?? "";
      const who = whos[(i + 3 * Math.floor(i / PLACES.length)) % whos.length] ?? "nothing";
      const command = i % 3 === 0 ? ("close" as const) : ("start" as const);
      return t.test(`${at}: the human ${who}, then ${command}`, (one) => crossed(one, at, who, command));
    }),
  );
});
