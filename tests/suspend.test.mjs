import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const DAY = 86400e3;
function app(progress) {
  return load(['js/03-progress-spaced-repetition.js'], {
    K: [], KMAP: {}, V: [], LV: ['N5', 'N4', 'N3', 'N2', 'N1'], settings: { retention: 0.9, newPerDay: 10 }, actLog: {},
    esc: s => String(s), progress, App: {}, store: { get: (k, d) => d, set: () => {} }
  });
}

test('a suspended card is never due, keeps its history, and comes back on its old schedule', () => {
  const due = Date.now() - DAY, progress = { 'v:a|a': { c: 4, w: 1, b: 3, d: due, s: 10, f: 5 } };
  const { get } = app(progress), suspendCard = get('suspendCard'), isDue = get('isDue'), dueCount = get('dueCount'), status = get('status');
  assert.equal(dueCount(), 1);
  suspendCard('v:a|a', true);
  assert.equal(isDue('v:a|a'), false); assert.equal(dueCount(), 0);
  assert.equal(progress['v:a|a'].c, 4); assert.equal(status('v:a|a'), 'learning');
  assert.match(get('recLine')('v:a|a'), /suspended/);
  suspendCard('v:a|a', false);
  assert.equal(progress['v:a|a'].d, due); assert.ok(!progress['v:a|a'].sus); assert.equal(dueCount(), 1);
});

test('answering a suspended card wakes it first', () => {
  const progress = { 'v:a|a': { c: 1, w: 0, b: 1, d: Date.now() - DAY } };
  const { get } = app(progress);
  get('suspendCard')('v:a|a', true);
  get('wakeCard')('v:a|a');
  assert.ok(progress['v:a|a'].d < Date.now()); assert.ok(!progress['v:a|a'].sus);
});
