// Doing part: journal (one writer), lock, processes, commands. Node standard library only.
import * as fs from "node:fs";
import * as path from "node:path";
import { spawn, type ChildProcess } from "node:child_process";
import { type Action, type Line, type State, type Workflow, apply, changeRefused, decide, fold, sameWorkflow, status } from "./core.js";

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const refuse = (why: string): never => { process.stderr.write("refused: " + why + "\n"); process.exit(30); };

// ---- journal
function readJournal(file: string): { lines: Line[]; good: number } {
  let buf: Buffer;
  try { buf = fs.readFileSync(file); } catch { return { lines: [], good: 0 }; }
  const good = buf.lastIndexOf(10) + 1; // a last line cut by a crash is ignored
  const lines: Line[] = [];
  let from = 0;
  while (from < good) {
    const to = buf.indexOf(10, from);
    lines.push(JSON.parse(buf.toString("utf8", from, to)));
    from = to + 1;
  }
  return { lines, good };
}
class Journal {
  private fd: number;
  constructor(private file: string, good: number, public state: State) {
    if (fs.existsSync(file) && fs.statSync(file).size > good) fs.truncateSync(file, good);
    this.fd = fs.openSync(file, "a");
  }
  write(kind: string, data: object, launch: string | null = null): void {
    const line: Line = { v: 1, n: this.state.lines + 1, t: new Date().toISOString(), kind, wave: "w1", run: "r1", task: null, launch, repo: "main", data };
    fs.writeSync(this.fd, JSON.stringify(line) + "\n");
    fs.fsyncSync(this.fd);
    apply(this.state, line);
  }
}

// ---- lock: names the writer; the lock of a dead process is taken over
function procStat(pid: number): { state: string; start: string } | null {
  try {
    const s = fs.readFileSync(`/proc/${pid}/stat`, "utf8");
    const f = s.slice(s.lastIndexOf(")") + 2).split(" ");
    return { state: f[0], start: f[19] };
  } catch { return null; }
}
const HAS_PROC = fs.existsSync("/proc/self/stat");
function alive(pid: number, start: string): boolean {
  try { process.kill(pid, 0); } catch (e: any) { if (e.code !== "EPERM") return false; }
  if (!HAS_PROC) return true;
  const st = procStat(pid);
  return !!st && st.state !== "Z" && (!start || st.start === start);
}
function holder(D: string): { pid: number; start: string } | null {
  try {
    const [pid, start] = fs.readFileSync(path.join(D, "lock"), "utf8").trim().split(" ");
    return { pid: Number(pid), start: start ?? "" };
  } catch { return null; }
}
let locked: string | null = null;
function acquire(D: string): boolean {
  const lock = path.join(D, "lock"), tmp = path.join(D, "lock." + process.pid);
  fs.writeFileSync(tmp, `${process.pid} ${procStat(process.pid)?.start ?? ""}\n`);
  try {
    for (let i = 0; i < 50; i++) {
      try { fs.linkSync(tmp, lock); locked = lock; return true; } catch (e: any) { if (e.code !== "EEXIST") throw e; }
      const h = holder(D);
      if (h && alive(h.pid, h.start)) return false;
      try { fs.unlinkSync(lock); } catch {}
    }
    return false;
  } finally { fs.unlinkSync(tmp); }
}
function finish(code: number): never {
  if (locked) try { fs.unlinkSync(locked); } catch {}
  process.exit(code);
}

// ---- processes of the run: found by a mark in their environment (Linux: /proc)
function marked(mark: string): number[] {
  const needle = Buffer.from(`RZ_MARK=${mark}\0`);
  const out: number[] = [];
  for (const e of fs.readdirSync("/proc")) {
    if (e.charCodeAt(0) < 48 || e.charCodeAt(0) > 57 || Number(e) === process.pid) continue;
    try {
      const env = fs.readFileSync(`/proc/${e}/environ`);
      let i = env.indexOf(needle);
      while (i > 0 && env[i - 1] !== 0) i = env.indexOf(needle, i + 1);
      if (i >= 0 && procStat(Number(e))?.state !== "Z") out.push(Number(e));
    } catch {}
  }
  return out;
}
async function killAll(mark: string): Promise<void> {
  for (let i = 0; i < 1000; i++) {
    const pids = marked(mark);
    if (!pids.length) return;
    for (const p of pids) try { process.kill(p, "SIGKILL"); } catch {}
    await sleep(5);
  }
}

// ---- commands
function args() {
  const a = process.argv.slice(2);
  const r: { cmd: string; dir: string; workflow: string | null; rest: string[] } = { cmd: a[0] ?? "", dir: "", workflow: null, rest: [] };
  for (let i = 1; i < a.length; i++) {
    if (a[i] === "--dir") r.dir = a[++i];
    else if (a[i] === "--workflow") r.workflow = a[++i];
    else r.rest.push(a[i]);
  }
  if (!r.dir) refuse("--dir is needed");
  return r;
}

