import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCSV } from '../build-data.mjs';

const rows = parseCSV(fs.readFileSync(new URL('../data-src/everyday-words.csv', import.meta.url), 'utf8'));
const head = rows[0], at = n => head.indexOf(n), body = rows.slice(1).filter(r => r.length > 1);

test('every extra word names one JMdict entry, a level and where it comes from', () => {
  assert.deepEqual(head, ['jmdict_seq', 'kana', 'kanji', 'level', 'source', 'meaning']);
  const seen = new Set();
  for (const r of body) {
    const seq = r[at('jmdict_seq')];
    assert.match(seq, /^\d{7}$/, `bad number for ${r[at('kana')]}`);
    assert.ok(!seen.has(seq), `${r[at('kana')]} is listed twice`); seen.add(seq);
    assert.ok(['N5', 'N4', 'N3', 'N2', 'N1'].includes(r[at('level')]));
    assert.ok(['everyday', 'jlpt-list2'].includes(r[at('source')]));
    assert.match(r[at('kana')], /^[ぁ-ゖァ-ヺー]+$/, `reading of ${r[at('kanji')]} must be kana`);
  }
  assert.ok(body.length > 80);
});

test('the words people asked for are there', () => {
  const have = new Set(body.map(r => r[at('kanji')] || r[at('kana')]));
  for (const w of ['顔', '父', '母', 'りんご', 'コンビニ', 'ただいま']) assert.ok(have.has(w), w);
});
