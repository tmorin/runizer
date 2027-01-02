// The only piece that knows Linux, the clock, chance and the timers (DR-06, DR-0C).

import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { closeSync, openSync, readdirSync, readFileSync, readlinkSync, statSync } from "node:fs";
import { homedir } from "node:os";

/** The time, in UTC (FM-02). */
export const now = (): string => new Date().toISOString();
export const minutesAgo = (minutes: number): string => new Date(Date.now() - minutes * 60_000).toISOString();
/** As long as this program lives, which it does not make longer. */
export const everyMinute = (act: () => void): void => void setInterval(act, 60_000).unref();

/** Counts from now, even if the clock of the machine is set meanwhile. */
export function stopwatch(): () => number {
  const from = performance.now();
  return () => Math.round(performance.now() - from);
}

/** Characters taken by chance, for a name that nobody else has. */
export const random = (characters: number): string =>
  randomBytes(characters).toString("hex").slice(0, characters);

export const sleep = (duration_ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, duration_ms);
  });

export const system = { platform: process.platform, node: process.versions.node };

/** A variable that says something about where we are. Its value is never shown (DR-09). */
export const isSet = (variable: string): boolean => Boolean(process.env[variable]);

export interface Ended {
  /** `null`: killed, or never started. */
  readonly exit: number | null;
  readonly out: string;
  /** The same, as it came: it may be no text. */
  readonly bytes: Buffer;
  readonly err: string;
  /** The program does not exist, or may not be run. */
  readonly missing: boolean;
  /** It lasted too long, and was killed. */
  readonly stopped: boolean;
}

export interface How {
  readonly folder: string;
  readonly input?: string;
  /** Variables taken away, then variables added, for this program only. */
  readonly without?: (variable: string) => boolean;
  readonly plus?: Readonly<Record<string, string>>;
  /** Given to all that it starts, in their environment: what still bears it when the program ends is killed (EN-39). */
  readonly mark?: string;
  /** Killed, with all that bears its mark if it has one, if it lasts more. */
  readonly most_ms?: number;
  /** Of each output, only its end is kept: a program may write more than a text can hold. */
  readonly most_bytes?: number;
  /** Apart in a group of processes, all killed with it when it is stopped. */
  readonly group?: boolean;
  /** Asked of each line that it writes: a number of milliseconds gives it that long from there, instead of what was left.
   * One stopped then is first asked to end (CG-16). */
  readonly step?: (line: string) => number | undefined;
  /** A pause asked for neither stops it nor keeps it from starting. */
  readonly despite_pause?: boolean;
}

/** What a program has written is read within this time once it has ended, even if a child of it keeps its output open. */
const LAST_WORDS_MS = 1000;
/** How long a program that is asked to end has, before it is killed. */
const TO_END_MS = 5000;

function endOf(most_bytes = Number.POSITIVE_INFINITY) {
  const parts: Buffer[] = [];
  let held = 0;
  return {
    add: (part: Buffer): void => {
      parts.push(part);
      held += part.length;
      for (let first = parts[0]; first && held - first.length >= most_bytes; first = parts[0]) {
        held -= first.length;
        parts.shift();
      }
    },
    all: (): Buffer => Buffer.concat(parts),
  };
}

