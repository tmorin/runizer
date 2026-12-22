// Pure part: the state folded from journal lines, and decide. No file, no process.
export interface Step {
  id: string; kind: string; role?: string; author?: string; checker?: string; max_rounds?: number;
  question?: string; options?: string[]; count?: number; limit?: number;
}
export interface Workflow { version: number; steps: Step[] }
export interface Line {
  v: 1; n: number; t: string; kind: string; wave: string; run: string; task: null;
  launch: string | null; repo: string; data: any;
}
export interface State {
  lines: number;
  workflow: Workflow | null;
  ended: { state: string; reason: string | null } | null;
  index: number;
  stepsDone: string[];
  answers: Record<string, string>;
  touched: Set<string>;
  verdicts: Map<string, string>;
  open: Map<string, string>;
  fails: Map<string, number>;
  asked: boolean;
  answer: string | null;
  session: number;
  seq: number;
}
export type Action =
  | { do: "launch"; step: string; role: string; round: number; slot: number; id: string }
  | { do: "write"; kind: string; data: object }
  | { do: "script"; step: string }
  | { do: "wait" }
  | { do: "exit"; code: number };

export const MAX_FAILS = 3;
export const key = (role: string, round: number, slot: number) => `${role}|${round}|${slot}`;

export function empty(): State {
  return {
    lines: 0, workflow: null, ended: null, index: 0, stepsDone: [], answers: {}, touched: new Set(),
    verdicts: new Map(), open: new Map(), fails: new Map(), asked: false, answer: null, session: 0, seq: 0,
  };
}

export function apply(s: State, l: Line): State {
  const d = l.data;
  s.lines = l.n;
  if (d && typeof d.step === "string") s.touched.add(d.step);
  switch (l.kind) {
    case "run-started":
    case "workflow-changed":
      s.workflow = d.workflow;
      break;
    case "engine-started":
      s.session = l.n; s.seq = 0; s.open.clear();
      break;
    case "launch-started":
      s.open.set(key(d.role, d.round, d.slot), l.launch as string); s.seq++;
      break;
    case "launch-done":
      s.open.delete(key(d.role, d.round, d.slot)); s.verdicts.set(key(d.role, d.round, d.slot), d.verdict);
      break;
    case "launch-failed": {
      const k = key(d.role, d.round, d.slot);
      s.open.delete(k); s.fails.set(k, (s.fails.get(k) ?? 0) + 1);
      break;
    }
    case "question-asked":
      s.asked = true;
      break;
    case "answer-received":
      s.answer = d.value; s.answers[d.step] = d.value;
      break;
    case "step-done":
      s.index++; s.stepsDone.push(d.step);
      s.verdicts.clear(); s.open.clear(); s.fails.clear(); s.asked = false; s.answer = null;
      break;
    case "run-ended":
      s.ended = { state: d.state, reason: d.reason };
      break;
  }
  return s;
}

export const fold = (lines: Line[]) => lines.reduce(apply, empty());

export function status(s: State) {
  const step = s.workflow?.steps[s.index];
  const state = s.ended ? s.ended.state : step?.kind === "question" && s.asked && s.answer === null ? "waiting" : "active";
  return { state, step: s.ended || !step ? null : step.id, reason: s.ended ? s.ended.reason : null, lines: s.lines };
}

const end = (state: string, reason: string | null): Action[] => [{ do: "write", kind: "run-ended", data: { state, reason } }];

/** From the state alone: the next actions. Touches nothing. */
export function decide(s: State): Action[] {
  if (!s.workflow) return [{ do: "exit", code: 30 }];
  if (s.ended) return [{ do: "exit", code: s.ended.state === "done" ? 0 : 20 }];
  const step = s.workflow.steps[s.index];
  if (!step) return end("done", null);
  const done: Action[] = [{ do: "write", kind: "step-done", data: { step: step.id } }];
  let seq = s.seq;
  const launch = (role: string, round: number, slot: number): Action =>
    ({ do: "launch", step: step.id, role, round, slot, id: `L${s.session}-${++seq}` });
  const blocked = [...s.fails.values()].some((n) => n >= MAX_FAILS);
  if (blocked) return s.open.size ? [{ do: "wait" }] : end("blocked", "launch");
  // one launch after the other: gives the action for the first that is not accepted yet
  const one = (role: string, round: number): Action[] | null =>
    s.verdicts.has(key(role, round, 0)) ? null : s.open.has(key(role, round, 0)) ? [{ do: "wait" }] : [launch(role, round, 0)];
  switch (step.kind) {
    case "noop":
      return done;
    case "script":
      return [{ do: "script", step: step.id }];
    case "launch":
      return one(step.role!, 0) ?? done;
    case "loop":
      for (let r = 1; r <= step.max_rounds!; r++) {
        const a = one(step.author!, r) ?? one(step.checker!, r);
        if (a) return a;
        if (s.verdicts.get(key(step.checker!, r, 0)) === "pass") return done;
      }
      return end("blocked", "rounds");
    case "question":
      if (!s.asked) return [{ do: "write", kind: "question-asked", data: { step: step.id, question: step.question, options: step.options } }];
      if (s.answer === null) return [{ do: "exit", code: 10 }];
      return s.answer === "yes" ? done : end("given-up", "answer");
    case "parallel": {
      const acts: Action[] = [];
      let running = s.open.size, left = 0;
      for (let k = 0; k < step.count!; k++) {
        const kk = key(step.role!, 0, k);
        if (s.verdicts.has(kk)) continue;
        left++;
        if (!s.open.has(kk) && running < step.limit!) { acts.push(launch(step.role!, 0, k)); running++; }
      }
      return left === 0 ? done : [...acts, { do: "wait" }];
    }
    default:
      return end("blocked", "unknown step kind " + step.kind);
  }
}

/** Rule for a changed workflow: a step with a line in the journal must be the same, at the same place. */
export function changeRefused(s: State, next: Workflow): string | null {
  const old = s.workflow!.steps;
  for (let i = 0; i < old.length; i++)
    if (s.touched.has(old[i].id) && JSON.stringify(old[i]) !== JSON.stringify(next.steps[i]))
      return `step ${old[i].id} already has lines in the journal and is changed`;
  if (s.ended) return "the run has ended";
  return null;
}
export const sameWorkflow = (a: Workflow, b: Workflow) => JSON.stringify(a.steps) === JSON.stringify(b.steps);
