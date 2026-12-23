// The only piece that knows Linux, the clock, chance and the timers (DR-06, DR-0C).
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

/** The time, in UTC (FM-02). */
export const now = (): string => new Date().toISOString();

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
}

export interface How {
  readonly folder: string;
  readonly input?: string;
  /** Variables taken away, then variables added, for this program only. */
  readonly without?: (variable: string) => boolean;
  readonly plus?: Readonly<Record<string, string>>;
}

/** Runs a program to its end, with a list of arguments: nothing is read by a shell (DR-06). */
export function run(program: string, args: readonly string[], how: How): Promise<Ended> {
  return new Promise((resolve) => {
    const child = spawn(program, args, {
      cwd: how.folder,
      env: environment(how),
      stdio: ["pipe", "pipe", "pipe"],
    });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout.on("data", (part: Buffer) => out.push(part));
    child.stderr.on("data", (part: Buffer) => err.push(part));
    const end = (exit: number | null, missing: boolean) => {
      const bytes = Buffer.concat(out);
      resolve({
        exit,
        missing,
        bytes,
        out: bytes.toString("utf8"),
        err: Buffer.concat(err).toString("utf8"),
      });
    };
    child.on("error", () => end(null, true));
    child.on("close", (exit) => end(exit, false));
    // A program may end without reading what it is given.
    child.stdin.on("error", () => undefined);
    child.stdin.end(how.input ?? "");
  });
}

function environment(how: How): NodeJS.ProcessEnv {
  const kept = Object.entries(process.env).filter(([name]) => !how.without?.(name));
  return { ...Object.fromEntries(kept), ...how.plus };
}

/**
 * Starts a program of Runizer apart from this one: it goes on when this one ends, is cut, or loses its
 * terminal (CG-B2). It answers once on its standard output, and the promise holds this answer.
 */
export function startApart(program: URL, folder: string, input: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [decodeURIComponent(program.pathname)], {
      cwd: folder,
      detached: true,
      stdio: ["pipe", "pipe", "ignore"],
    });
    let answer = "";
    child.stdout.setEncoding("utf8").on("data", (part: string) => {
      answer += part;
    });
    child.stdout.on("close", () => {
      child.unref();
      resolve(answer);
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
  process.stdout.end(text);
}
export function endWith(exit: number): void {
  process.exitCode = exit;
}

/** A process is known by its number and by the start of the machine: numbers are given again. */
export interface Living {
  readonly pid: number;
  readonly boot: string;
}
const boot = (): string => readFileSync("/proc/sys/kernel/random/boot_id", "utf8").trim();
export const myself = (): Living => ({ pid: process.pid, boot: boot() });

export function isAlive({ pid, boot: when }: Living): boolean {
  if (when !== boot() || !existsSync(`/proc/${pid}/stat`)) return false;
  // "Z": dead, but nobody has read its end yet.
  return !/\) Z /.test(readFileSync(`/proc/${pid}/stat`, "utf8"));
}