/** Runs a program to its end, with a list of arguments: nothing is read by a shell (DR-06). */
export function run(program: string, args: readonly string[], how: How): Promise<Ended> {
  return new Promise((resolve, reject) => {
    const { mark, most_ms } = how;
    const marked = mark !== undefined;
    // Git bears no mark: what it had begun ends.
    const pausable = marked && !how.despite_pause;
    if (pausable && pause_asked) throw new PauseAsked();
    const child = spawn(program, args, {
      cwd: how.folder,
      env: environment(how),
      stdio: ["pipe", "pipe", "pipe"],
      detached: how.group === true,
    });
    const out = endOf(how.most_bytes);
    const err = endOf(how.most_bytes);
    let stopped = false;
    const stop = () => {
      if (marked) killMarked(mark);
      // One that has emptied its environment does not bear the mark any more.
      const { pid } = child;
      // A negative number: the whole group, which may be gone already.
      if (how.group && pid !== undefined) orGone(() => process.kill(-pid, "SIGKILL"));
      else child.kill("SIGKILL");
    };
    if (pausable) moving.add(stop);
    let longest: NodeJS.Timeout | undefined;
    const allow = (duration_ms: number) => {
      clearTimeout(longest);
      longest = setTimeout(() => {
        stopped = true;
        if (!how.step) return stop();
        child.kill("SIGTERM");
        longest = setTimeout(stop, TO_END_MS);
      }, duration_ms);
    };
    if (most_ms !== undefined) allow(most_ms);
    let unfinished = "";
    child.stdout.on("data", (part: Buffer) => {
      out.add(part);
      if (!how.step || stopped || child.exitCode !== null) return;
      const lines = (unfinished + part).split("\n");
      unfinished = lines.pop() ?? "";
      for (const line of lines) {
        const next_ms = how.step(line);
        if (next_ms !== undefined) allow(next_ms);
      }
    });
    child.stderr.on("data", err.add);
    const end = (exit: number | null, missing: boolean) => {
      moving.delete(stop);
      if (pausable && pause_asked) return reject(new PauseAsked());
      const bytes = out.all();
      resolve({
        exit,
        missing,
        stopped,
        bytes,
        out: bytes.toString("utf8"),
        err: err.all().toString("utf8"),
      });
    };
    child.on("error", () => {
      clearTimeout(longest);
      end(null, true);
    });
    child.on("exit", (exit) => {
      clearTimeout(longest);
      if (marked) killMarked(mark);
      const late = setTimeout(() => {
        child.stdout.destroy();
        child.stderr.destroy();
        end(exit, false);
      }, LAST_WORDS_MS);
      child.on("close", () => {
        clearTimeout(late);
        end(exit, false);
      });
    });
    // A program may end without reading what it is given.
    child.stdin.on("error", () => undefined);
    child.stdin.end(how.input ?? "");
  });
}

/** Borne by what cannot be undone: neither a pause, nor the next program, ends it half way (CG-65). */
const MARK_OF_ACTION = "RUNIZER_ACTION";
/**
 * Runs what cannot be undone to its end: no time limit, no input, and nothing of it in the hands of this program, which may
 * die before it. All that it prints goes straight to this file. `null`: killed, or never started.
 */
export function runApart(
  program: string,
  args: readonly string[],
  { folder, mark, output }: { readonly folder: string; readonly mark: string; readonly output: string },
): Promise<number | null> {
  const file = openSync(output, "w");
  const env = { ...process.env, [MARK_OF_ACTION]: mark };
  return new Promise<number | null>((resolve) => {
    const child = spawn(program, args, { cwd: folder, env, detached: true, stdio: ["ignore", file, file] });
    child.on("error", () => resolve(null));
    child.on("exit", resolve);
  }).finally(() => closeSync(file));
}
export const markOfAction = (top: string, work: string, line: number): string =>
  launchMark(top, work, `action-${line}`);
/** What still moves of the action of this line, whoever started it: the numbers of its processes. */
export const leftOfAction = (top: string, work: string, line: number | undefined): string[] =>
  line === undefined ? [] : bearers(`${MARK_OF_ACTION}=${markOfAction(top, work, line)}\0`);

/** What is thrown when this program is asked to pause: its launch or its tests are ended, and nothing starts any more (CG-93). */
export class PauseAsked extends Error {}
let pause_asked = false;
const moving = new Set<() => void>();
export const isPauseAsked = (): boolean => pause_asked;
/** `pause` is a signal, and leaves no file for a program that may be dead (CG-B4). */
export function pauseWhenAsked(): void {
  process.on("SIGTERM", () => {
    pause_asked = true;
    for (const stop of moving) stop();
  });
}
/** A pause ends it. The clock is looked at each minute: the time when the machine slept counts too (EN-40). */
export async function sleepUnlessPaused(duration_ms: number): Promise<void> {
  const until = Date.now() + duration_ms;
  for (let left = duration_ms; left > 0; left = until - Date.now())
    await new Promise<void>((resolve, reject) => {
      if (pause_asked) return reject(new PauseAsked());
      const stop = () => {
        clearTimeout(timer);
        reject(new PauseAsked());
      };
      const timer = setTimeout(
        () => {
          moving.delete(stop);
          resolve();
        },
        Math.min(left, 60_000),
      );
      moving.add(stop);
    });
}
export const askToPause = ({ pid }: Living): void => void orGone(() => process.kill(pid, "SIGTERM"));

