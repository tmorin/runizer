// Throw-away: the merged trio, on the smallest story that has an ask (pause --now, resume, give-up).
export type Ask = { ask: 'pause'; now: boolean } | { ask: 'resume' } | { ask: 'give-up' } | { ask: 'undo' };
export type By = 'typed' | 'assistant';
export type Refusal = { id: string; why: string };
export type Line =
  | { kind: 'asked'; token: string; by: By; ask: Ask }                 // the only kind a door may append
  | { kind: 'ask-refused'; token: string; refusal: Refusal }
  | { kind: 'ask-dropped'; token: string }
  | { kind: 'worker-started'; for: string | null }
  | { kind: 'launch-started'; launch: string }
  | { kind: 'launch-ended'; launch: string }
  | { kind: 'launch-stopped'; launch: string; why: 'asked' | 'silent' | 'found-dead' }
  | { kind: 'paused'; reason: 'human' | 'quota'; token: string | null }
  | { kind: 'resumed'; reason: 'human' | 'quota'; token: string | null }
  | { kind: 'run-ended'; as: 'done' | 'given-up'; token: string | null };
export type Action =
  | { do: 'launch'; launch: string } | { do: 'stop'; launch: string; why: 'asked' }
  | { do: 'record'; line: Line };                                      // the line is the whole effect
export type State = {
  end: null | 'done' | 'given-up'; paused: readonly ('human' | 'quota')[]; moving: readonly string[];
  launches: number; worked: boolean; open: readonly { token: string; by: By; ask: Ask }[];
};
export const start: State = { end: null, paused: [], moving: [], launches: 0, worked: false, open: [] };
const never = (x: never): never => { throw new Error(`defect: ${JSON.stringify(x)}`); };
const close = (s: State, token: string | null): State => ({ ...s, open: s.open.filter((o) => o.token !== token) });
const oneWay = (a: Ask) => a.ask === 'give-up' || a.ask === 'undo';

export function accept(s: State, a: Ask, _by: By): Refusal | null {
  if (s.end) return { id: 'RN-01', why: `the run is over (${s.end})` };
  switch (a.ask) {
    case 'pause': return s.paused.includes('human') && !(a.now && s.moving.length) ? { id: 'CG-93', why: 'already paused' } : null;
    case 'resume': return s.paused.includes('human') ? null : { id: 'CG-93', why: 'not paused by the human' };
    case 'give-up': return null;
    case 'undo': return s.moving.length ? { id: 'CG-9x', why: 'something moves: pause --now or give-up first' } : null;
    default: return never(a);
  }
}
export function evolve(s: State, l: Line): State {
  switch (l.kind) {
    case 'asked': return { ...s, open: [...s.open, { token: l.token, by: l.by, ask: l.ask }] };
    case 'ask-refused': case 'ask-dropped': return close(s, l.token);
    case 'worker-started': return s;                                    // dropping is decided, then recorded
    case 'launch-started': return { ...s, moving: [...s.moving, l.launch], launches: s.launches + 1 };
    case 'launch-ended': return { ...s, moving: s.moving.filter((x) => x !== l.launch), worked: true };
    case 'launch-stopped': return { ...s, moving: s.moving.filter((x) => x !== l.launch) };
    case 'paused': return close({ ...s, paused: [...s.paused, l.reason] }, l.token);
    case 'resumed': return close({ ...s, paused: s.paused.filter((r) => r !== l.reason) }, l.token);
    case 'run-ended': return close({ ...s, end: l.as }, l.token);
    default: return never(l);
  }
}
// `launchedFor`: the ask this working process was launched for, if any (known from its first line).
export function decide(s: State, launchedFor: string | null, fresh: boolean): Action[] {
  const o = s.open[0];
  if (o) {
    if (fresh && oneWay(o.ask) && o.token !== launchedFor) return [{ do: 'record', line: { kind: 'ask-dropped', token: o.token } }];
    const no = accept(s, o.ask, o.by);
    if (no) return [{ do: 'record', line: { kind: 'ask-refused', token: o.token, refusal: no } }];
    if ((o.ask.ask === 'pause' && o.ask.now || o.ask.ask === 'give-up') && s.moving.length)
      return s.moving.map((launch) => ({ do: 'stop', launch, why: 'asked' }) as const);
    switch (o.ask.ask) {
      case 'pause': return [{ do: 'record', line: { kind: 'paused', reason: 'human', token: o.token } }];
      case 'resume': return [{ do: 'record', line: { kind: 'resumed', reason: 'human', token: o.token } }];
      case 'give-up': return [{ do: 'record', line: { kind: 'run-ended', as: 'given-up', token: o.token } }];
      case 'undo': return [];
      default: return never(o.ask);
    }
  }
  if (s.end || s.paused.length || s.moving.length) return [];
  return s.worked ? [{ do: 'record', line: { kind: 'run-ended', as: 'done', token: null } }] : [{ do: 'launch', launch: `L${s.launches + 1}` }];
}