async function start(D: string, wfPath: string | null): Promise<never> {
  const file = path.join(D, "journal.jsonl");
  let wf: Workflow | null = null;
  if (wfPath) { try { wf = JSON.parse(fs.readFileSync(wfPath, "utf8")); } catch (e) { refuse("workflow not readable: " + e); } }
  if (!wf && !readJournal(file).lines.length) refuse("no run in this folder");
  fs.mkdirSync(path.join(D, "out"), { recursive: true });
  const mark = fs.realpathSync(D);
  let stopping = false, journal: Journal | null = null, wake: () => void = () => {};
  const live = new Set<ChildProcess>();
  const onStop = () => {
    if (stopping) return;
    stopping = true;
    void (async () => {
      for (const p of marked(mark)) try { process.kill(p, "SIGTERM"); } catch {}
      for (const until = Date.now() + 500; live.size && Date.now() < until; ) await sleep(5);
      await killAll(mark);
      if (journal) journal.write("engine-stopped", {});
      finish(40);
    })();
  };
  process.on("SIGTERM", onStop);
  process.on("SIGINT", onStop);
  if (!acquire(D)) refuse("another engine works on this run");
  const { lines, good } = readJournal(file);
  const state = fold(lines);
  if (!state.workflow && !wf) { fs.unlinkSync(locked!); refuse("no run in this folder"); }
  const changed = !!(state.workflow && wf && !sameWorkflow(state.workflow, wf));
  if (changed) { const why = changeRefused(state, wf!); if (why) { fs.unlinkSync(locked!); refuse(why); } }
  journal = new Journal(file, good, state);
  if (!state.workflow) journal.write("run-started", { workflow: wf });
  else if (changed) journal.write("workflow-changed", { workflow: wf });
  await killAll(mark); // launches left by a killed engine are stopped before their work is done again
  const first = decide(state)[0];
  if (first.do === "exit") finish(first.code);
  journal.write("engine-started", { pid: process.pid });

  const ended: { a: Extract<Action, { do: "launch" }>; code: number | null; out: string }[] = [];
  const harness = (process.env.RZ_HARNESS ?? "").split(" ").filter(Boolean);
  for (;;) {
    for (const a of decide(state)) {
      if (stopping) await new Promise(() => {});
      if (a.do === "exit") finish(a.code);
      else if (a.do === "write") journal.write(a.kind, a.data);
      else if (a.do === "script") {
        const tmp = path.join(D, "result.json.tmp" + process.pid);
        const fd = fs.openSync(tmp, "w");
        fs.writeSync(fd, JSON.stringify({ steps: state.stepsDone, answers: state.answers }));
        fs.fsyncSync(fd); fs.closeSync(fd);
        fs.renameSync(tmp, path.join(D, "result.json"));
        journal.write("step-done", { step: a.step });
      } else if (a.do === "launch") {
        const out = path.join(D, "out", a.id + ".json");
        const child = spawn(harness[0], [...harness.slice(1), "--launch", a.id, "--step", a.step, "--role", a.role, "--round", String(a.round), "--slot", String(a.slot), "--out", out],
          { stdio: "ignore", detached: true, env: { ...process.env, RZ_MARK: mark } });
        live.add(child);
        let seen = false;
        const over = (code: number | null) => { if (!seen) { seen = true; live.delete(child); ended.push({ a, code, out }); wake(); } };
        child.on("error", () => over(null));
        child.on("exit", (code) => over(code));
        journal.write("launch-started", { step: a.step, role: a.role, round: a.round, slot: a.slot, pid: child.pid ?? null }, a.id);
      } else if (a.do === "wait") {
        while (!ended.length) await new Promise<void>((r) => (wake = r));
        if (stopping) await new Promise(() => {});
        for (const e of ended.splice(0)) {
          const d = { step: e.a.step, role: e.a.role, round: e.a.round, slot: e.a.slot };
          let verdict: string | null = null;
          try {
            const r = JSON.parse(fs.readFileSync(e.out, "utf8"));
            if (e.code === 0 && r.launch === e.a.id && (r.verdict === "pass" || r.verdict === "fail")) verdict = r.verdict;
          } catch {}
          if (verdict) journal.write("launch-done", { ...d, verdict }, e.a.id);
          else journal.write("launch-failed", { ...d, code: e.code }, e.a.id);
        }
      }
    }
  }
}

function answer(D: string, value: string | undefined): never {
  const file = path.join(D, "journal.jsonl");
  if (value === undefined || !readJournal(file).lines.length) refuse("no run, or no value");
  if (!acquire(D)) refuse("an engine works on this run");
  const { lines, good } = readJournal(file);
  const state = fold(lines);
  const step = state.workflow!.steps[state.index];
  if (status(state).state !== "waiting" || !(step.options ?? []).includes(value!)) {
    process.stderr.write("refused: no question waits, or the value is not an option\n");
    finish(30);
  }
  new Journal(file, good, state).write("answer-received", { step: step.id, value });
  finish(0);
}

async function stop(D: string): Promise<never> {
  if (!fs.existsSync(D)) process.exit(0);
  const h = holder(D);
  if (h && alive(h.pid, h.start)) {
    try { process.kill(h.pid, "SIGTERM"); } catch {}
    const until = Date.now() + 10000;
    while (alive(h.pid, h.start)) {
      if (Date.now() > until) { try { process.kill(h.pid, "SIGKILL"); } catch {} }
      await sleep(10);
    }
  }
  await killAll(fs.realpathSync(D));
  process.exit(0);
}

const a = args();
if (a.cmd === "start") await start(a.dir, a.workflow);
else if (a.cmd === "answer") answer(a.dir, a.rest[0]);
else if (a.cmd === "stop") await stop(a.dir);
else if (a.cmd === "status") {
  const { lines } = readJournal(path.join(a.dir, "journal.jsonl"));
  if (!lines.length) refuse("no run in this folder");
  process.stdout.write(JSON.stringify(status(fold(lines))) + "\n");
} else refuse("unknown command " + a.cmd);
