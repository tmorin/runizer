import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { type TestContext, test } from "node:test";
import { hook } from "../tools/ends.ts";
import type { Answer } from "../tools/false-claude.ts";
import { Project } from "../tools/project.ts";
import { ALL_WELL, ASK, FILES, NEED, retry, task, verdict, work } from "../tools/results.ts";
import { END, FOUND, HIDDEN, ONLY, ROADMAP, run, SEEN, SHORT } from "../tools/wave.ts";

interface Game {
  readonly form: readonly string[];
  readonly answers: readonly Answer[];
  /** What its page says, so that a game that goes nowhere is seen. */
  readonly page: string;
  readonly ends: RegExp;
  /** What the human answers, one question after the other: the last one again if there are more. */
  readonly said?: readonly string[];
  /** Typed once the work is paused, instead of `start`; again, if it was cut before it was written. */
  readonly closed?: boolean;
  readonly prepare?: (project: Project) => void;
  /**
   * The moments where it is stopped, one after the other, in one same play (`kill.ts`): one for each thing that may
   * be left on the disk since the last line. What is between two lines alone is replayed without a disk (`chance.test.ts`).
   */
  readonly cuts: readonly string[];
}

const [NEEDS, WORK, VERDICT] = ALL_WELL;
const LEARNS: Answer[] = [
  {
    result: {
      ...{ outcome: "done", reason: "", statements: [], question: null },
      fields: {
        operations: [
          {
            ...{ id: "P1", do: "add", family: "architecture", type: "Fact", title: "One file" },
            ...{ description: "Read first.", text: "One file holds the total." },
            sources: [{ resource: "repo:src/total.js", quote: "export const total" }],
          },
        ],
      },
    },
  },
  { result: verdict({ fields: { harmless: [] } }) },
];
/** The tests write a file that git follows, and an agent that may write nothing does: both are put back. */
const REWRITES = {
  prepare: (project: Project) => {
    project.write("seen.txt", "0\n");
    const settings = project.read(".runizer/settings.yaml");
    project.write(".runizer/settings.yaml", settings.replace(/run: ([^,]*)/, 'run: "echo 1 > seen.txt; $1"'));
    project.commit();
    project.write("notes.txt", "mine");
  },
  answers: [
    { ...NEEDS, files: { "src/total.js": "broken", "left.txt": "x" } },
    { ...WORK, files: { ...WORK?.files, "made/by.log": "x" }, unnamed: ["made/by.log"] },
    VERDICT,
    ...LEARNS,
  ] as Answer[],
};
const HANDED_BACK = { result: { ...work(), outcome: "handed-back", reason: "it cannot be made" } };
const ASKS = [
  ONLY[0],
  { ...HANDED_BACK, files: { "src/three.js": "x", "src/total.js": "x" } },
  { result: ASK },
];
/** Writes its work, then lacks a right. */
const LACKS = {
  files: WORK?.files,
  words: "I may not",
  refused: [{ tool_name: "Bash", tool_input: { command: "make" } }],
};
const GAMES: Readonly<Record<string, Game>> = {
  "a run that is closed once it is paused": {
    form: ["--run"],
    page: "result.md",
    ends: /closed by the human/,
    closed: true,
    answers: [NEEDS, LACKS, LACKS, LACKS] as Answer[],
    cuts: ["pause during claude -p", "before git update-ref"],
  },
  "a small run that learns": {
    form: ["--run"],
    page: "result.md",
    ends: /^\*\*Done[\s\S]*`architecture\/one-file`: added/m,
    ...REWRITES,
    cuts: [
      "^line created",
      "during sh",
      "^writeFileSync (?!.*saved/).*/seen\\.txt$",
      "^half resumed",
      "linkSync .*/lock$",
      "during claude -p",
      "^writeFileSync (?!.*saved/).*/src/total\\.js$",
      "^line accepted",
      "before git symbolic-ref",
      "^line state",
      "^line launch-ended",
      "^rmSync (?!.*saved/).*/made/by\\.log$",
      "^renameSync .*knowledge/architecture/",
      "^line knowledge-changed",
      "before git commit",
      "during git commit",
      "restore\\.over$ then rmSync .*/lock$",
    ],
  },
  "a commit that a hook refuses": {
    form: ["--run"],
    page: "result.md",
    ends: /the project refuses the commit/,
    answers: [
      ...[...ALL_WELL, { result: retry("code") }],
      ...[
        { result: task(), files: { "src/total.js": `${FILES["src/total.js"]}// repaired\n` } },
        { result: verdict() },
      ],
    ],
    // Refused, then refused with something written: the end that leaves files in the folder.
    prepare: (project) =>
      hook(project, "pre-commit", "grep -q repaired src/total.js && echo x > beside.txt; exit 1"),
    cuts: [
      "during git commit",
      "^line state run running then ^line launch-started",
      "^line state run given-up",
      "renameSync .*restore\\.over$",
    ],
  },
  "a wave that is done": {
    form: [],
    page: "wave.md",
    ends: /^\*\*Closed, objective reached/m,
    answers: [...ROADMAP, ...run("one"), ...run("two"), ...run("three"), ...END],
    cuts: [
      "during git commit then before git reset",
      "^line state run running",
      "^line state wave closed then renameSync .*/wave\\.md$",
      "before git commit",
      "during git commit",
    ],
  },
  "a wave where a run waits for another": {
    form: [],
    page: "wave.md",
    ends: /^\*\*Closed, objective reached[\s\S]*fix1 added/m,
    prepare: (project) => {
      project.write(HIDDEN.path, HIDDEN.text);
      project.commit();
    },
    answers: [...FOUND, ...END],
    cuts: [
      "^line set-aside",
      "during claude -p",
      "^writeFileSync (?!.*saved/).*/src/two\\.js$",
      "^line taken-again",
    ],
  },
  "a wave whose run asks twice, and is given up": {
    form: [],
    said: ["a", "give-up"],
    page: "wave.md",
    ends: /r01 was given up[\s\S]*objective/,
    answers: [...SHORT, ...[...ASKS, ...ASKS], ...SEEN],
    cuts: [
      "^line resumed",
      "before git update-ref",
      "^writeFileSync (?!.*saved/).*/src/total\\.js$",
      "^line noted",
      "renameSync .*restore\\.over$",
    ],
  },
};

