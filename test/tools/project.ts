// A small project of git, thrown away after the test, and the program run in it as a human would.

import { execFileSync, type SpawnSyncReturns, spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import type { TestContext } from "node:test";
import { z } from "zod";
import type { Answer } from "./false-claude.ts";
import { NEED } from "./results.ts";

/** Or the one that `npm run test:package` has installed. */
export const PROGRAM = resolve(process.env["RUNIZER_PROGRAM"] ?? "src/cli/main.ts");
export const RUN =
  "node --test --test-isolation=none --test-reporter=junit --test-reporter-destination=junit.xml";
/** Here an agent works for as long as the tests last: by the clock, chance would say which are run. */
export const SETTINGS = `repos:
  main:
    path: .
    test: {run: ${RUN}, one: "${RUN} --test-name-pattern={test}", report: junit.xml, share: 100}
`;
const TEST = `import assert from "node:assert";
import { test } from "node:test";
import { total } from "../src/total.js";

test("total of nothing", () => assert.equal(total([]), 0));
test("total of one price", () => assert.equal(total([2]), 2));
`;

const said = z.looseObject({ fields: z.looseObject({ files_added: z.array(z.unknown()) }) });
/** An author who works well names the files that it changes. */
function named(answer: Answer): Answer {
  const { data } = said.safeParse(answer.result);
  if (!data) return answer;
  const those = Object.keys(answer.files ?? {}).filter((one) => !answer.unnamed?.includes(one));
  const files_added = [...data.fields.files_added, ...those.map((file) => ({ file, reason: "needed" }))];
  return { ...answer, result: { ...data, fields: { ...data.fields, files_added } } };
}

export class Project {
  readonly top: string;
  /** Replaces variables of the environment, for the programs run here. */
  readonly env: Record<string, string | undefined>;

  readonly #t: TestContext;

  constructor(t: TestContext) {
    this.#t = t;
    this.top = mkdtempSync(join(tmpdir(), "runizer-project-"));
    const home = mkdtempSync(join(tmpdir(), "runizer-home-"));
    t.after(() => {
      for (const folder of [this.top, home]) rmSync(folder, { recursive: true, force: true });
    });
    this.env = {
      PATH: [resolve("test/tools/harness"), dirname(process.execPath), "/usr/bin", "/bin"].join(delimiter),
      HOME: home,
      GIT_CONFIG_NOSYSTEM: "1",
      NODE_COMPILE_CACHE: join(tmpdir(), "runizer-compiled"),
    };
    this.git("init", "-q", "-b", "main");
    this.git("config", "user.name", "A Tester");
    this.git("config", "user.email", "tester@example.invalid");
    this.write(".runizer/settings.yaml", SETTINGS);
    this.write(".gitignore", "junit.xml\n");
    this.write(
      "src/total.js",
      "export const total = (prices) => prices.reduce((sum, price) => sum + price, 0);\n",
    );
    this.write("package.json", '{"type":"module"}\n');
    this.write("test/total.test.js", TEST);
    this.commit();
    this.agentsAnswer();
  }

  after(done: () => void): void {
    this.#t.after(done);
  }
  /** What the agents will answer, one launch after the other. */
  agentsAnswer(...answers: Answer[]): void {
    const folder = mkdtempSync(join(tmpdir(), "runizer-agents-"));
    this.#t.after(() => rmSync(folder, { recursive: true }));
    writeFileSync(join(folder, "answers.json"), JSON.stringify(answers.map(named)));
    this.env["FALSE_CLAUDE"] = folder;
  }
  /** What each launch received. */
  launches(): { args: string[]; brief: string; mark?: string; inside?: string; cache?: string }[] {
    const folder = this.env["FALSE_CLAUDE"] ?? "";
    const files = readdirSync(folder).filter((name) => /^\d+\.json$/.test(name));
    return files
      .sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10))
      .map((name) => JSON.parse(readFileSync(join(folder, name), "utf8")));
  }

  git(...args: string[]): string {
    return execFileSync("git", args, {
      cwd: this.top,
      env: this.env,
      encoding: "utf8",
      stdio: "pipe",
    }).trim();
  }
  /** But what is kept of a work without a commit, that waits for the next one (CG-07). */
  status(): string {
    const rows = this.git("status", "--porcelain").split("\n");
    return rows.filter((one) => !/ \.runizer\/(waves|needs)\/$/.test(one)).join("\n");
  }
  commit(): void {
    this.git("add", "-A");
    this.git("commit", "-qm", "First commit");
  }
  write(path: string, text: string): void {
    mkdirSync(dirname(join(this.top, path)), { recursive: true });
    writeFileSync(join(this.top, path), text);
  }
  has(path: string): boolean {
    return existsSync(join(this.top, path));
  }
  read(path: string): string {
    return readFileSync(join(this.top, path), "utf8");
  }

  runizer(...args: string[]): SpawnSyncReturns<string> {
    return spawnSync(process.execPath, [PROGRAM, ...args], {
      cwd: this.top,
      env: this.env,
      encoding: "utf8",
    });
  }
  /** As a human does, in a terminal. */
  typed(...args: string[]): string {
    const line = [process.execPath, PROGRAM, ...args].map((one) => `'${one}'`).join(" ");
    const { stdout } = spawnSync("script", ["-qec", line, "/dev/null"], {
      ...{ cwd: this.top, env: this.env, encoding: "utf8" },
    });
    return stdout.replaceAll("\r", "");
  }
  wave(): SpawnSyncReturns<string> {
    return this.runizer("start", NEED);
  }
  /** The human answers what is asked; by default, that nothing more is tried. */
  answer(option = "give-up", ...words: string[]): SpawnSyncReturns<string> {
    const asked = this.journal().findLast((one) => one.kind === "question-opened");
    return this.runizer(
      "answer",
      `${asked?.["question"]}`,
      option,
      ...(words.length > 0 ? [words.join(" ")] : []),
    );
  }
  /** To its end: whatever is asked, the human says that nothing more is tried. */
  toTheEnd(...args: string[]): { readonly stdout: string } {
    let last = this.runizer("start", ...(args.length > 0 ? args : [NEED])).stdout;
    let stdout = last;
    while (/ waits for an answer, /.test(last)) {
      last = this.answer().stdout;
      stdout += last;
    }
    return { stdout };
  }
  runizerLeft(...args: string[]) {
    return spawn(process.execPath, [PROGRAM, ...args], {
      cwd: this.top,
      env: this.env,
      stdio: ["ignore", "pipe", "pipe"],
      detached: true,
    });
  }

  /** The folders of the runs, the oldest first. */
  runs(): string[] {
    const folder = ".runizer/waves";
    return existsSync(join(this.top, folder))
      ? readdirSync(join(this.top, folder)).map((id) => `${folder}/${id}`)
      : [];
  }
  /** What stays on the machine of the last run: raw answers, copies. */
  local(): string {
    return this.runs().at(-1)?.replace(".runizer/", ".runizer/local/") ?? "";
  }
  /** The lock: a work that moves, or that did not end well. */
  held(): { wave: string; pid: number } | null {
    const lock = ".runizer/local/lock";
    return existsSync(join(this.top, lock)) ? JSON.parse(this.read(lock)) : null;
  }
  /** The lines of the journal of the last run. */
  journal(): { readonly kind: string; readonly [key: string]: unknown }[] {
    const last = this.runs().at(-1);
    if (!last || !existsSync(join(this.top, last, "journal.jsonl"))) return [];
    return this.read(`${last}/journal.jsonl`)
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  }
}