const MARK = "RUNIZER_LAUNCH";
/** Whether this program was started inside a launch, the tests or an action of this work (CG-96). */
export const isInside = (top: string, work: string): boolean =>
  [MARK, MARK_OF_ACTION].some((one) => process.env[one]?.startsWith(launchMark(top, work, "")));
let for_assistant = false;
/** This program speaks with an assistant: nothing that it is told is typed, whatever it is started in (CG-67). */
export const neverTyped = (): void => {
  for_assistant = true;
};
/** By somebody in a terminal, and not by a program (CG-B4). */
export const isTyped = (): boolean =>
  !for_assistant && process.stdin.isTTY === true && process.stdout.isTTY === true;
/** Borne by git, with the number of the process that asked for it: it is never killed, as it would leave a half of its work. */
export const MARK_OF_GIT = "RUNIZER_GIT";

/** All that bears one of these variables, by its beginning. A process that has ended, or that is of another user, bears none. */
const bearers = (start: string): string[] =>
  readdirSync("/proc").filter(
    (pid) => /^\d+$/.test(pid) && environmentOf(pid).some((one) => one.startsWith(start)),
  );

/** Git ends what it was doing for a dead process, hooks included. Returns those that are still at it after this time. */
export async function gitLeftBy({ pid, since }: Living, most_ms: number): Promise<string[]> {
  const elapsed = stopwatch();
  for (;;) {
    const left = bearers(`${MARK_OF_GIT}=${pid}-${since}\0`).filter(
      (one) => orGone(() => readFileSync(`/proc/${one}/comm`, "utf8")) === "git\n",
    );
    if (left.length === 0 || elapsed() > most_ms) return left;
    await sleep(50);
  }
}
/** The mark of a launch or of a pass of tests. A copy of the project may go on with the same work: the folder is told by its
 * number on the disk, that it keeps when it is renamed. */
export const launchMark = (top: string, work: string, name: string): string => {
  const { dev, ino } = statSync(top);
  return `${dev}-${ino}/${work}/${name}`;
};
/** What the launches and the tests of this work left, once its process is dead (CG-16). Says if there was anything. */
export const killLeftBy = (top: string, work: string): boolean =>
  killMarked(launchMark(top, work, ""), false);

/** By the mark, not by the group: a program may leave its group (CG-16). Again while some are born meanwhile; not for ever:
 * the system may hold one that it does not let go. */
function killMarked(mark: string, whole = true): boolean {
  const marked = `${MARK}=${mark}${whole ? "\0" : ""}`;
  for (let round = 0; round < 50; round += 1) {
    const left = bearers(marked);
    if (left.length === 0) return round > 0;
    for (const pid of left) orGone(() => process.kill(Number(pid), "SIGKILL"));
  }
  return true;
}
/** Each variable keeps the zero that ends it. */
const environmentOf = (pid: string): string[] =>
  orGone(() => readFileSync(`/proc/${pid}/environ`, "utf8"))?.split(/(?<=\0)/) ?? [];

/** A process may go away at any moment, even while it is looked at. */
function orGone<T>(look: () => T): T | null {
  try {
    return look();
  } catch (error) {
    if (["ENOENT", "ESRCH", "EACCES", "EPERM"].includes(String(codeOf(error)))) return null;
    throw error;
  }
}
const codeOf = (error: unknown): unknown => (error instanceof Error && "code" in error ? error.code : null);

