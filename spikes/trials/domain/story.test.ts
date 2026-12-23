import test from 'node:test'; import assert from 'node:assert/strict';
import { accept, decide, evolve, start, type Action, type Line, type State } from './domain.ts';
// A false engine: does each action at once, writes its line.
function work(lines: Line[], launchedFor: string | null = null, endLaunch = false): Line[] {
  let fresh = true;
  for (let i = 0; i < 50; i++) {
    const s = lines.reduce(evolve, start);
    let acts: Action[] = decide(s, launchedFor, fresh);
    if (!acts.length && endLaunch && s.moving[0]) { lines.push({ kind: 'launch-ended', launch: s.moving[0] }); continue; }
    if (!acts.length) break;
    for (const a of acts) lines.push(a.do === 'launch' ? { kind: 'launch-started', launch: a.launch } : a.do === 'stop' ? { kind: 'launch-stopped', launch: a.launch, why: a.why } : a.line);
    if (!s.open.length) fresh = false;
  }
  return lines;
}
const fold = (l: Line[]): State => l.reduce(evolve, start);
test('pause --now stops the launch, then the mark; resume launches a new one; the id is not used again', () => {
  const j = work([]);                                   // L1 moving
  j.push({ kind: 'asked', token: 'a1', by: 'typed', ask: { ask: 'pause', now: true } });
  work(j);
  assert.deepEqual(j.slice(-2).map((l) => l.kind), ['launch-stopped', 'paused']);
  assert.deepEqual(fold(j).paused, ['human']); assert.equal(fold(j).open.length, 0);
  j.push({ kind: 'asked', token: 'a2', by: 'assistant', ask: { ask: 'resume' } });
  work(j);
  assert.deepEqual(fold(j).moving, ['L2']);
});
test('two doors both told yes: the first line wins, the second is refused by name', () => {
  const j = work([]); const s = fold(j);
  assert.equal(accept(s, { ask: 'pause', now: false }, 'typed'), null);
  j.push({ kind: 'asked', token: 'a1', by: 'typed', ask: { ask: 'pause', now: false } }, { kind: 'asked', token: 'a2', by: 'assistant', ask: { ask: 'pause', now: false } });
  work(j);
  assert.deepEqual(j.slice(-2).map((l) => l.kind), ['paused', 'ask-refused']);
});
test('a give-up left open by a crash is dropped by a working process not launched for it', () => {
  const j = work([]); j.push({ kind: 'asked', token: 'old', by: 'typed', ask: { ask: 'give-up' } });
  work(j, null);
  assert.equal(j.at(-1)?.kind, 'ask-dropped'); assert.equal(fold(j).end, null);
  const k = work([]); k.push({ kind: 'asked', token: 'mine', by: 'typed', ask: { ask: 'give-up' } });
  work(k, 'mine');
  assert.equal(fold(k).end, 'given-up');
});
test('every ask has exactly one outcome; every prefix folds', () => {
  const j = work([]); j.push({ kind: 'asked', token: 'a1', by: 'typed', ask: { ask: 'resume' } }); work(j, null, true);
  for (let n = 0; n <= j.length; n++) fold(j.slice(0, n));
  assert.equal(fold(j).open.length, 0); assert.equal(fold(j).end, 'done');
});
