import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const w = (w, r, p, m = 'x') => ({ id: `v:${w}|${r}`, w, r, f: w, m, freq: 3, lvl: 'N5', pos: p === 'adj-i' ? 'i-adj' : 'verb', senses: [{ g: [m], p: p === 'adj-i' ? [] : [p] }] });
const V = [w('食べる', 'たべる', 'v1', 'eat'), w('行く', 'いく', 'v5k-s', 'go'), w('飲む', 'のむ', 'v5m', 'drink'), w('来る', 'くる', 'vk', 'come'), w('する', 'する', 'vs-i', 'do'), w('高い', 'たかい', 'adj-i', 'high'), w('友達', 'ともだち', 'n', 'friend'), w('学校', 'がっこう', 'n', 'school')];
const { get } = load(['js/27-conjugation.js', 'js/50-lookup.js'], {
  V, store: { get: (k, d) => d, set: () => {} }, App: {}, esc: s => String(s), kata2hira: s => s, status: () => 'new', settings: {}
});

test('conjugated forms point back to the dictionary word', () => {
  const I = get('inflIndex')();
  const of = s => (I.get(s) || []).map(h => h.x.w + ':' + h.label);
  assert.ok(of('食べた').includes('食べる:short past'));
  assert.ok(of('行って').includes('行く:て-form'), 'irregular 行く → 行って');
  assert.ok(of('飲んでいる').some(s => s.startsWith('飲む:て-form + いる')));
  assert.ok(of('来なかった').includes('来る:short past negative'));
  assert.ok(of('高くない').includes('高い:short negative'));
  assert.equal(of('食べる').length, 0, 'the dictionary form itself is not listed as a conjugation');
  assert.equal(of('行いた').length, 0, 'a wrong form is not recognised');
});

test('text is split into dictionary words and conjugated forms', () => {
  const toks = get('splitText')('友達と学校に行かない。');
  const words = toks.filter(t => t.x).map(t => t.t + (t.form ? '=' + t.x.w : ''));
  assert.equal(words.join(' '), '友達 学校 行かない=行く');
  assert.equal(toks.map(t => t.t).join(''), '友達と学校に行かない。', 'nothing is lost');
});