function environment(how: How): NodeJS.ProcessEnv {
  const kept = Object.entries(process.env).filter(([name]) => !how.without?.(name));
  return {
    ...Object.fromEntries(kept),
    ...how.plus,
    ...(how.mark === undefined ? {} : { [MARK]: how.mark }),
  };
}

type Apart = { readonly answer: string } | { readonly words: string };

/**
 * Starts a program of Runizer apart from this one: it goes on when this one ends, is cut, or loses its
 * terminal (CG-B2).
 * It answers once on its standard output. One that ends without an answer could not start: its last words say why.
 */
export function startApart(program: URL, folder: string, input: string): Promise<Apart> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [decodeURIComponent(program.pathname)], {
      cwd: folder,
      detached: true,
      stdio: ["pipe", "pipe", "pipe"],
    });
    let answer = "";
    child.stdout.setEncoding("utf8").on("data", (part: string) => {
      answer += part;
    });
    let words = "";
    child.stderr.setEncoding("utf8").on("data", (part: string) => {
      words += part;
    });
    child.stdout.on("close", () => {
      if (answer === "") return;
      child.stderr.destroy();
      child.unref();
      resolve({ answer });
    });
    child.on("close", () => {
      if (answer === "") resolve({ words: words.trim() });
    });
    child.on("error", reject);
    child.stdin.on("error", () => undefined);
    child.stdin.end(input);
  });
}

/** What the program started by `startApart` reads, and how it answers. */
export async function readInput(): Promise<string> {
  let text = "";
  for await (const part of process.stdin.setEncoding("utf8")) text += part;
  return text;
}
export function answerOnce(text: string): void {
  // The one that asked may be gone: the work goes on all the same.
  process.stdout.on("error", () => undefined);
  process.stderr.on("error", () => undefined);
  process.stdout.end(text);
}
export function endWith(exit: number): void {
  process.exitCode = exit;
}

/** A process is known by its number, by its start and by that of the machine: numbers are given again. */
export interface Living {
  readonly pid: number;
  readonly boot: string;
  readonly since: string;
  /** Another container of the same machine has its own numbers. */
  readonly space: string;
}
const boot = (): string => readFileSync("/proc/sys/kernel/random/boot_id", "utf8").trim();
const space = (): string => readlinkSync("/proc/self/ns/pid");
export const processOf = (pid: number): Living => ({
  ...{ pid, boot: boot(), space: space() },
  since: seen(pid)?.since ?? "",
});
export const myself = (): Living => processOf(process.pid);

/** Nothing if it is not there. The name of a program may hold spaces and brackets: what is read comes after it. */
function seen(pid: number): { state: string; since: string } | null {
  const text = orGone(() => readFileSync(`/proc/${pid}/stat`, "utf8"));
  const fields = text?.slice(text.lastIndexOf(") ") + 2).split(" ");
  return fields ? { state: fields[0] ?? "", since: fields[19] ?? "" } : null;
}

/** Null for a process of another container: it cannot be looked for from here. */
export function isAlive({ pid, boot: when, since, space: where }: Living): boolean | null {
  if (when === boot() && where !== space()) return null;
  const now = when === boot() ? seen(pid) : null;
  // "Z": dead, but nobody has read its end yet.
  return now !== null && now.state !== "Z" && now.since === since;
}

/** The variables that choose the tools that a command finds. No value is ever written as it is (DR-09). */
export const ofTools = (): (readonly [string, string])[] =>
  Object.entries(process.env).flatMap(([name, value = ""]) =>
    name === "PATH" || (name.endsWith("_HOME") && !name.startsWith("XDG_")) ? [[name, value]] : [],
  );
/** It tells whose machine it is. */
export const HOME = homedir();
/** Where the configuration of the account is. A relative value would be read in the project: it is ignored. */
export const configHome = (): string => homeOf("XDG_CONFIG_HOME", ".config");
/** Where what is made again at need is kept: the copies (spec-06, section 5). */
export const stateHome = (): string => homeOf("XDG_STATE_HOME", ".local/state");
const homeOf = (name: string, usual: string): string => {
  const given = process.env[name];
  return given?.startsWith("/") ? given : `${HOME}/${usual}`;
};