/** Types `start` again until the work is over, as a human would. */
async function played(
  project: Project,
  folder: string,
  { form, said: options = ["give-up"], closed }: Game,
  at: readonly string[],
) {
  writeFileSync(join(folder, "asked.json"), JSON.stringify(at));
  let said = "";
  let asked = "";
  let closing = false;
  for (let times = 1; times <= 40; times += 1) {
    const begun = project.runs().length > 0 || project.held() !== null;
    const child: ReturnType<Project["runizerLeft"]> = asked
      ? project.runizerLeft("answer", asked, options[Number(asked.slice(2)) - 1] ?? "give-up")
      : closing
        ? project.runizerLeft("close")
        : project.runizerLeft("start", ...(begun ? [] : [...form, NEED]));
    child.stdout.setEncoding("utf8").on("data", (part) => {
      said += part;
    });
    child.stderr.setEncoding("utf8").on("data", (part) => {
      said += part;
    });
    let last = "";
    child.stdout.on("data", (part) => {
      last += part;
    });
    const [exit] = await once(child, "close");
    asked = / waits for an answer, [\s\S]*^(q-\d+): /m.exec(last)?.[1] ?? "";
    if (asked) continue;
    if (exit === 0 && / is paused /.test(last)) {
      // Closed once it has stopped by itself: a pause of the game is gone on with, as any other.
      closing = closed === true && !/paused, as asked/.test(last);
      continue;
    }
    closing = false;
    if (exit === 0) return said;
    // Cut before the first line, or just after the last one: there is nothing to go on with.
    if (exit === 2 && /Nothing to go on with/.test(said) && project.runs().length > 0) return said;
    assert.ok([2, 4].includes(exit), `${exit}: ${said}`);
  }
  throw new Error(`still not over: ${said}`);
}

/** What must be the same, whatever the stops. */
function endOf(project: Project) {
  const git = (...args: string[]) => project.git(...args);
  const [folder = ""] = project.runs();
  const id = folder.split("/").at(-1) ?? "";
  const journal = project.journal();
  const accepted = journal.filter((one) => one.kind === "accepted").map((one) => one["activity"]);
  const states = journal
    .filter((one) => one.kind === "state")
    .map(({ of, run: name, to, phase, step, why }) => [of, name, to, phase, step, why].join(" "));
  const text = {
    commits: git("log", "--format=%s", "main..HEAD"),
    files: git("ls-tree", "-r", "HEAD", "--", "src", "test", "seen.txt"),
    kept: git("ls-tree", "-r", "--name-only", "HEAD", "--", ".runizer/waves"),
    status: git("status", "--porcelain"),
    refs: git("for-each-ref", "--format=%(refname)"),
    held: project.held() !== null,
    restore: existsSync(join(project.top, ".runizer/local/restore")),
    defect: existsSync(join(project.top, project.local(), "defect.txt")),
    disk: execFileSync("sh", ["-c", "cat src/* test/* notes.txt 2>/dev/null; ls . src test"], {
      cwd: project.top,
      encoding: "utf8",
    }),
    accepted,
    states,
  };
  return JSON.parse(JSON.stringify(text).replaceAll(id, "ID"));
}

function prepared(t: TestContext, game: Game) {
  const project = new Project(t);
  const folder = mkdtempSync(join(tmpdir(), "runizer-stops-"));
  t.after(() => rmSync(folder, { recursive: true }));
  game.prepare?.(project);
  project.agentsAnswer(...game.answers);
  Object.assign(project.env, {
    STOPS: folder,
    FALSE_CLAUDE_AGAIN: "yes",
    NODE_OPTIONS: `--import ${resolve("test/tools/kill.ts")}`,
  });
  return { project, folder };
}

for (const [name, game] of Object.entries(GAMES))
  test(`DR-12 EN-32 ${name}, killed or paused at each kind of moment: the same end`, async (t) => {
    const whole = prepared(t, game);
    const stopped = prepared(t, game);
    const [, said] = await Promise.all([
      played(whole.project, whole.folder, game, []),
      played(stopped.project, stopped.folder, game, game.cuts),
    ]);
    for (const { project } of [whole, stopped])
      assert.match(project.read(`${project.runs()[0]}/${game.page}`), game.ends);
    // A moment that never came is a moment that is not tried.
    assert.deepEqual(JSON.parse(readFileSync(join(stopped.folder, "asked.json"), "utf8")), [], said);
    assert.deepEqual(endOf(stopped.project), endOf(whole.project), said);
  });
