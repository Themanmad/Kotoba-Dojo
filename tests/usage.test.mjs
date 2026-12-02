import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const V = [
  { id: 'v:乗る|のる', kind: 'vocab', seq: 1356480, w: '乗る', r: 'のる' },
  { id: 'v:御飯|ごはん', kind: 'vocab', seq: 1270590, w: 'ご飯', r: 'ごはん', alt: '御飯' },
  { id: 'v:顔|かお', kind: 'vocab', seq: 0, w: '顔', r: 'かお', lvl: 'Extra' },
  { id: 'v:箸|はし', kind: 'vocab', seq: 1489350, w: '箸', r: 'はし' },
  { id: 'v:橋|はし', kind: 'vocab', seq: 1489340, w: '橋', r: 'はし' }
];
const app = () => load(['js/45-usage.js'], { V, ICON: {}, App: {}, esc: s => String(s), ruby: s => String(s).replace(/\{([^|}]+)\|[^}]+\}/g, '$1') });

test('a word is found by its dictionary number first, then by spelling and reading', () => {
  const { get } = app(), refItem = get('refItem'), refIs = get('refIs');
  assert.equal(refItem([1356480, '乗る|のる']).id, 'v:乗る|のる');
  assert.equal(refItem([1270590, '御飯|ごはん']).id, 'v:御飯|ごはん', 'number wins even when the shown spelling differs');
  assert.equal(refItem([0, '顔|かお']).id, 'v:顔|かお', 'textbook words without a number match by spelling');
  assert.equal(refItem([0, '御飯|ごはん']).id, 'v:御飯|ごはん', 'an alternative spelling counts');
  assert.equal(refItem([999, 'ない|ない']), null);
  assert.ok(!refIs([1489340, '橋|はし'], V[3]), 'same reading, different word');
});

test('notes in （brackets） stay outside the struck-through wrong sentence', () => {
  const { get } = app(), mk = get('mkSent');
  assert.equal(mk('{寿司|すし}を食べることがあります。（= I’ve tried it）'), '<span class="mk-s">寿司を食べることがあります。</span><small class="mk-c">（= I’ve tried it）</small>');
  assert.equal(mk('（初めて誘う）明日、映画を見ましょう。'), '<small class="mk-c">（初めて誘う）</small><span class="mk-s">明日、映画を見ましょう。</span>');
});
