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
import { ALL_WELL, ASK, NEED, work } from "../tools/results.ts";
import { END, ROADMAP, run } from "../tools/wave.ts";

/** Each moment, one after the other: some minutes, at the end of each change (DR-12). Otherwise some of them, by chance. */
const EVERY = process.env["EVERY_STOP"] === "yes";
const AT_ONCE = 4;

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
}

const [NEEDS, WORK, VERDICT] = ALL_WELL;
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
  ] as Answer[],
};
const HANDED_BACK = { result: { ...work(), outcome: "handed-back", reason: "it cannot be made" } };
const ASKS = [
  run("one")[0],
  { ...HANDED_BACK, files: { "src/one.js": "x", "src/total.js": "x" } },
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
  },
  "a small run": { form: ["--run"], page: "result.md", ends: /^\*\*Done/m, ...REWRITES },
  "a commit that a hook refuses": {
    form: ["--run"],
    page: "result.md",
    ends: /the project refuses the commit/,
    answers: ALL_WELL,
    prepare: (project) => hook(project, "pre-commit", "echo x > src/total.js; exit 1"),
  },
  "a wave whose first run asks twice, and is given up": {
    form: [],
    said: ["a", "give-up"],
    page: "wave.md",
    ends: /r01 was given up[\s\S]*objective/,
    answers: [...ROADMAP, ...[...ASKS, ...ASKS], ...run("two"), ...run("three"), ...END],
  },
};

/** Somebody is elsewhere when the work goes on, then back: nothing is lost (CG-91). Nothing waits at a closing (WV-91). */
async function goesAway(project: Project) {
  const branch = project.git("branch", "--show-current");
  // As they are: the last line may be cut in its middle, and is promised in `next.json`.
  const texts = [`${project.runs()[0]}/journal.jsonl`, `${project.local()}/next.json`];
  const said = texts.map((one) => (project.has(one) ? project.read(one) : "")).join("");
  if (!branch || !project.held() || !/"kind"/.test(said) || /to\\?":\\?"closing/.test(said)) return;
  project.git("checkout", "-q", "--detach");
  const { stdout } = project.runizer("start");
  // It was over, but for its last files: nothing is left to look at in the project.
  // Or a pause was owed to an agent that had ended: writing it looks at nothing of the project.
  if (!/^(Done\.|Given up:)/m.test(stdout))
    assert.match(
      stdout,
      / is paused [\s\S]*(the project is now on no branch|does not let an agent)| waits for an answer, /,
    );
  project.git("checkout", "-q", branch);
}

/** Types `start` again until the work is over, as a human would. Returns how many times. `away`: once, after the first stop. */
async function played(
  project: Project,
  folder: string,
  { form, said: options = ["give-up"], closed }: Game,
  at: readonly number[],
  away = false,
) {
  writeFileSync(join(folder, "asked.json"), JSON.stringify(at));
  rmSync(join(folder, "seen"), { force: true });
  let said = "";
  let asked = "";
  let closing = false;
  for (let times = 1; times <= 8; times += 1) {
    if (times === 2 && away) await goesAway(project);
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
    if (exit === 0) return { times, said };
    // Cut before the first line, or just after the last one: there is nothing to go on with.
    if (exit === 2 && /Nothing to go on with/.test(said) && project.runs().length > 0) return { times, said };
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
  test(`DR-12 EN-32 ${name}, killed or paused at any moment: the same end`, {
    concurrency: AT_ONCE,
  }, async (t) => {
    const whole = prepared(t, game);
    await played(whole.project, whole.folder, game, []);
    const awaited = endOf(whole.project);
    assert.match(whole.project.read(`${whole.project.runs()[0]}/${game.page}`), game.ends);
    const moments = readFileSync(join(whole.folder, "seen"), "utf8").trim().split("\n");
    const by_chance = () => 1 + Math.floor(Math.random() * moments.length);
    const stops: { at: number[]; away?: boolean }[] = EVERY
      ? // A pause waits for the end of the action: less often is enough. Nor does all depend on where the project is.
        moments.flatMap((_, index) => [
          { at: [index + 1] },
          ...(index % 3 === 0 ? [{ at: [-index - 1] }] : []),
          ...(index % 3 === 1 ? [{ at: [index + 1], away: true }] : []),
        ])
      : [
          // Then a second one, while it goes on after the first.
          ...[1, -1, 1].map((how) => ({ at: [how * by_chance(), 1 + Math.floor(Math.random() * 60)] })),
          { at: [by_chance()], away: true },
        ];
    await Promise.all(
      stops.map(({ at, away }) =>
        t.test(
          `${at.join(", then ")}${away ? ", then away" : ""}: ${moments[Math.abs(at[0] ?? 1) - 1]}`,
          async (one) => {
            const { project, folder } = prepared(one, game);
            const { said } = await played(project, folder, game, at, away);
            assert.deepEqual(endOf(project), awaited, said);
          },
        ),
      ),
    );
  });
